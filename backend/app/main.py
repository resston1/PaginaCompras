from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from sqlalchemy import text
from app.routers import user, login, products, categories
from app.db import engine, Base
from app import models # Asegura que los modelos se registren

app = FastAPI(title="PaginaCompras API")
Base.metadata.create_all(bind=engine)

# Preparar carpeta de uploads y servir estáticos
uploads_dir = Path("uploads")
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# CORS para permitir el frontend de Vite en desarrollo
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Asegurar que las columnas image_url y category_id existan en SQLite (migración simple)
with engine.begin() as conn:
    cols = conn.execute(text("PRAGMA table_info(products);")).fetchall()
    col_names = {row[1] for row in cols}
    if "image_url" not in col_names:
        conn.execute(text("ALTER TABLE products ADD COLUMN image_url VARCHAR NULL;"))
    if "category_id" not in col_names:
        conn.execute(text("ALTER TABLE products ADD COLUMN category_id INTEGER NULL;"))

# Routers
app.include_router(login.router, prefix="/auth", tags=["Auth"])
app.include_router(user.router)
app.include_router(products.router)
app.include_router(categories.router)

@app.get("/", tags=["Root"])
def root():
    return {"status": "ok"}
