import { Response, NextFunction } from "express";
import { RequestWithContext } from "./authContext";
import { forbidden } from "../utils/errors";

export const requirePermission = (permissionCode: string) => {
  return (req: RequestWithContext, _res: Response, next: NextFunction) => {
    const context = req.context;
    if (!context) {
      return next(forbidden("Missing auth context"));
    }
    if (!context.permissions.includes(permissionCode)) {
      return next(forbidden("Missing permission"));
    }
    return next();
  };
};
