from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.districts.models import District
from app.modules.districts.schemas import DistrictOut

router = APIRouter(prefix="/districts", tags=["Districts"])


@router.get("", response_model=list[DistrictOut])
def list_districts(db: Session = Depends(get_db)):
    return (
        db.query(District)
        .filter(District.is_active.is_(True))
        .order_by(District.name.asc())
        .all()
    )
