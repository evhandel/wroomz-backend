import { Router } from "express";
import { AuthController } from "../controllers/AuthController";
import { validationMiddleware } from "../middleware/validationMiddleware";
import { LoginDto } from "../dtos/AuthDto";
import { loginRateLimiter } from "../middleware/rateLimitMiddleware";

const router = Router();

// User login
router.post(
  "/login",
  loginRateLimiter,
  validationMiddleware(LoginDto),
  AuthController.login,
);

export default router;
