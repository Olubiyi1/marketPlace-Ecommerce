import { Router } from "express";
import categoryController from "./category.controller.js";

const categoryRouter = Router();

categoryRouter.get("/id/:id",categoryController.findCategoryById)
categoryRouter.get("/name/:name",categoryController.findCategoryByName)
categoryRouter.post("/",categoryController.createCategory)

export default categoryRouter;