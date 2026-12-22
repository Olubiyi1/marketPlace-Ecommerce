import express from "express";
import orderController from "./order.controller.js";
import authenticate from "../../Middlewares/authMiddleware.js";
import restrictTo from "../../Middlewares/restrictTo.js";

const orderRouter = express();

orderRouter.post("/create-orders/:customerId",authenticate, orderController.createOrder);
orderRouter.get("/customer/:customerId",authenticate, orderController.getMyOrders);
orderRouter.get("/customer/:customerId/orders/:orderId",authenticate,restrictTo("ADMIN"),orderController.getCustomerOrderById);

export default orderRouter;
