from typing import Optional, Literal
from typing import List
from pydantic import BaseModel, EmailStr, ConfigDict
from datetime import datetime

# ---------- USER ----------
# Base común
class UserBase(BaseModel):
    username: str
    email: EmailStr

# Para registro público
class UserCreatePublic(UserBase):
    password: str

# Para creación de usuarios desde admin
class UserCreateAdmin(UserBase):
    password: str
    role: Literal["admin", "user"]  # aquí sí se permite elegir

# Output
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    email: EmailStr
    role: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    role: Optional[Literal["admin", "user"]] = None

# ---------- PRODUCT ----------
class ProductBase(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    in_stock: int
    offer: int = 0
    image_url: Optional[str] = None

class ProductCreate(ProductBase):
    pass

class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    description: Optional[str] = None
    price: float
    in_stock: int
    offer: int = 0
    image_url: Optional[str] = None

# ---------- CATEGORY ----------
class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    description: Optional[str] = None

# ---------- CART ----------
class CartItemBase(BaseModel):
    product_id: int
    quantity: int = 1

class CartItemCreate(CartItemBase):
    pass

class CartItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    quantity: int

class CartBase(BaseModel):
    user_id: int

class CartCreate(CartBase):
    items: List[CartItemCreate] = []

class CartOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    items: List[CartItemOut] = []

# ---------- ORDER ----------
class OrderItemBase(BaseModel):
    product_id: int
    quantity: int
    price: float  # acá queda bien float, aunque en DB sea Numeric

class OrderItemCreate(OrderItemBase):
    pass

class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    quantity: int
    price: float

class OrderCreate(BaseModel):
    items: List[OrderItemCreate]

class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    date: datetime
    total: float
    items: List[OrderItemOut]