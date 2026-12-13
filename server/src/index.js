import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "./app.js";

const root = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(root, "..", ".env") });

const port = Number(process.env.PORT) || 5000;
const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/till";

try {
  await mongoose.connect(uri);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Till API listening on http://localhost:${port}`);
  });
} catch (error) {
  console.error("Till API failed to start.", error);
  process.exit(1);
}
