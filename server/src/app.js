import express from "express";
import cors from "cors";
import expensesRouter from "./routes/expenses.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();
  const allowedOrigins = new Set([
    "http://localhost:5173",
    "https://freggatill.netlify.app",
    ...(process.env.CLIENT_ORIGIN || "").split(",").map((origin) => origin.trim()).filter(Boolean),
  ]);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
    }),
  );
  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ ok: true, service: "till" });
  });

  app.use("/api/expenses", expensesRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
