import asyncHandler from "../../Utils/asyncHandler.js";
import type { Request, Response } from "express";
import categoryService from "./category.service.js";
import ResponseHandler from "../../Utils/responseHandler.js";

class CategoryController {

  getAllCategory = asyncHandler(async(req: Request, res: Response)=>{
    const allCategory = await categoryService.getAllCategory()
    return ResponseHandler.success(res,"All categories retrieved",allCategory)

  })
  
  createCategory = asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.body;

    const newCategory = await categoryService.createCategory(name);

    return ResponseHandler.created(
      res,
      `Category ${newCategory.name} created successfully`,
      newCategory,
    );
  });

  findCategoryById = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;

    const category = await categoryService.findCategoryById(id);

    return ResponseHandler.success(
      res,
      "Category successfully retrieved",
      category,
    );
  });

  findCategoryByName = asyncHandler(async (req: Request, res: Response) => {
    const name = req.params.name as string;

    const category = await categoryService.findCategoryByName(name);

    return ResponseHandler.success(
      res,
      `Category ${category.name} retrieved successfully`,
      category,
    );
  });
}

export default new CategoryController();
