type ErrorDetails = Record<string, string[]>;

class HttpError extends Error {
  status: number;
  errors?: ErrorDetails;

  constructor(status: number, message: string, errors?: ErrorDetails) {
    super(message);
    this.status = status;
    this.errors = errors;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export default HttpError;
