function errorCatcher(err, req, res, _next) {
  const status = err.statusCode || 500;
  const message =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Unexpected server error';

  if (status >= 500) {
    console.error('[Festora API Error]', err);
  }

  const payload = {
    ok: false,
    error: message,
  };
  if (err.details) {
    payload.details = err.details;
  }

  res.status(status).json(payload);
}

module.exports = errorCatcher;
