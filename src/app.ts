import express from "express"
import productRouter from "./Modules/Products/product.route.js"
import orderRouter from "./Modules/Order/order.route.js";
import userRoute from "./Modules/User/user.route.js";
import cartRouter from "./Modules/Cart/cart.route.js";
import { notFound } from "./ErrorHandlers/notFound.js";
import { globalErrorHandler } from "./ErrorHandlers/globalErrorHandler.js";

const app = express()
app.use(express.json());
app.get("/test",(req,res)=>{
    res.send("server is working")
})

app.use("/api/users",userRoute)
app.use("/api/products",productRouter)
app.use("/api/orders",orderRouter)
app.use("/api/cart",cartRouter)

app.use(notFound)
app.use(globalErrorHandler)


export default app;
