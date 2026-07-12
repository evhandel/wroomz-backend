import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/AuthService";
import { JwtUserPayload } from "../types/auth";

// Extend the Request interface to include the user field
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Get the token from the Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({ message: "Authorization token not provided" });
      return;
    }

    // Validate token format: "Bearer [JWT]"
    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer") {
      res.status(401).json({ message: "Invalid token format" });
      return;
    }

    const token = parts[1];

    // Verify the token
    const decoded = AuthService.verifyToken(token);

    if (!decoded.role) {
      res
        .status(401)
        .json({ message: "Token is stale — please log in again" });
      return;
    }

    // Attach user data to the request object
    req.user = decoded;

    next();
  } catch (error: any) {
    res.status(401).json({ message: error.message || "Invalid token" });
    return;
  }
};

// Optional auth — does not block the request, but attaches user if the token is valid
export const optionalAuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return next();
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer") {
      return next();
    }

    const token = parts[1];
    const decoded = AuthService.verifyToken(token);
    if (!decoded.role) {
      // Stale token — silently skip attaching user
      return next();
    }
    req.user = decoded;
  } catch {
    // Ignore errors — simply don't set user
  }

  next();
};
