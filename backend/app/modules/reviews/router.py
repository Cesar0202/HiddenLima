from datetime import datetime
from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import bad_request, forbidden, not_found
from app.core.permissions import get_current_user
from app.modules.places.models import Place
from app.modules.reviews.models import Review
from app.modules.users.models import User

router = APIRouter(tags=["Reviews"])


class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=1000)


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    place_id: UUID
    user_id: UUID
    username: str
    rating: int
    comment: Optional[str] = None
    created_at: datetime


def _recalculate_place_rating(db: Session, place_id: UUID) -> None:
    avg, count = (
        db.query(func.avg(Review.rating), func.count(Review.id))
        .filter(Review.place_id == place_id, Review.status == "active")
        .first()
    )
    place = db.query(Place).filter(Place.id == place_id).first()
    if place:
        place.rating_avg = round(float(avg or 0.0), 2)
        place.review_count = int(count or 0)
        db.commit()


@router.get("/places/{place_id}/reviews", response_model=list[ReviewOut])
def list_place_reviews(place_id: UUID, db: Session = Depends(get_db)):
    reviews = (
        db.query(Review)
        .filter(Review.place_id == place_id, Review.status == "active")
        .order_by(Review.created_at.desc())
        .all()
    )
    return [
        ReviewOut(
            id=r.id,
            place_id=r.place_id,
            user_id=r.user_id,
            username=r.user.username,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]


@router.post("/places/{place_id}/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review(
    place_id: UUID,
    payload: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not db.query(Place).filter(Place.id == place_id, Place.status == "published").first():
        raise not_found("Place not found")
    existing = db.query(Review).filter(
        Review.user_id == current_user.id, Review.place_id == place_id
    ).first()
    if existing:
        raise bad_request("You already have an active review for this place")

    review = Review(user_id=current_user.id, place_id=place_id, rating=payload.rating, comment=payload.comment)
    db.add(review)
    db.commit()
    db.refresh(review)
    _recalculate_place_rating(db, place_id)
    return ReviewOut(
        id=review.id,
        place_id=review.place_id,
        user_id=review.user_id,
        username=current_user.username,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise not_found("Review not found")
    if review.user_id != current_user.id:
        raise forbidden("Not your review")
    place_id = review.place_id
    db.delete(review)
    db.commit()
    _recalculate_place_rating(db, place_id)
