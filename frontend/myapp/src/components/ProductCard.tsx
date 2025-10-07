// Product.tsx
import React from "react";
import { Link } from "react-router-dom";
import  BlazeBlue from "../assets/BlazeBlue.png";
import "./ProductCard.css";

type ProductCardProps = {
    title: string; // nombre del producto (h1)
    imageSrc?: string; // imagen opcional; si no hay, se usa una por defecto
    price: number | string; // precio a mostrar (p)
    linkTo: string; // ruta a la página del producto
    currencySymbol?: string; // opcional, por defecto "$"
};

const ProductCard: React.FC<ProductCardProps> = ({
    title,
    imageSrc,
    price,
    linkTo,
    currencySymbol = "$",
}) => {
    // Base del backend tomada del entorno y normalizada (sin slash final)
    const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "");
    const finalImage = imageSrc
        ? (imageSrc.startsWith("http") ? imageSrc : `${API_BASE ?? ""}${imageSrc}`)
        : BlazeBlue;

    return (
        <div className="product-card">
            <img src={finalImage} alt={title} />
            <h2>{title}</h2>
            <p>
                Precio: {typeof price === "number" ? `${currencySymbol}${price}` : price}
            </p>
            <Link to={linkTo}>Ingresar</Link>
        </div>
    );
};



export default ProductCard;
