import { Router } from "express";
import productController from "./product.controller.js";
import restrictTo from "../../Middlewares/restrictTo.js";
import authenticate from "../../Middlewares/authMiddleware.js";

const productRouter = Router();

productRouter.get("/", productController.getAllProducts);
productRouter.get("/category", productController.getProductByCategory);
productRouter.get("/:id", productController.getProductById);
productRouter.get("/search",productController.searchProducts)

productRouter.post("/",authenticate, restrictTo("ADMIN"), productController.createProduct);
productRouter.post("/bulk",authenticate,restrictTo("ADMIN"),productController.createManyProducts);
productRouter.patch("/deactivate/:id", authenticate, restrictTo("ADMIN"), productController.deactivateProduct);
productRouter.patch("/:id",authenticate, restrictTo("ADMIN"), productController.updateProduct);

export default productRouter;
