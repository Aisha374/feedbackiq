import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import feedbackRoutes from "./routes/feedback.js";
// import analyticsRoutes from "./routes/analytics.js";  // off until the dashboard has a login

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
import rateLimit from "express-rate-limit";

app.set("trust proxy", 1); // Render puts a proxy in front of your app
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 1000 }));
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.send("ok"));

app.use("/api/feedback", feedbackRoutes);
// app.use("/api/analytics", analyticsRoutes);

app.use(express.static(path.join(__dirname, "../client/dist")));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server on port ${PORT}`));