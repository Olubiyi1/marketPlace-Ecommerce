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
    const payload = JSON.parse((req.body as Buffer).toString("utf8"));

    const { event, data } = payload;

    await paymentService.handleWebhook(event, data);

    return ResponseHandler.success(res, "Webhook processed successfully", null);
  });

  retryPayment = asyncHandler(async (req: Request, res: Response) => {
    const { reference } = req.params;
    const customerId = req.body.customerId

    const payment = await paymentService.retryPayment(reference as string, customerId);

    return ResponseHandler.success(
      res,
      "Payment retry initialized successfully",
      payment,
    );
  });

  getPaymentHistory = asyncHandler(async (req: Request, res: Response) => {
    const customerId = req.body;

    const result = await paymentService.getPaymentHistory(customerId);

    return ResponseHandler.success(
        res,
        result.message,
        result.payments,
    );
});
}

export default new PaymentController();
