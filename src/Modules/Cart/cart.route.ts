import { Router } from "express";
import cartController from "./cart.controller.js";

const cartRouter = Router();

cartRouter.get("/", cartController.viewCart);
cartRouter.post("/add-to-cart", cartController.addItems);
cartRouter.patch("/update/:cartItemId", cartController.updateCart);
cartRouter.delete("/remove/:cartItemId", cartController.removeItem);

export default cartRouter;