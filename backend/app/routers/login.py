from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Response
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    verify_password,
    get_db,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    get_current_user_from_cookie,
)
from app import models

router = APIRouter()

@router.post("/token")
def login(
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    # Buscar usuario por username o email
    user = (
        db.query(models.User)
        .filter(
            (models.User.username == form_data.username) |
            (models.User.email == form_data.username)
        )
        .first()
    )
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )

    # Crear token de acceso
    token = create_access_token(
        {"sub": str(user.id), "role": user.role},
        timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )

    # Configurar cookie segura
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,      # JS no puede acceder
        secure=False,       # DESARROLLO: permitir en HTTP local; usar True en producción
        samesite="strict",  # Evita CSRF en la mayoría de casos
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )

    return {"message": "Login successful"}

@router.get("/me")
def me(user_info: dict = Depends(get_current_user_from_cookie), db: Session = Depends(get_db)):
    # Cargar datos del usuario desde la DB
    user = db.query(models.User).filter(models.User.id == user_info["id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
    }

@router.post("/logout")
def logout(response: Response):
    # Borrar cookie del token
    response.set_cookie(
        key="access_token",
        value="",
        httponly=True,
        secure=False,  # DESARROLLO: permitir limpieza en HTTP; usar True en producción
        samesite="strict",
        max_age=0,
    )
    return {"message": "Logged out"}
