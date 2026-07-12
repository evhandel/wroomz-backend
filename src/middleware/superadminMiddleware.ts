import { Request, Response, NextFunction } from "express";

export const superadminMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }

  if (req.user.role !== "SUPERADMIN") {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  next();
};
