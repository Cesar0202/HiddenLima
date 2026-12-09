from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import not_found
from app.core.permissions import get_current_user
from app.modules.favorites.models import Favorite
from app.modules.places.models import Place
from app.modules.places.schemas import PlaceListItem
from app.modules.places.service import _to_list_item
from app.modules.users.models import User

router = APIRouter(prefix="/favorites", tags=["Favorites"])


@router.get("", response_model=list[PlaceListItem])
def list_favorites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favs = db.query(Favorite).filter(Favorite.user_id == current_user.id).all()
    return [_to_list_item(f.place) for f in favs if f.place]


@router.post("/{place_id}", status_code=status.HTTP_201_CREATED)
def add_favorite(
    place_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    place = db.query(Place).filter(Place.id == place_id, Place.status == "published").first()
    if not place:
        raise not_found("Place not found")
    existing = db.query(Favorite).filter(
        Favorite.user_id == current_user.id, Favorite.place_id == place_id
    ).first()
    if not existing:
        db.add(Favorite(user_id=current_user.id, place_id=place_id))
        db.commit()
    return {"status": "saved", "place_id": str(place_id)}


@router.delete("/{place_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    place_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fav = db.query(Favorite).filter(
        Favorite.user_id == current_user.id, Favorite.place_id == place_id
    ).first()
    if fav:
        db.delete(fav)
        db.commit()
