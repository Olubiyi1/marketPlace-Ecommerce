import asyncHandler from "../../Utils/asyncHandler.js";
import ResponseHandler from "../../Utils/responseHandler.js";
import paymentService from "./payment.service.js";
import type { Request, Response } from "express";

class PaymentController {
  initializePayment = asyncHandler(async (req: Request, res: Response) => {
    const { orderId, customerId } = req.body;
    const idempotencyKey = req.headers["idempotency-key"] as string;

    const payment = await paymentService.initializePayment(
      orderId,
      customerId,
      idempotencyKey,
    );

    return ResponseHandler.success(
      res,
      "Payment initialized successfully",
      payment,
    );
  });

  verifyPayment = asyncHandler(async (req: Request, res: Response) => {
    const { reference } = req.params;

    const payment = await paymentService.verifyPayment(reference as string);

    return ResponseHandler.success(res, payment.message, payment);
  });
  webhook = asyncHandler(async (req: Request, res: Response) => {
    console.log(req.body);

    return ResponseHandler.success(res,"Webhook received successfully");
  });
}

export default new PaymentController();
