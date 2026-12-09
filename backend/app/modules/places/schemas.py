from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

from app.modules.categories.schemas import CategoryOut
from app.modules.districts.schemas import DistrictOut


class PlaceImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    url: str
    caption: Optional[str] = None
    attribution: Optional[str] = None
    is_cover: bool
    sort_order: int


class PlaceHourOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    day_of_week: int
    open_time: Optional[str] = None
    close_time: Optional[str] = None
    is_closed: bool


class FeatureOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str


class PlaceListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    description: str
    address: Optional[str] = None
    latitude: float
    longitude: float
    price_level: Optional[int] = None
    estimated_price_text: Optional[str] = None
    is_featured: bool
    is_hidden_gem: bool
    is_weekend_pick: bool
    verification_status: str
    rating_avg: float
    review_count: int
    category: CategoryOut
    district: DistrictOut
    cover_image_url: Optional[str] = None
    distance_km: Optional[float] = None


class PlaceDetail(PlaceListItem):
    history: Optional[str] = None
    accessibility_info: Optional[str] = None
    provenance_source: Optional[str] = None
    verified_at: Optional[datetime] = None
    view_count: int
    images: list[PlaceImageOut] = []
    hours: list[PlaceHourOut] = []
    features: list[FeatureOut] = []
    created_at: datetime
    updated_at: datetime


class PaginatedPlaces(BaseModel):
    items: list[PlaceListItem]
    total: int
    page: int
    page_size: int


class PlaceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    slug: str = Field(min_length=2, max_length=180)
    description: str = Field(min_length=10)
    history: Optional[str] = None
    category_id: UUID
    district_id: UUID
    address: Optional[str] = None
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    price_level: Optional[int] = Field(default=None, ge=0, le=3)
    estimated_price_text: Optional[str] = None
    accessibility_info: Optional[str] = None
    is_featured: bool = False
    is_hidden_gem: bool = False
    is_weekend_pick: bool = False
    provenance_source: Optional[str] = None
