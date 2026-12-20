import { Router } from "express";
import productController from "./product.controller.js";

const productRouter = Router();

productRouter.get("/", productController.getAllProducts);
productRouter.get("/category", productController.getProductByCategory);
productRouter.get("/:id", productController.getProductById);
productRouter.get("/search",productController.searchProducts)

productRouter.post("/", productController.createProduct);
productRouter.post("/bulk",productController.createManyProducts);
productRouter.patch("/deactivate/:id", productController.deactivateProduct);
productRouter.patch("/:id", productController.updateProduct);

export default productRouter;
