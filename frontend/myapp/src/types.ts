// src/types.ts
export type Product = {
  id: string;
  title: string;
  price: number;
  imageSrc?: string;
  description?: string;
  categoryId?: string; // mapeado desde backend category_id
};

export type Category = {
  id: string;
  name: string;
  products: Product[];
};
