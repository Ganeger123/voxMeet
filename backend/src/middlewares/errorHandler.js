/**
 * Global error handler middleware
 */
export const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Default error
    let status = err.status || 500;
    let message = err.message || req.t('error.server_error');

    // Handle specific error types
    if (err.name === 'ValidationError') {
        status = 400;
        message = req.t('error.bad_request');
    }

    if (err.name === 'UnauthorizedError') {
        status = 401;
        message = req.t('auth.unauthorized');
    }

    // Send error response
    res.status(status).json({
        error: message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};

/**
 * 404 handler
 */
export const notFoundHandler = (req, res) => {
    res.status(404).json({
        error: req.t('error.not_found'),
    });
};

export default {
    errorHandler,
    notFoundHandler,
};
