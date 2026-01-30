export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const notFound = (message: string): HttpError =>
  new HttpError(404, "NOT_FOUND", message);

export const badRequest = (message: string): HttpError =>
  new HttpError(400, "BAD_REQUEST", message);

export const forbidden = (message: string): HttpError =>
  new HttpError(403, "FORBIDDEN", message);

export const conflict = (message: string): HttpError =>
  new HttpError(409, "CONFLICT", message);
