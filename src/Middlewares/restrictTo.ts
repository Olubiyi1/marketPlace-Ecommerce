import { Role } from "../generated/prisma/enums.js";
import AppError from "../ErrorHandlers/appError.js";
import type { Request, Response, NextFunction } from "express";

const restrictTo = (...allowedRole: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError("You are not logged in", 401));
      return;
    }
    if (!allowedRole.includes(req.user.role)) {
        next(new AppError("You are not authorized to perform this action", 403));
        return
    }
    next()
  };
};
export default restrictTo;
