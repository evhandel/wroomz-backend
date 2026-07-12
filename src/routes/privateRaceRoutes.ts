import { Router } from "express";
import { RaceController } from "../controllers/RaceController";
import { validationMiddleware } from "../middleware/validationMiddleware";
import { raceOwnershipMiddleware } from "../middleware/raceOwnershipMiddleware";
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
  raceOwnershipMiddleware,
  validationMiddleware(UpdateRaceDto),
  RaceController.updateRace,
);

// Delete race (private)
router.delete("/:id", raceOwnershipMiddleware, RaceController.deleteRace);

export default router;
