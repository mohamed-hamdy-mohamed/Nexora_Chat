type ErrorDetails = Record<string, string[]>;

class HttpError extends Error {
  status: number;
  errors?: ErrorDetails;
  code?: string;

  constructor(
    status: number,
    message: string,
    errors?: ErrorDetails,
    code?: string,
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export default HttpError;
