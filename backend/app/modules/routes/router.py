from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import forbidden, not_found
from app.core.permissions import get_current_user
from app.modules.places.models import Place
from app.modules.places.schemas import PlaceListItem
from app.modules.places.service import _to_list_item, haversine_km
from app.modules.routes.models import Route, RouteStop
from app.modules.users.models import User

router = APIRouter(prefix="/routes", tags=["Routes"])


class RouteCreate(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    description: Optional[str] = None
    is_public: bool = False


class RouteStopCreate(BaseModel):
    place_id: UUID
    notes: Optional[str] = None


class RouteStopOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    stop_order: int
    notes: Optional[str] = None
    place: PlaceListItem


class RouteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    description: Optional[str] = None
    is_public: bool
    total_distance_km: float
    estimated_minutes: int
    stops: list[RouteStopOut] = []


def _recalculate_route(db: Session, route: Route) -> None:
    db.refresh(route)
    stops = sorted(route.stops, key=lambda s: s.stop_order)
    total_km = 0.0
    for i in range(len(stops) - 1):
        p1, p2 = stops[i].place, stops[i + 1].place
        # Walking path factor ~1.25x over straight-line for urban streets
        total_km += haversine_km(p1.latitude, p1.longitude, p2.latitude, p2.longitude) * 1.25
    route.total_distance_km = round(total_km, 2)
    route.estimated_minutes = int(round((total_km / 4.5) * 60))  # ~4.5 km/h walking
    db.commit()
    db.refresh(route)


def _to_route_out(route: Route) -> RouteOut:
    return RouteOut(
        id=route.id,
        name=route.name,
        description=route.description,
        is_public=route.is_public,
        total_distance_km=route.total_distance_km,
        estimated_minutes=route.estimated_minutes,
        stops=[
            RouteStopOut(id=s.id, stop_order=s.stop_order, notes=s.notes, place=_to_list_item(s.place))
            for s in sorted(route.stops, key=lambda x: x.stop_order)
        ],
    )


@router.get("", response_model=list[RouteOut])
def list_my_routes(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    routes = db.query(Route).filter(Route.user_id == current_user.id).all()
    return [_to_route_out(r) for r in routes]


@router.post("", response_model=RouteOut, status_code=status.HTTP_201_CREATED)
def create_route(
    payload: RouteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    route = Route(user_id=current_user.id, **payload.model_dump())
    db.add(route)
    db.commit()
    db.refresh(route)
    return _to_route_out(route)


@router.post("/{route_id}/stops", response_model=RouteOut, status_code=status.HTTP_201_CREATED)
def add_stop(
    route_id: UUID,
    payload: RouteStopCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    route = db.query(Route).filter(Route.id == route_id).first()
    if not route:
        raise not_found("Route not found")
    if route.user_id != current_user.id:
        raise forbidden("Not your route")
    if not db.query(Place).filter(Place.id == payload.place_id).first():
        raise not_found("Place not found")

    next_order = len(route.stops)
    db.add(RouteStop(route_id=route.id, place_id=payload.place_id, stop_order=next_order, notes=payload.notes))
    db.commit()
    _recalculate_route(db, route)
    return _to_route_out(route)


@router.delete("/{route_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_route(
    route_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    route = db.query(Route).filter(Route.id == route_id).first()
    if not route:
        raise not_found("Route not found")
    if route.user_id != current_user.id:
        raise forbidden("Not your route")
    db.delete(route)
    db.commit()
