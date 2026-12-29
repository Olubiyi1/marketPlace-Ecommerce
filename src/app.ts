import express from "express";
import productRouter from "./Modules/Products/product.route.js";
import orderRouter from "./Modules/Order/order.route.js";
import userRoute from "./Modules/User/user.route.js";
import cartRouter from "./Modules/Cart/cart.route.js";
import { notFound } from "./ErrorHandlers/notFound.js";
import { globalErrorHandler } from "./ErrorHandlers/globalErrorHandler.js";
import categoryRouter from "./Modules/Category/category.route.js";
import paymentRoute from "./Modules/Payment/payment.route.js";

const app = express();
// Webhook receives the raw request body
app.use("/api/v1/payments/webhook", express.raw({ type: "application/json" }));
app.use(express.json());
app.get("/test", (req, res) => {
  res.send("server is working");
});

app.use("/api/v1/users", userRoute);
app.use("/api/v1/products", productRouter);
app.use("/api/v1/orders", orderRouter);
app.use("/api/v1/cart", cartRouter);
app.use("/api/v1/category", categoryRouter);
app.use("/api/v1/payments", paymentRoute);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
