import math
from typing import Optional
from uuid import UUID
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.exceptions import not_found
from app.modules.categories.models import Category
from app.modules.districts.models import District
from app.modules.places.models import Place
from app.modules.places.schemas import PaginatedPlaces, PlaceCreate, PlaceListItem


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lon / 2) ** 2
    )
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _to_list_item(place: Place, distance_km: Optional[float] = None) -> PlaceListItem:
    cover = next((img.url for img in place.images if img.is_cover), None)
    if not cover and place.images:
        cover = place.images[0].url
    return PlaceListItem(
        id=place.id,
        name=place.name,
        slug=place.slug,
        description=place.description,
        address=place.address,
        latitude=place.latitude,
        longitude=place.longitude,
        price_level=place.price_level,
        estimated_price_text=place.estimated_price_text,
        is_featured=place.is_featured,
        is_hidden_gem=place.is_hidden_gem,
        is_weekend_pick=place.is_weekend_pick,
        verification_status=place.verification_status,
        rating_avg=place.rating_avg,
        review_count=place.review_count,
        category=place.category,
        district=place.district,
        cover_image_url=cover,
        distance_km=round(distance_km, 2) if distance_km is not None else None,
    )


def list_places(
    db: Session,
    q: Optional[str] = None,
    category_id: Optional[UUID] = None,
    district_id: Optional[UUID] = None,
    price_level: Optional[int] = None,
    min_rating: Optional[float] = None,
    is_hidden_gem: Optional[bool] = None,
    is_weekend_pick: Optional[bool] = None,
    min_lat: Optional[float] = None,
    max_lat: Optional[float] = None,
    min_lng: Optional[float] = None,
    max_lng: Optional[float] = None,
    user_lat: Optional[float] = None,
    user_lng: Optional[float] = None,
    sort_by: str = "relevance",
    page: int = 1,
    page_size: int = 20,
) -> PaginatedPlaces:
    query = db.query(Place).filter(Place.status == "published")

    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Place.name.ilike(term),
                Place.description.ilike(term),
                Place.address.ilike(term),
                Place.district.has(District.name.ilike(term)),
                Place.category.has(Category.name.ilike(term)),
            )
        )
    if category_id:
        query = query.filter(Place.category_id == category_id)
    if district_id:
        query = query.filter(Place.district_id == district_id)
    if price_level is not None:
        query = query.filter(Place.price_level == price_level)
    if min_rating is not None:
        query = query.filter(Place.rating_avg >= min_rating)
    if is_hidden_gem is not None:
        query = query.filter(Place.is_hidden_gem == is_hidden_gem)
    if is_weekend_pick is not None:
        query = query.filter(Place.is_weekend_pick == is_weekend_pick)

    if None not in (min_lat, max_lat, min_lng, max_lng):
        query = query.filter(
            Place.latitude >= min_lat,
            Place.latitude <= max_lat,
            Place.longitude >= min_lng,
            Place.longitude <= max_lng,
        )

    if sort_by == "rating":
        query = query.order_by(Place.rating_avg.desc(), Place.review_count.desc())
    elif sort_by == "popularity":
        query = query.order_by(Place.view_count.desc(), Place.review_count.desc())
    else:
        query = query.order_by(Place.is_featured.desc(), Place.created_at.desc())

    total = query.count()
    items_raw = query.offset((page - 1) * page_size).limit(page_size).all()

    items = []
    for p in items_raw:
        dist = None
        if user_lat is not None and user_lng is not None:
            dist = haversine_km(user_lat, user_lng, p.latitude, p.longitude)
        items.append(_to_list_item(p, dist))

    if sort_by == "distance" and user_lat is not None and user_lng is not None:
        items.sort(key=lambda x: x.distance_km if x.distance_km is not None else 999999.0)

    return PaginatedPlaces(items=items, total=total, page=page, page_size=page_size)


def get_nearby_places(
    db: Session, lat: float, lng: float, radius_km: float = 5.0, limit: int = 20
) -> list[PlaceListItem]:
    all_places = db.query(Place).filter(Place.status == "published").all()
    results: list[tuple[float, Place]] = []
    for p in all_places:
        dist = haversine_km(lat, lng, p.latitude, p.longitude)
        if dist <= radius_km:
            results.append((dist, p))
    results.sort(key=lambda pair: pair[0])
    return [_to_list_item(p, dist) for dist, p in results[:limit]]


def get_featured_places(db: Session, limit: int = 10) -> list[PlaceListItem]:
    places = (
        db.query(Place)
        .filter(Place.status == "published", Place.is_featured.is_(True))
        .order_by(Place.rating_avg.desc(), Place.created_at.desc())
        .limit(limit)
        .all()
    )
    return [_to_list_item(p) for p in places]


def get_place_detail(db: Session, place_id: UUID) -> Place:
    place = db.query(Place).filter(Place.id == place_id, Place.status == "published").first()
    if not place:
        raise not_found("Place not found")
    place.view_count += 1
    db.commit()
    db.refresh(place)
    return place


def get_similar_places(db: Session, place_id: UUID, limit: int = 6) -> list[PlaceListItem]:
    place = db.query(Place).filter(Place.id == place_id).first()
    if not place:
        raise not_found("Place not found")
    similar = (
        db.query(Place)
        .filter(
            Place.status == "published",
            Place.id != place_id,
            or_(Place.category_id == place.category_id, Place.district_id == place.district_id),
        )
        .limit(limit)
        .all()
    )
    return [_to_list_item(p) for p in similar]


def create_place(db: Session, payload: PlaceCreate) -> Place:
    place = Place(**payload.model_dump())
    db.add(place)
    db.commit()
    db.refresh(place)
    return place
