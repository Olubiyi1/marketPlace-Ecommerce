import { Router } from "express";
import paymentController from "./payment.controller.js";

const paymentRoute = Router()

paymentRoute.post("/initialize-payments",paymentController.initializePayment)
paymentRoute.get("/verify/:reference", paymentController.verifyPayment);
paymentRoute.post("/webhook", paymentController.webhook);
export default paymentRoute;