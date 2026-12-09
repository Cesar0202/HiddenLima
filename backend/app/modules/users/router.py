from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import not_found
from app.core.permissions import get_current_user
from app.modules.users.models import User
from app.modules.users.schemas import UserMe, UserPublic, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])


@router.patch("/me", response_model=UserMe)
def update_my_profile(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return UserMe(
        id=current_user.id,
        email=current_user.email,
        username=current_user.username,
        full_name=current_user.full_name,
        bio=current_user.bio,
        avatar_url=current_user.avatar_url,
        district_name=current_user.district_name,
        created_at=current_user.created_at,
        is_active=current_user.is_active,
        is_public_profile=current_user.is_public_profile,
        roles=[r.name for r in current_user.roles],
    )


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_my_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.is_active = False
    db.commit()


@router.get("/{user_id}", response_model=UserPublic)
def get_user_profile(user_id: UUID, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    if not user or not user.is_public_profile:
        raise not_found("User not found")
    return user
