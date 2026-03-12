import { Router } from "express";
import { AuthController } from "../controllers/AuthController";
import { validationMiddleware } from "../middleware/validationMiddleware";
import { RegisterDto, LoginDto } from "../dtos/AuthDto";
import {
  loginRateLimiter,
  registerRateLimiter,
} from "../middleware/rateLimitMiddleware";

const router = Router();

// Register new user
router.post(
  "/register",
  registerRateLimiter,
  validationMiddleware(RegisterDto),
  AuthController.register,
);

// User login
router.post(
  "/login",
  loginRateLimiter,
  validationMiddleware(LoginDto),
  AuthController.login,
);

export default router;
