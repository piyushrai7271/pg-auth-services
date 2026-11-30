const errorMiddleware = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // PostgreSQL SQLSTATE errors
  switch (err.code) {
    case "23505": // unique_violation
      statusCode = 409;
      message = "A record with that value already exists";
      break;

    case "23503": // foreign_key_violation
      statusCode = 400;
      message = "The referenced record does not exist";
      break;

    case "23502": // not_null_violation
      statusCode = 400;
      message = "A required database field is missing";
      break;

    case "23514": // check_violation
      statusCode = 400;
      message = "The data does not meet a database constraint";
      break;

    case "22P02": // invalid_text_representation
      statusCode = 400;
      message = "A value has an invalid format";
      break;
  }

  const response = {
    success: false,
    message,
  };

  if (errors.length > 0) {
    response.errors = errors;
  }

  // Show stack only in development
  if (process.env.NODE_ENV === "development") {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};


// higher order function for try catch 
const asyncHandler = (requestHandler) => {
  return (req, resp, next) => {
    Promise.resolve(requestHandler(req, resp, next))
           .catch((err) => next(err));
  };
};

export { errorMiddleware, asyncHandler };
