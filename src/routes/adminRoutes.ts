import { Router } from "express";
import { AdminController } from "../controllers/AdminController";
import { superadminMiddleware } from "../middleware/superadminMiddleware";
import { validationMiddleware } from "../middleware/validationMiddleware";
import { adminWriteRateLimiter } from "../middleware/rateLimitMiddleware";
import { CreateTeamUserDto, UpdateTeamUserDto } from "../dtos/AdminDto";

const router = Router();

router.use(superadminMiddleware);

router.get("/users", AdminController.listTeamUsers);

router.post(
  "/users",
  adminWriteRateLimiter,
  validationMiddleware(CreateTeamUserDto),
  AdminController.createTeamUser,
);

router.put(
  "/users/:id",
  adminWriteRateLimiter,
  validationMiddleware(UpdateTeamUserDto),
  AdminController.updateTeamUser,
);

router.delete(
  "/users/:id",
  adminWriteRateLimiter,
  AdminController.deleteTeamUser,
);

export default router;
