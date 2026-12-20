import type { Request, Response } from "express";
import orderService from "./order.service.js";
import ResponseHandler from "../../Utils/responseHandler.js";
import asyncHandler from "../../Utils/asyncHandler.js";

class OrderController {
  createOrder = asyncHandler(async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;

    const order = await orderService.createOrder(customerId);

    return ResponseHandler.created(res, "Order created successfully", order);
  });

  getCustomerOrderById = asyncHandler(async (req: Request, res: Response) => {
    const { customerId, orderId } = req.params;

    const order = await orderService.getCustomerOrderById(
      orderId as string,
      customerId as string,
    );

    return ResponseHandler.success(res, "Order retrieved successfully", order);
  });

  getMyOrders = asyncHandler(async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;

    const orders = await orderService.getMyOrders(customerId);

    return ResponseHandler.success(
      res,
      "Customer orders retrieved successfully",
      orders,
    );
  });
}

export default new OrderController();
