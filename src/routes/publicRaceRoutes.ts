import { Router } from "express";
import { RaceController } from "../controllers/RaceController";
import { optionalAuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Optional auth for all routes — authenticated users see all races
router.use(optionalAuthMiddleware);

// Get all races
router.get("/", RaceController.getAllRaces);

// Get race by id
router.get("/:id", RaceController.getRaceById);

export default router;
