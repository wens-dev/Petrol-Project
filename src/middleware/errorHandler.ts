import { Request, Response, NextFunction } from "express";
import { HttpError } from "../utils/errors";

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.code,
      message: err.message,
    });
  }

  return res.status(500).json({
    error: "INTERNAL_ERROR",
    message: "Unexpected server error",
  });
};
