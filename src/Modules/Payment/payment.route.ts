import { Router } from "express";
import paymentController from "./payment.controller.js";
import verifyPayment from "../../Middlewares/paystackWebhook.Middleware.js";

const paymentRoute = Router();

paymentRoute.post("/initialize-payments", paymentController.initializePayment);
paymentRoute.get("/verify/:reference", paymentController.verifyPayment);
paymentRoute.post("/webhook", verifyPayment, paymentController.webhook);
paymentRoute.post("/:reference/retry", paymentController.retryPayment);
paymentRoute.get("/history", paymentController.getPaymentHistory);
export default paymentRoute;
