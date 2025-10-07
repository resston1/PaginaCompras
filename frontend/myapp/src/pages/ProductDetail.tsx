// pages/ProductDetail.tsx
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import type { Product } from "../types";
import { getProductById } from "../services/products";
import "./ProductDetail.css";

const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Base del backend para construir URLs absolutas de imágenes
  const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "");

  useEffect(() => {
    let isMounted = true;
    if (!id) return;
    (async () => {
      try {
        const data = await getProductById(id);
        if (isMounted) setProduct(data);
      } catch (err: any) {
        if (isMounted) setError(err?.message || "Error cargando producto");
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, [id]);

  if (loading) return <div style={styles.container}>Cargando...</div>;
  if (error) return <div style={styles.container}>Ocurrió un error: {error}</div>;
  if (!product) return <div style={styles.container}>Producto no encontrado</div>;

  return (
    <div className="product-detail">
      <div className="product-detail-header">
        <Link to="/">Volver al inicio</Link>
        <h1>{product.title}</h1>
      </div>
    
      <div className="product-detail-content">
        <div className="product-detail-info">
          <p>{product.description}</p>
          <div className="product-price">Precio: ${product.price}</div>
    
          <div className="product-actions">
            <button>Agregar carrito</button>
            <input type="number" min="1" defaultValue="1" />
          </div>
        </div>
    
        {product.imageSrc && (
          <img
            src={
              product.imageSrc.startsWith("http")
                ? product.imageSrc
                : `${API_BASE ?? ""}${product.imageSrc}`
            }
            alt={product.title}
          />
        )}
      </div>
    </div>
  );
};

const styles: { [k: string]: React.CSSProperties } = {
  container: {
    padding: "20px",
  },
};

export default ProductDetail;

