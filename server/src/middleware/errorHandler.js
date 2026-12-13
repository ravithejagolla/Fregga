export function notFound(req, res) {
  res.status(404).json({
    error: { message: `No route for ${req.method} ${req.originalUrl}.` },
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: { message: "Request body must be valid JSON." } });
    return;
  }

  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    res.status(400).json({
      error: { message: "Check the highlighted fields.", details },
    });
    return;
  }

  if (err.name === "CastError") {
    res.status(400).json({ error: { message: "That expense id is not valid." } });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { message: "Something went wrong on the server." } });
}
