
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app import models, schemas
from app.core.security import (
    get_password_hash,
    get_current_user_from_cookie,
    get_current_admin_from_cookie,
)

router = APIRouter(
    prefix="/users",
    tags=["Users"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/{user_id}", response_model=schemas.UserOut)
def get_user(user_id: int, db: Session = Depends(get_db), _=Depends(get_current_user_from_cookie)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user

@router.get("/", response_model=list[schemas.UserOut])
def get_all_users(db: Session = Depends(get_db), _=Depends(get_current_admin_from_cookie)):
    return db.query(models.User).all()

# Registro público
@router.post("/register", response_model=schemas.UserOut)
def register(user: schemas.UserCreatePublic, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(user.password)
    new_user = models.User(
        username=user.username,
        email=user.email,
        hashed_password=hashed_password,
        role="user"  # siempre user
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

# Creación de usuario por admin
@router.post("/admin/create-user", response_model=schemas.UserOut)
def create_user_admin(
    user: schemas.UserCreateAdmin,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin_from_cookie)
):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(user.password)
    new_user = models.User(
        username=user.username,
        email=user.email,
        hashed_password=hashed_password,
        role=user.role  # admin puede elegir
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.put("/{user_id}", response_model=schemas.UserOut)
def update_user(
    user_id: int,
    payload: schemas.UserUpdate,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin_from_cookie)
):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if payload.username is not None:
        db_user.username = payload.username
    if payload.email is not None:
        # Ensure uniqueness on email change
        exists = db.query(models.User).filter(models.User.email == payload.email, models.User.id != user_id).first()
        if exists:
            raise HTTPException(status_code=400, detail="Ese email ya pertenece a otro usuario")
        db_user.email = payload.email
    if payload.password is not None:
        db_user.hashed_password = get_password_hash(payload.password)
    if payload.role is not None:
        db_user.role = payload.role

    db.commit()
    db.refresh(db_user)
    return db_user

@router.put("/me", response_model=schemas.UserOut)
def update_me(
    payload: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user_from_cookie)
):
    db_user = db.query(models.User).filter(models.User.id == current_user["id"]).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if payload.username is not None:
        db_user.username = payload.username
    if payload.email is not None:
        # Validar que el nuevo email no esté en uso por otro usuario
        exists = db.query(models.User).filter(
            models.User.email == payload.email, 
            models.User.id != db_user.id
        ).first()
        if exists:
            raise HTTPException(status_code=400, detail="Ese email ya pertenece a otro usuario")
        db_user.email = payload.email
    if payload.password is not None:
        db_user.hashed_password = get_password_hash(payload.password)

    # Nota: el rol NO se puede tocar desde aquí
    db.commit()
    db.refresh(db_user)
    return db_user

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, db: Session = Depends(get_db), _=Depends(get_current_user_from_cookie)):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    db.delete(db_user)
    db.commit()
    return None
