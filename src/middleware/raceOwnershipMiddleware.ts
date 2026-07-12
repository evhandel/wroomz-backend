import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../config/database";
import { Race } from "../models/Race";

const raceRepository = AppDataSource.getRepository(Race);

export const raceOwnershipMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }

  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ message: "Invalid race ID" });
    return;
  }

  const race = await raceRepository.findOne({
    where: { id },
    select: ["id", "ownerId"],
  });

  if (!race) {
    res.status(404).json({ message: "Race not found" });
    return;
  }

  if (req.user.role === "SUPERADMIN" || race.ownerId === req.user.id) {
    next();
    return;
  }

  res.status(403).json({ message: "Forbidden" });
};
