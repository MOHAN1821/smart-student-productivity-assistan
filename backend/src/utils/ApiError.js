/**
 * An Error that carries an HTTP status code.
 * Throw it from controllers; the central error handler turns it into a JSON response.
 */
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    if (details) this.details = details;
  }
}

export default ApiError;
