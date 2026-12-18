/**
 * Wraps an async route handler so any rejected promise is passed to next(),
 * which sends it to the error-handling middleware. Saves a try/catch in every controller.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
