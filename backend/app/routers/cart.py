from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.db import SessionLocal
from app import models, schemas
from app.core.security import get_current_user

router = APIRouter(
    prefix="/cart",
    tags=["Cart"]
)

# Dependencia de DB
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ----------------------
#  Agregar ítem al carrito
# ----------------------
@router.post("/items", response_model=schemas.CartItemOut)
def add_to_cart(
    item: schemas.CartItemCreate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    # Buscar carrito del usuario
    cart = db.query(models.Cart).filter(models.Cart.user_id == user.id).first()
    if not cart:
        cart = models.Cart(user_id=user.id)
        db.add(cart)
        db.commit()
        db.refresh(cart)

    # Buscar si el producto ya está en el carrito
    cart_item = db.query(models.CartItem).filter_by(
        cart_id=cart.id, product_id=item.product_id
    ).first()

    if cart_item:
        cart_item.quantity += item.quantity
    else:
        cart_item = models.CartItem(
            cart_id=cart.id,
            product_id=item.product_id,
            quantity=item.quantity
        )
        db.add(cart_item)

    db.commit()
    db.refresh(cart_item)
    return cart_item


# ----------------------
#  Obtener carrito del usuario
# ----------------------
@router.get("/", response_model=schemas.CartOut)
def get_cart(
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    cart = (
        db.query(models.Cart)
        .options(joinedload(models.Cart.items))
        .filter(models.Cart.user_id == user.id)
        .first()
    )
    if not cart:
        raise HTTPException(status_code=404, detail="Carrito no encontrado")
    return cart


# ----------------------
#  Eliminar carrito completo
# ----------------------
@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
def delete_cart(
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    cart = db.query(models.Cart).filter(models.Cart.user_id == user.id).first()
    if not cart:
        raise HTTPException(status_code=404, detail="Carrito no encontrado")

    db.delete(cart)
    db.commit()
    return


# ----------------------
#  Eliminar un ítem del carrito
# ----------------------
@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_cart_item(
    item_id: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    item = (
        db.query(models.CartItem)
        .join(models.Cart)
        .filter(models.CartItem.id == item_id, models.Cart.user_id == user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Item no encontrado")

    db.delete(item)
    db.commit()
    return
