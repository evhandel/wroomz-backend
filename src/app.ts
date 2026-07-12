import "reflect-metadata";
import dotenv from "dotenv";
dotenv.config();
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { AppDataSource } from "./config/database";
import authRoutes from "./routes/authRoutes";
import publicRaceRoutes from "./routes/publicRaceRoutes";
import privateRaceRoutes from "./routes/privateRaceRoutes";
import adminRoutes from "./routes/adminRoutes";
import { authMiddleware } from "./middleware/authMiddleware";

const app = express();
const PORT = process.env.PORT || 3000;

// Large body limit only for race routes (large JSONB payloads)
app.use(
  "/api/races",
  express.json({ limit: "50mb" }),
  express.urlencoded({ limit: "50mb", extended: true }),
);

// Default body limit for all other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:3000" }));
app.use(helmet());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Public routes
app.use("/api/auth", authRoutes);
app.use("/api/public/races", publicRaceRoutes);

// Protected routes (require authentication)
app.use("/api/races", authMiddleware, privateRaceRoutes);
app.use("/api/admin", authMiddleware, adminRoutes);

// Error handling middleware
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    message: "Internal server error",
    details: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Initialize database connection
AppDataSource.initialize()
  .then(() => {
    console.log("Data Source has been initialized!");

    // Start server
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error: Error) => {
    console.error("Error during Data Source initialization:", error);
  });
