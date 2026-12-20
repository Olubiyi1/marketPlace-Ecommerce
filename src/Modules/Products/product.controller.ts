import type { Request, Response } from "express";
import productService from "./product.service.js";
import ResponseHandler from "../../Utils/responseHandler.js";
import asyncHandler from "../../Utils/asyncHandler.js";
import AppError from "../../ErrorHandlers/appError.js";

class ProductController {
  getProductById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const product = await productService.findProductById(id as string);

    return ResponseHandler.success(
      res,
      "Product retrieved successfully",
      product,
    );
  });

  // get all products
  getAllProducts = asyncHandler(async (req: Request, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    if (page < 1 || limit < 1 || limit > 100) {
      throw new AppError("Invalid page number", 400);
    }
    const products = await productService.getAllProducts(page, limit);

    return ResponseHandler.success(
      res,
      "Products retrieved successfully",
      products,
    );
  });

  // search product

  searchProducts = asyncHandler(async (req: Request, res: Response) => {
    const search = req.query.name;
    if (typeof search !== "string" || search.trim()) {
      throw new AppError("Please provide a valid search term", 400);
    }
    const products = await productService.searchProducts(search.trim());

    return ResponseHandler.success(
      res,
      "Productd retrieved successfully",
      products,
    );
  });

  // get product by category
  getProductByCategory = asyncHandler(async (req: Request, res: Response) => {
    const categoryName = req.query.category as string;

    if (!categoryName) {
      throw new AppError("Please provide a category name", 400);
    }

    const products = await productService.findProductByCategory(categoryName);

    return ResponseHandler.success(
      res,
      "Products retrieved successfully",
      products,
    );
  });

  // create product
  createProduct = asyncHandler(async (req: Request, res: Response) => {
    const newProduct = req.body;
    const product = await productService.createProduct(newProduct);

    return ResponseHandler.created(
      res,
      "Product created successfully",
      product,
    );
  });

  // create many products

  async createManyProducts(req: Request, res: Response) {
    const { products } = req.body;

    const newProducts = await productService.createManyProducts(products);

    return ResponseHandler.created(
      res,
      "Products created successfully",
      newProducts,
    );
  }

  // update product
  updateProduct = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (typeof id !== "string") {
      throw new AppError("Invalid product ID", 400);
    }

    const updatedProduct = await productService.updateProduct(id, req.body);

    return ResponseHandler.success(
      res,
      "Product updated successfully",
      updatedProduct,
    );
  });

  // deactivate product
  deactivateProduct = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    if (typeof id !== "string") {
      throw new AppError("Invalid product ID", 400);
    }
    const deactivatedProduct = await productService.deactivateProduct(id);

    return ResponseHandler.success(
      res,
      "Product deactivated successfully",
      deactivatedProduct,
    );
  });
}

export default new ProductController();
