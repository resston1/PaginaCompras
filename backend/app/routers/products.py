from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from fastapi import Query
from pathlib import Path
import uuid

from app.db import SessionLocal
from app import models, schemas
from app.core.security import get_current_admin, get_current_user, get_password_hash

router = APIRouter(
    prefix="/products",
    tags=["Products"]
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/{product_id}", response_model=schemas.ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return product

@router.get("/", response_model=list[schemas.ProductOut])
def get_all_products(
    db: Session = Depends(get_db),
    category_id: int | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
):
    q = db.query(models.Product)
    if category_id is not None:
        q = q.filter(models.Product.category_id == category_id)
    q = q.order_by(models.Product.id.desc()).limit(limit).offset(offset)
    return q.all()

@router.post("/", response_model=schemas.ProductOut, status_code=201)
def create_product(
    name: str = Form(...),
    price: float = Form(...),
    in_stock: int = Form(...),
    description: str | None = Form(None),
    offer: int = Form(0),
    category_id: int | None = Form(None),
    image: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    # Crear producto inicialmente sin imagen
    db_product = models.Product(
        name=name,
        description=description,
        price=int(price),
        in_stock=in_stock,
        offer=offer,
        category_id=category_id,
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)

    # Procesar imagen si viene
    if image is not None:
        allowed = {"image/png": ".png", "image/jpeg": ".jpg", "image/jpg": ".jpg", "image/webp": ".webp", "image/gif": ".gif"}
        if image.content_type not in allowed:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tipo de imagen no permitido")
        ext = allowed[image.content_type]
        filename = f"product_{db_product.id}_{uuid.uuid4().hex}{ext}"
        uploads_dir = Path("uploads")
        uploads_dir.mkdir(parents=True, exist_ok=True)
        file_path = uploads_dir / filename
        with file_path.open("wb") as f:
            f.write(image.file.read())
        db_product.image_url = f"/uploads/{filename}"
        db.commit()
        db.refresh(db_product)

    return db_product

@router.put("/{product_id}", response_model=schemas.ProductOut)
def update_product(product_id: int, payload: schemas.ProductCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    for key, value in payload.model_dump().items():
        setattr(db_product, key, value)

    db.commit()
    db.refresh(db_product)
    return db_product

@router.post("/{product_id}/image", response_model=schemas.ProductOut)
def upload_product_image(
    product_id: int,
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    allowed = {"image/png": ".png", "image/jpeg": ".jpg", "image/jpg": ".jpg", "image/webp": ".webp", "image/gif": ".gif"}
    if image.content_type not in allowed:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tipo de imagen no permitido")

    ext = allowed[image.content_type]
    filename = f"product_{db_product.id}_{uuid.uuid4().hex}{ext}"
    uploads_dir = Path("uploads")
    uploads_dir.mkdir(parents=True, exist_ok=True)
    file_path = uploads_dir / filename
    with file_path.open("wb") as f:
        f.write(image.file.read())

    db_product.image_url = f"/uploads/{filename}"
    db.commit()
    db.refresh(db_product)
    return db_product

@router.delete("/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    db.delete(db_product)
    db.commit()
    return None