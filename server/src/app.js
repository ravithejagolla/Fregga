import express from "express";
import cors from "cors";
import expensesRouter from "./routes/expenses.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();
  const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

  app.use(cors({ origin }));
  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ ok: true, service: "till" });
  });

  app.use("/api/expenses", expensesRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
