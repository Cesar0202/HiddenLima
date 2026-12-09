from pathlib import Path
from typing import Optional
from uuid import UUID, uuid4
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import not_found
from app.core.permissions import require_roles
from app.modules.community.models import Post
from app.modules.places.models import Place, PlaceImage
from app.modules.reports.models import ModerationLog, Report
from app.modules.reviews.models import Review
from app.modules.users.models import User

router = APIRouter(prefix="/admin", tags=["Admin"])
UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads" / "places"


@router.get("/dashboard")
def get_dashboard(
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return {
        "total_users": db.query(User).count(),
        "total_places": db.query(Place).count(),
        "pending_places": db.query(Place).filter(Place.status == "draft").count(),
        "total_posts": db.query(Post).count(),
        "total_reviews": db.query(Review).count(),
        "pending_reports": db.query(Report).filter(Report.status == "pending").count(),
    }


@router.get("/reports")
def list_reports(
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    reports = db.query(Report).order_by(Report.created_at.desc()).limit(50).all()
    return [
        {
            "id": str(r.id),
            "target_type": r.target_type,
            "target_id": str(r.target_id),
            "reason": r.reason,
            "status": r.status,
            "created_at": r.created_at,
        }
        for r in reports
    ]


class ReportAction(BaseModel):
    status: str  # resolved, dismissed
    notes: str | None = None


@router.patch("/reports/{report_id}")
def resolve_report(
    report_id: UUID,
    payload: ReportAction,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise not_found("Report not found")
    report.status = payload.status
    db.add(
        ModerationLog(
            admin_id=admin.id,
            action=f"report_{payload.status}",
            target_type=report.target_type,
            target_id=report.target_id,
            notes=payload.notes,
        )
    )
    db.commit()
    return {"id": str(report.id), "status": report.status}


@router.get("/places")
def list_admin_places(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Place)
    if status_filter:
        query = query.filter(Place.status == status_filter)
    places = query.order_by(Place.created_at.desc()).limit(100).all()
    return [
        {
            "id": str(p.id),
            "name": p.name,
            "slug": p.slug,
            "status": p.status,
            "category_name": p.category.name if p.category else None,
            "district_name": p.district.name if p.district else None,
            "is_featured": p.is_featured,
            "is_hidden_gem": p.is_hidden_gem,
            "is_weekend_pick": p.is_weekend_pick,
            "images": [
                {"id": str(img.id), "url": img.url, "is_cover": img.is_cover}
                for img in p.images
            ],
        }
        for p in places
    ]


class PlaceAdminUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None  # draft, published, archived
    address: Optional[str] = None
    price_level: Optional[int] = None
    is_featured: Optional[bool] = None
    is_hidden_gem: Optional[bool] = None
    is_weekend_pick: Optional[bool] = None


@router.patch("/places/{place_id}")
def update_admin_place(
    place_id: UUID,
    payload: PlaceAdminUpdate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    place = db.query(Place).filter(Place.id == place_id).first()
    if not place:
        raise not_found("Place not found")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(place, field, value)

    db.add(
        ModerationLog(
            admin_id=admin.id,
            action="place_updated",
            target_type="place",
            target_id=place.id,
            notes=f"Updated fields: {', '.join(updates.keys())}" if updates else None,
        )
    )
    db.commit()
    db.refresh(place)
    return {"id": str(place.id), "name": place.name, "status": place.status}


@router.delete("/places/{place_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_admin_place(
    place_id: UUID,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    place = db.query(Place).filter(Place.id == place_id).first()
    if not place:
        raise not_found("Place not found")

    db.add(
        ModerationLog(
            admin_id=admin.id,
            action="place_deleted",
            target_type="place",
            target_id=place.id,
            notes=place.name,
        )
    )
    db.delete(place)
    db.commit()


@router.post("/places/{place_id}/images", status_code=status.HTTP_201_CREATED)
async def add_place_image(
    place_id: UUID,
    file: Optional[UploadFile] = File(default=None),
    url: Optional[str] = Form(default=None),
    caption: Optional[str] = Form(default=None),
    is_cover: bool = Form(default=False),
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    place = db.query(Place).filter(Place.id == place_id).first()
    if not place:
        raise not_found("Place not found")

    image_url = url
    if file is not None and file.filename:
        allowed_types = {"image/jpeg", "image/png", "image/webp"}
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported image format. Use JPEG, PNG, or WebP.",
            )
        content = await file.read()
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image size must not exceed 5 MB.",
            )
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        ext = Path(file.filename).suffix.lower() or ".jpg"
        filename = f"{uuid4().hex}{ext}"
        dest = UPLOAD_DIR / filename
        dest.write_bytes(content)
        image_url = f"/uploads/places/{filename}"

    if not image_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either an image file or a URL",
        )

    if is_cover:
        for existing in place.images:
            existing.is_cover = False

    img = PlaceImage(
        place_id=place.id,
        url=image_url,
        caption=caption,
        is_cover=is_cover,
    )
    db.add(img)
    db.commit()
    db.refresh(img)
    return {
        "id": str(img.id),
        "place_id": str(img.place_id),
        "url": img.url,
        "caption": img.caption,
        "is_cover": img.is_cover,
    }


@router.delete("/places/{place_id}/images/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_place_image(
    place_id: UUID,
    image_id: UUID,
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    img = (
        db.query(PlaceImage)
        .filter(PlaceImage.id == image_id, PlaceImage.place_id == place_id)
        .first()
    )
    if not img:
        raise not_found("Image not found")
    db.delete(img)
    db.commit()


@router.get("/users")
def list_admin_users(
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).limit(100).all()
    return [
        {
            "id": str(u.id),
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "is_active": u.is_active,
            "created_at": u.created_at,
        }
        for u in users
    ]


class UserAdminUpdate(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None


@router.patch("/users/{user_id}")
def update_admin_user(
    user_id: UUID,
    payload: UserAdminUpdate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise not_found("User not found")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(user, field, value)

    db.add(
        ModerationLog(
            admin_id=admin.id,
            action="user_updated",
            target_type="user",
            target_id=user.id,
            notes=f"Updated fields: {', '.join(updates.keys())}" if updates else None,
        )
    )
    db.commit()
    db.refresh(user)
    return {
        "id": str(user.id),
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active,
    }
