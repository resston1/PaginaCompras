// src/services/products.ts
import type { Category, Product } from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL as string | undefined;

function ensureBaseUrl() {
  if (!API_BASE) {
    throw new Error(
      "VITE_API_BASE_URL no está configurada. Crea un archivo .env y define VITE_API_BASE_URL=http://127.0.0.1:8000"
    );
  }
  return API_BASE.replace(/\/$/, ""); // sin trailing slash
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Error HTTP ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// Tipos crudos según backend (para transformar)
// Nota: si el backend difiere, ajustamos estas interfaces y transformaciones
interface BackendProduct {
  id: string | number;
  name: string;
  description?: string | null;
  price: number;
  in_stock?: number;
  offer?: number;
  category_id?: number;
  image_url?: string | null;
}

interface BackendCategory {
  id: string | number;
  name: string;
  products?: BackendProduct[];
}

function transformProduct(p: BackendProduct): Product {
  return {
    id: String(p.id),
    title: p.name,
    price: p.price,
    imageSrc: p.image_url ?? undefined,
    description: p.description ?? undefined,
    categoryId: p.category_id !== undefined && p.category_id !== null ? String(p.category_id) : undefined,
  };
}

function transformCategory(c: BackendCategory): Category {
  return {
    id: String(c.id),
    name: c.name,
    products: Array.isArray(c.products) ? c.products.map(transformProduct) : [],
  };
}

export async function getCategoriesWithProducts(): Promise<Category[]> {
  const base = ensureBaseUrl();
  // Asumimos que el backend expone GET /categories devolviendo categorías con productos
  const res = await fetch(`${base}/categories`);
  const data = await handleResponse<BackendCategory[]>(res);
  return data.map(transformCategory);
}

export async function getProductById(id: string): Promise<Product> {
  const base = ensureBaseUrl();
  // Según FastAPI docs: /products/{product_id}
  const res = await fetch(`${base}/products/${encodeURIComponent(id)}`);
  const data = await handleResponse<BackendProduct>(res);
  return transformProduct(data);
}

// Nueva opción: traer todos los productos y agrupar por categoría en el cliente
export async function getAllProducts(): Promise<Product[]> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/products`);
  const data = await handleResponse<BackendProduct[]>(res);
  return data.map(transformProduct);
}

export function groupProductsByCategory(products: Product[]): Category[] {
  const map = new Map<string, Product[]>();
  for (const p of products) {
    const catId = p.categoryId ?? "sin-categoria";
    const arr = map.get(catId) ?? [];
    arr.push(p);
    map.set(catId, arr);
  }
  // Generar categorías con nombre simple si no lo conocemos
  const categories: Category[] = [];
  for (const [catId, prods] of map.entries()) {
    categories.push({
      id: catId,
      name: catId === "sin-categoria" ? "Sin categoría" : `Categoría ${catId}`,
      products: prods,
    });
  }
  return categories;
}

// Nuevos helpers para estrategia por categoría
export async function getAllCategories(): Promise<{ id: string; name: string }[]> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/categories`);
  const data = await handleResponse<BackendCategory[]>(res);
  return data.map((c) => ({ id: String(c.id), name: c.name }));
}

export async function getProductsByCategory(categoryId: string, limit = 5, offset = 0): Promise<Product[]> {
  const base = ensureBaseUrl();
  const url = `${base}/products?category_id=${encodeURIComponent(categoryId)}&limit=${limit}&offset=${offset}`;
  const res = await fetch(url);
  const data = await handleResponse<BackendProduct[]>(res);
  return data.map(transformProduct);
}
