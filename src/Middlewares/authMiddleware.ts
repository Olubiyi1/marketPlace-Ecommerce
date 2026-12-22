import jwt from "jsonwebtoken";
import AppError from "../ErrorHandlers/appError.js";
import type { UserPayload } from "../Guards/guards.js";
import Guards from "../Guards/guards.js";
import type { Request, Response, NextFunction } from "express";
import asyncHandler from "../Utils/asyncHandler.js";
import userService from "../Modules/User/user.service.js";

const authenticate = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    // extract token from the header
    const authorization = req.headers.authorization;
    if (!authorization) {
      throw new AppError("Not authorized", 401);
    }
    // split bearer from token
    const [scheme, token] = authorization.split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new AppError("Invalid authorization format", 401);
    }

    // verify access token
    const decoded = Guards.verifyAccessToken(token);

    // query db to be sure user has a valid token
    const user = await userService.getUserById(decoded.sub);

    if (!user) {
      throw new AppError("User no longer exists", 401);
    }

    req.user = {
        id:user.id,
        role:user.role
    }
    next()
  },
);

export default authenticate;
