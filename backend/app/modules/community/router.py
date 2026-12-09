from datetime import datetime
from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import forbidden, not_found
from app.core.permissions import get_current_user
from app.modules.community.models import Comment, Post, Reaction
from app.modules.users.models import User

router = APIRouter(prefix="/posts", tags=["Community"])


class PostCreate(BaseModel):
    content: str = Field(min_length=2, max_length=2000)
    place_id: Optional[UUID] = None


class PostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    user_id: UUID
    username: str
    place_id: Optional[UUID] = None
    content: str
    created_at: datetime


class CommentCreate(BaseModel):
    content: str = Field(min_length=1, max_length=1000)


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    post_id: UUID
    user_id: UUID
    username: str
    content: str
    created_at: datetime


@router.get("", response_model=list[PostOut])
def list_posts(db: Session = Depends(get_db)):
    posts = db.query(Post).filter(Post.status == "active").order_by(Post.created_at.desc()).limit(50).all()
    return [
        PostOut(
            id=p.id,
            user_id=p.user_id,
            username=p.user.username,
            place_id=p.place_id,
            content=p.content,
            created_at=p.created_at,
        )
        for p in posts
    ]


@router.post("", response_model=PostOut, status_code=status.HTTP_201_CREATED)
def create_post(
    payload: PostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = Post(user_id=current_user.id, content=payload.content, place_id=payload.place_id)
    db.add(post)
    db.commit()
    db.refresh(post)
    return PostOut(
        id=post.id,
        user_id=post.user_id,
        username=current_user.username,
        place_id=post.place_id,
        content=post.content,
        created_at=post.created_at,
    )


@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(
    post_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise not_found("Post not found")
    if post.user_id != current_user.id:
        raise forbidden("Not your post")
    db.delete(post)
    db.commit()


@router.post("/{post_id}/comments", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
def add_comment(
    post_id: UUID,
    payload: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not db.query(Post).filter(Post.id == post_id, Post.status == "active").first():
        raise not_found("Post not found")
    c = Comment(post_id=post_id, user_id=current_user.id, content=payload.content)
    db.add(c)
    db.commit()
    db.refresh(c)
    return CommentOut(
        id=c.id,
        post_id=c.post_id,
        user_id=c.user_id,
        username=current_user.username,
        content=c.content,
        created_at=c.created_at,
    )


@router.post("/{post_id}/reactions", status_code=status.HTTP_201_CREATED)
def toggle_reaction(
    post_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not db.query(Post).filter(Post.id == post_id, Post.status == "active").first():
        raise not_found("Post not found")
    existing = db.query(Reaction).filter(
        Reaction.post_id == post_id, Reaction.user_id == current_user.id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"status": "removed"}
    db.add(Reaction(post_id=post_id, user_id=current_user.id))
    db.commit()
    return {"status": "added"}
