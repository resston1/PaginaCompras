// Article.tsx
import React, { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import type { Category } from "../types";
import { getAllCategories, getProductsByCategory } from "../services/products";
import "./Article.css";

const MAX_PRODUCTS_PER_CATEGORY = 5;
 
const Article: React.FC = () => {
    //aqui se guardan las categorias, donde setactegories remplaza el valor guardado en categoria que sigue la planilla de category
    const [categories, setCategories] = useState<Category[]>([]);
    //una vez se cargen todos los productos pasa a False asi da paso al renderizado de los mismos
    const [loading, setLoading] = useState(true);
    //aqui se guardan los errores posibles que surgan durante la carga
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        (async () => {
            try {
                // 1) Traer categorías reales
                const cats = await getAllCategories();
                // 2) Por cada categoría, traer hasta MAX_PRODUCTS_PER_CATEGORY productos
                const withProducts = await Promise.all(
                    cats.map(async (c) => {
                        const prods = await getProductsByCategory(c.id, MAX_PRODUCTS_PER_CATEGORY, 0);
                        const category: Category = { id: c.id, name: c.name, products: prods };
                        return category;
                    })
                );
                if (isMounted) setCategories(withProducts);
            } catch (err: any) {
                //si ocurre un error, se guarda en error
                if (isMounted) setError(err?.message || "Error cargando datos");
            } finally {
                if (isMounted) setLoading(false);
            }
        })();
        return () => {
            isMounted = false;
        };
    }, []);

    if (loading) {
        return <div className="article-loading">Cargando productos...</div>;
    }
    if (error) {
        return <div className="article-error">Ocurrió un error: {error}</div>;
    }

    return (
        <article className="article">
            {categories.map((category) => (
                <section key={category.id} className="article-category">
                    <div className="article-category-title">
                        <h1>{category.name}</h1>
                    </div>
                    <div className="article-products-sample">
                        {category.products.slice(0, MAX_PRODUCTS_PER_CATEGORY).map((product) => (
                            <ProductCard
                                key={product.id}
                                title={product.title}
                                price={product.price}
                                imageSrc={product.imageSrc}
                                linkTo={`/producto/${product.id}`}
                            />
                        ))}
                    </div>
                </section>
            ))}
        </article>
    );
};
export default Article;
