import { Router } from "express";
import cartController from "./cart.controller.js";
import authenticate from "../../Middlewares/authMiddleware.js";


const cartRouter = Router();

cartRouter.get("/",authenticate, cartController.viewCart);
cartRouter.post("/add-to-cart", authenticate, cartController.addItems);
cartRouter.patch("/update/:cartItemId",authenticate, cartController.updateCart);
cartRouter.delete("/remove/:cartItemId",authenticate, cartController.removeItem);
cartRouter.delete("/clear-cart/",authenticate,cartController.clearCart)

export default cartRouter;