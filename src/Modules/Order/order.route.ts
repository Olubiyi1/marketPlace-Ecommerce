import express from "express";
import orderController from "./order.controller.js";
import authenticate from "../../Middlewares/authMiddleware.js";
import restrictTo from "../../Middlewares/restrictTo.js";

const orderRouter = express();

orderRouter.post("/create-orders/:customerId", orderController.createOrder);
orderRouter.get("/customer/:customerId", orderController.getMyOrders);
orderRouter.get("/customer/:customerId/orders/:orderId",authenticate,restrictTo("ADMIN"),orderController.getCustomerOrderById);

export default orderRouter;
