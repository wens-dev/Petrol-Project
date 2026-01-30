import { Response, NextFunction } from "express";
import { RequestWithContext } from "./authContext";
import { forbidden } from "../utils/errors";

export const requireMinRoleLevel = (minLevel: number) => {
  return (req: RequestWithContext, _res: Response, next: NextFunction) => {
    const context = req.context;
    if (!context) {
      return next(forbidden("Missing auth context"));
    }
    if (context.roleLevel < minLevel) {
      return next(forbidden("Insufficient hierarchy level"));
    }
    return next();
  };
};
