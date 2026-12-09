import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Feature(Base):
    __tablename__ = "features"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(80), unique=True, nullable=False)
    slug = Column(String(80), unique=True, nullable=False)


class PlaceFeature(Base):
    __tablename__ = "place_features"
    __table_args__ = (UniqueConstraint("place_id", "feature_id", name="uq_place_feature"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    place_id = Column(UUID(as_uuid=True), ForeignKey("places.id", ondelete="CASCADE"), nullable=False)
    feature_id = Column(UUID(as_uuid=True), ForeignKey("features.id", ondelete="CASCADE"), nullable=False)


class Place(Base):
    __tablename__ = "places"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(180), nullable=False, index=True)
    slug = Column(String(180), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=False)
    history = Column(Text, nullable=True)
    category_id = Column(UUID(as_uuid=True), ForeignKey("categories.id"), nullable=False, index=True)
    district_id = Column(UUID(as_uuid=True), ForeignKey("districts.id"), nullable=False, index=True)
    address = Column(String(255), nullable=True)
    latitude = Column(Float, nullable=False, index=True)
    longitude = Column(Float, nullable=False, index=True)

    # 0=Gratis, 1=Económico, 2=Moderado, 3=Alto
    price_level = Column(Integer, nullable=True)
    estimated_price_text = Column(String(80), nullable=True)
    accessibility_info = Column(Text, nullable=True)

    # Editorial & discovery flags
    is_featured = Column(Boolean, default=False, nullable=False)
    is_hidden_gem = Column(Boolean, default=False, nullable=False)
    is_weekend_pick = Column(Boolean, default=False, nullable=False)

    # Status: draft, published, archived
    status = Column(String(30), default="published", nullable=False, index=True)
    # Verification: unverified, verified
    verification_status = Column(String(30), default="unverified", nullable=False)
    provenance_source = Column(String(255), nullable=True)
    verified_at = Column(DateTime(timezone=True), nullable=True)

    # Aggregated metrics
    rating_avg = Column(Float, default=0.0, nullable=False)
    review_count = Column(Integer, default=0, nullable=False)
    view_count = Column(Integer, default=0, nullable=False)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    category = relationship("Category", lazy="joined")
    district = relationship("District", lazy="joined")
    images = relationship("PlaceImage", back_populates="place", cascade="all, delete-orphan", lazy="joined")
    hours = relationship("PlaceHour", back_populates="place", cascade="all, delete-orphan", lazy="joined")
    features = relationship("Feature", secondary="place_features", lazy="joined")


class PlaceImage(Base):
    __tablename__ = "place_images"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    place_id = Column(UUID(as_uuid=True), ForeignKey("places.id", ondelete="CASCADE"), nullable=False, index=True)
    url = Column(String(500), nullable=False)
    caption = Column(String(255), nullable=True)
    attribution = Column(String(255), nullable=True)
    is_cover = Column(Boolean, default=False, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)

    place = relationship("Place", back_populates="images")


class PlaceHour(Base):
    __tablename__ = "place_hours"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    place_id = Column(UUID(as_uuid=True), ForeignKey("places.id", ondelete="CASCADE"), nullable=False, index=True)
    day_of_week = Column(Integer, nullable=False)  # 0=Monday .. 6=Sunday
    open_time = Column(String(10), nullable=True)
    close_time = Column(String(10), nullable=True)
    is_closed = Column(Boolean, default=False, nullable=False)

    place = relationship("Place", back_populates="hours")
