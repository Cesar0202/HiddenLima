from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import forbidden, not_found
from app.core.permissions import get_current_user
from app.modules.collections.models import Collection, CollectionPlace
from app.modules.places.models import Place
from app.modules.places.schemas import PlaceListItem
from app.modules.places.service import _to_list_item
from app.modules.users.models import User

router = APIRouter(prefix="/collections", tags=["Collections"])


class CollectionCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: Optional[str] = None
    is_public: bool = False


class CollectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    description: Optional[str] = None
    is_public: bool
    places: list[PlaceListItem] = []


@router.get("", response_model=list[CollectionOut])
def list_collections(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cols = db.query(Collection).filter(Collection.user_id == current_user.id).all()
    return [
        CollectionOut(
            id=c.id,
            name=c.name,
            description=c.description,
            is_public=c.is_public,
            places=[_to_list_item(p) for p in c.places],
        )
        for c in cols
    ]


@router.post("", response_model=CollectionOut, status_code=status.HTTP_201_CREATED)
def create_collection(
    payload: CollectionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = Collection(user_id=current_user.id, **payload.model_dump())
    db.add(col)
    db.commit()
    db.refresh(col)
    return CollectionOut(id=col.id, name=col.name, description=col.description, is_public=col.is_public, places=[])


@router.delete("/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_collection(
    collection_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = db.query(Collection).filter(Collection.id == collection_id).first()
    if not col:
        raise not_found("Collection not found")
    if col.user_id != current_user.id:
        raise forbidden("Not your collection")
    db.delete(col)
    db.commit()


@router.post("/{collection_id}/places/{place_id}", status_code=status.HTTP_201_CREATED)
def add_place_to_collection(
    collection_id: UUID,
    place_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = db.query(Collection).filter(Collection.id == collection_id).first()
    if not col:
        raise not_found("Collection not found")
    if col.user_id != current_user.id:
        raise forbidden("Not your collection")
    if not db.query(Place).filter(Place.id == place_id).first():
        raise not_found("Place not found")
    existing = db.query(CollectionPlace).filter(
        CollectionPlace.collection_id == collection_id,
        CollectionPlace.place_id == place_id,
    ).first()
    if not existing:
        db.add(CollectionPlace(collection_id=collection_id, place_id=place_id))
        db.commit()
    return {"status": "added"}
