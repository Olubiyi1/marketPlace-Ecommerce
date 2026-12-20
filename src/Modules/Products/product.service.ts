import AppError from "../../ErrorHandlers/appError.js";
import productRepository from "../../Repository/product.repository.js";
import { createLabel } from "../../Utils/createLabel.js";
import type { CreateProductData, UpdateProductData } from "./product.dto.js";
import categoryService from "../Category/category.service.js";

const productLogs = createLabel("PRODUCT_LOGS");

class ProductService {
  async findProductById(id: string) {
    const product = await productRepository.findProductById(id);

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    return product;
  }

  // get all products
  async getAllProducts(page:number,limit:number) {
    const skip = (page - 1) * limit
    const{products,totalProducts}= await productRepository.findAllProducts(skip,limit)
    const totalPages = Math.ceil(totalProducts/limit)
    productLogs.info("All products retrieved successfully");
    return {
      products,
      pagination:{
        totalProducts,
        totalPages,
        currentPage:page,
        limit
      }
    };
  }
  async searchProducts(search:string){
    if(!search.trim()){
      throw new AppError("Please provide a product to search",400)
    }
    const products = await productRepository.searcproduct(search)
    if(search.length === 0){
      throw new AppError("No matching products found",400)
    }
    return products
  }

  async findProductByCategory(categoryName: string) {
    const category = await categoryService.findCategoryByName(categoryName);

    const products = await productRepository.findProductByCategory(category.id);

    if (products.length === 0) {
      throw new AppError("No products found in this category", 404);
    }

    return products;
  }

  // create product
  async createProduct(data: CreateProductData) {
    const newProduct = await productRepository.createProduct(data);
    productLogs.info(`Product ${data.name} added to available product`);
    return newProduct;
  }
  // create bulk product
  async createManyProducts(data: CreateProductData[]) {
    const newProduct = await productRepository.createManyProducts(data);
    productLogs.info(`Product ${data.length} products added to available product`);
    return newProduct;
  }

  // update product
  async updateProduct(id: string, updatedData: UpdateProductData) {
    const existingProduct = await productRepository.findProductById(id);
    if (!existingProduct) {
      throw new AppError("Product not found", 404);
    }
    if (!existingProduct.isAvailable) {
      throw new AppError("Product is not available and can't be updated", 400);
    }
    const updatedProduct = await productRepository.updateProduct(
      id,
      updatedData,
    );
    productLogs.info(`Product ${id} updated successfully`);
    return updatedProduct;
  }

  async deactivateProduct(id: string) {
    const existingProduct = await productRepository.findProductById(id);

    if (!existingProduct) {
      throw new AppError("Product not found", 404);
    }

    if (!existingProduct.isAvailable) {
      throw new AppError("Product is already unavailable", 400);
    }

    const deactivatedProduct = await productRepository.deactivateProduct(id);

    productLogs.info(`${deactivatedProduct.name} currently set to unavailable`);

    return deactivatedProduct;
  }
}

export default new ProductService();
