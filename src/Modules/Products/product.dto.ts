export type CreateProductData = {
  name: string;
  categoryId: string;
  price: number;
  quantity: number;
  image?: string;
};

export type UpdateProductData = {
  name?: string;
  categoryId?: string;
  price?: number;
  quantity?: number;
  image?: string;
};