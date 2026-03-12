import { Router } from "express";
import { RaceController } from "../controllers/RaceController";
import { validationMiddleware } from "../middleware/validationMiddleware";
import { CreateRaceDto, UpdateRaceDto } from "../dtos/RaceDto";

const router = Router();

// Create new race (private)
router.post(
  "/",
  validationMiddleware(CreateRaceDto),
  RaceController.createRace,
);

// Update race (private)
router.put(
  "/:id",
  validationMiddleware(UpdateRaceDto),
  RaceController.updateRace,
);

// Delete race (private)
router.delete("/:id", RaceController.deleteRace);

export default router;
