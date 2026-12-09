from uuid import UUID
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import not_found
from app.core.permissions import require_roles
from app.modules.community.models import Post
from app.modules.places.models import Place
from app.modules.reports.models import ModerationLog, Report
from app.modules.reviews.models import Review
from app.modules.users.models import User

router = APIRouter(prefix="/admin", tags=["Admin"])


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
