from datetime import datetime, timezone
import uuid
import jwt
from sqlalchemy.orm import Session

from app.core.exceptions import bad_request, forbidden, unauthorized
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.modules.auth.schemas import LoginRequest, RegisterRequest, TokenResponse
from app.modules.users.models import RefreshToken, Role, User, UserRole


def _ensure_default_role(db: Session, role_name: str = "user") -> Role:
    role = db.query(Role).filter(Role.name == role_name).first()
    if not role:
        role = Role(name=role_name, description=f"Default {role_name} role")
        db.add(role)
        db.flush()
    return role


def register_user(db: Session, payload: RegisterRequest) -> TokenResponse:
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise bad_request("Email is already registered")
    if db.query(User).filter(User.username == payload.username.lower()).first():
        raise bad_request("Username is already taken")

    user = User(
        email=payload.email.lower(),
        username=payload.username.lower(),
        full_name=payload.full_name.strip(),
        hashed_password=get_password_hash(payload.password),
    )
    db.add(user)
    db.flush()

    default_role = _ensure_default_role(db, "user")
    db.add(UserRole(user_id=user.id, role_id=default_role.id))
    db.commit()
    db.refresh(user)

    return _issue_tokens(db, user)


def login_user(db: Session, payload: LoginRequest) -> TokenResponse:
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise unauthorized("Invalid email or password")
    if not user.is_active or user.is_suspended:
        raise forbidden("Account is inactive or suspended")
    return _issue_tokens(db, user)


def refresh_tokens(db: Session, refresh_token_str: str) -> TokenResponse:
    try:
        payload = decode_token(refresh_token_str)
        if payload.get("type") != "refresh":
            raise unauthorized("Invalid token type")
        jti = payload["jti"]
        user_id = uuid.UUID(payload["sub"])
    except (jwt.PyJWTError, ValueError, KeyError):
        raise unauthorized("Invalid or expired refresh token")

    stored = db.query(RefreshToken).filter(RefreshToken.jti == jti).first()
    if not stored or stored.revoked:
        raise unauthorized("Refresh token has been revoked or expired")
    expires_at = stored.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise unauthorized("Refresh token has been revoked or expired")

    stored.revoked = True
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active or user.is_suspended:
        db.commit()
        raise forbidden("Account is inactive or suspended")

    return _issue_tokens(db, user)


def logout_user(db: Session, refresh_token_str: str) -> None:
    try:
        payload = decode_token(refresh_token_str)
        jti = payload.get("jti")
    except jwt.PyJWTError:
        return
    if jti:
        stored = db.query(RefreshToken).filter(RefreshToken.jti == jti).first()
        if stored:
            stored.revoked = True
            db.commit()


def _issue_tokens(db: Session, user: User) -> TokenResponse:
    roles = [r.name for r in user.roles]
    access_token = create_access_token(subject=str(user.id), roles=roles)
    refresh_token, jti, expires_at = create_refresh_token(subject=str(user.id))
    db.add(RefreshToken(user_id=user.id, jti=jti, expires_at=expires_at))
    db.commit()
    return TokenResponse(access_token=access_token, refresh_token=refresh_token)
