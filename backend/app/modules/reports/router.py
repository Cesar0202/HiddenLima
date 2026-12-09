from uuid import UUID
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import get_current_user
from app.modules.reports.models import Report
from app.modules.users.models import User

router = APIRouter(prefix="/reports", tags=["Reports"])


class ReportCreate(BaseModel):
    target_type: str = Field(pattern="^(place|post|review|comment)$")
    target_id: UUID
    reason: str = Field(min_length=5, max_length=1000)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_report(
    payload: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = Report(
        reporter_id=current_user.id,
        target_type=payload.target_type,
        target_id=payload.target_id,
        reason=payload.reason,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return {"id": str(report.id), "status": report.status}
