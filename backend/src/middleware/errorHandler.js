export const errorHandler = (error, _request, response, _next) => {
  const isValidationError = error.name === 'ZodError';
  const statusCode = error.statusCode || (isValidationError ? 400 : 500);

  response.status(statusCode).json({
    message: error.message || 'Something went wrong',
    details: error.details || (isValidationError ? error.flatten().fieldErrors : undefined)
  });
};
