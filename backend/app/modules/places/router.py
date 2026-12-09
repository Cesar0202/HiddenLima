from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import require_roles
from app.modules.places.schemas import (
    PaginatedPlaces,
    PlaceCreate,
    PlaceDetail,
    PlaceListItem,
)
from app.modules.places.service import (
    create_place,
    get_featured_places,
    get_nearby_places,
    get_place_detail,
    get_similar_places,
    list_places,
)
from app.modules.users.models import User

router = APIRouter(prefix="/places", tags=["Places"])


@router.get("", response_model=PaginatedPlaces)
def get_places(
    q: Optional[str] = None,
    category_id: Optional[UUID] = None,
    district_id: Optional[UUID] = None,
    price_level: Optional[int] = Query(default=None, ge=0, le=3),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    is_hidden_gem: Optional[bool] = None,
    is_weekend_pick: Optional[bool] = None,
    min_lat: Optional[float] = None,
    max_lat: Optional[float] = None,
    min_lng: Optional[float] = None,
    max_lng: Optional[float] = None,
    user_lat: Optional[float] = None,
    user_lng: Optional[float] = None,
    sort_by: str = Query(default="relevance", pattern="^(relevance|distance|rating|popularity)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return list_places(
        db=db,
        q=q,
        category_id=category_id,
        district_id=district_id,
        price_level=price_level,
        min_rating=min_rating,
        is_hidden_gem=is_hidden_gem,
        is_weekend_pick=is_weekend_pick,
        min_lat=min_lat,
        max_lat=max_lat,
        min_lng=min_lng,
        max_lng=max_lng,
        user_lat=user_lat,
        user_lng=user_lng,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


@router.get("/featured", response_model=list[PlaceListItem])
def featured_places(limit: int = Query(default=10, ge=1, le=30), db: Session = Depends(get_db)):
    return get_featured_places(db, limit=limit)


@router.get("/nearby", response_model=list[PlaceListItem])
def nearby_places(
    lat: float = Query(ge=-90, le=90),
    lng: float = Query(ge=-180, le=180),
    radius_km: float = Query(default=5.0, ge=0.5, le=50.0),
    limit: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    return get_nearby_places(db, lat=lat, lng=lng, radius_km=radius_km, limit=limit)


@router.get("/{place_id}", response_model=PlaceDetail)
def place_detail(place_id: UUID, db: Session = Depends(get_db)):
    return get_place_detail(db, place_id)


@router.get("/{place_id}/similar", response_model=list[PlaceListItem])
def similar_places(
    place_id: UUID,
    limit: int = Query(default=6, ge=1, le=20),
    db: Session = Depends(get_db),
):
    return get_similar_places(db, place_id=place_id, limit=limit)


@router.post("", response_model=PlaceDetail, status_code=status.HTTP_201_CREATED)
def add_place(
    payload: PlaceCreate,
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return create_place(db, payload)
