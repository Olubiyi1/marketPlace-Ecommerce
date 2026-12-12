import cartService from "./cart.service.js";
import asyncHandler from "../../Utils/asyncHandler.js";
import type { Response, Request } from "express";
import ResponseHandler from "../../Utils/responseHandler.js";

class CartController {
    // View cart
    viewCart = asyncHandler(async (req: Request, res: Response) => {
        const { custId } = req.body;

        const cart = await cartService.viewCart(custId);

        return ResponseHandler.success(res, "Cart fetched successfully", cart);
    });

    // Add item to cart
    addItems = asyncHandler(async (req: Request, res: Response) => {
        const { custId, productId, quantity } = req.body;

        const cart = await cartService.addToCart(
            custId,
            productId,
            quantity
        );

        return ResponseHandler.created(
            res,
            "Item successfully added to cart",
            cart
        );
    });

    // Update cart item
    updateCart = asyncHandler(async (req: Request, res: Response) => {
        const { custId, quantity } = req.body;
        const cartItemId  = req.params.cartItemId as string;

        const item = await cartService.updateCartItem(
            custId,
            cartItemId,
            quantity
        );

        return ResponseHandler.success(
            res,
            "Item successfully updated",
            item
        );
    });

    // Remove item from cart
    removeItem = asyncHandler(async (req: Request, res: Response) => {
        const { custId } = req.body;
        const cartItemId  = req.params.cartItemId as string;

        await cartService.deleteCartItem(custId, cartItemId);

        return ResponseHandler.success(res, "Item removed successfully");
    });
}

export default new CartController();
