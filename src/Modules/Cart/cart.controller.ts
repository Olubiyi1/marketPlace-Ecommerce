import cartService from "./cart.service.js";
import asyncHandler from "../../Utils/asyncHandler.js";
import type { Response, Request } from "express";
import ResponseHandler from "../../Utils/responseHandler.js";

class CartController {
  // View cart
  viewCart = asyncHandler(async (req: Request, res: Response) => {
    const custId = req.user!.id

    const cart = await cartService.viewCart(custId);

    return ResponseHandler.success(res, "Cart fetched successfully", cart);
  });

  // Add item to cart
  addItems = asyncHandler(async (req: Request, res: Response) => {
    const { items } = req.body;
    const custId = req.user!.id

    const cart = await cartService.addToCart(custId, items);

    return ResponseHandler.created(
      res,
      "Items successfully added to cart",
      cart,
    );
  });

  // Update cart item
  updateCart = asyncHandler(async (req: Request, res: Response) => {
    const {quantity } = req.body;
    const custId = req.user!.id
    const cartItemId = req.params.cartItemId as string;

    const item = await cartService.updateCartItem(custId, cartItemId, quantity);

    return ResponseHandler.success(res, "Item successfully updated", item);
  });

  // Remove item from cart
  removeItem = asyncHandler(async (req: Request, res: Response) => {
    const custId = req.user!.id
    const cartItemId = req.params.cartItemId as string;

    await cartService.deleteCartItem(custId, cartItemId);

    return ResponseHandler.success(res, "Item removed successfully");
  });

  // clear cust cart
  clearCart = asyncHandler(async (req: Request, res: Response) => {
    const custId = req.user!.id
    await cartService.clearcart(custId);
    return ResponseHandler.success(res, "Cart cleared");
  });
}

export default new CartController();
