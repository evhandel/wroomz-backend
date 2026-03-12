import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Race } from "../models/Race";
import { CreateRaceDto, UpdateRaceDto } from "../dtos/RaceDto";

const raceRepository = AppDataSource.getRepository(Race);

export class RaceController {
  static async getAllRaces(req: Request, res: Response): Promise<void> {
    try {
      const where = req.user ? {} : { isPublished: true };

      const races = await raceRepository.find({
        select: ["id", "name", "isPublished", "createdAt", "updatedAt"],
        where,
        order: {
          createdAt: "DESC",
        },
      });

      res.json(races);
    } catch {
      res.status(500).json({ message: "Error fetching races" });
    }
  }

  static async getRaceById(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);

      if (isNaN(id)) {
        res.status(400).json({ message: "Invalid race ID" });
        return;
      }

      const where = req.user ? { id } : { id, isPublished: true };

      const race = await raceRepository.findOne({ where });

      if (!race) {
        res.status(404).json({ message: "Race not found" });
        return;
      }

      res.json(race);
    } catch {
      res.status(500).json({ message: "Error fetching race" });
    }
  }

  static async createRace(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body as CreateRaceDto;
      const race = new Race();
      race.name = body.name;
      race.isPublished = body.isPublished ?? false;
      race.teamsAndPilots = body.teamsAndPilots ?? null;
      race.settings = body.settings ?? null;
      race.penalties = body.penalties ?? null;
      race.results = body.results ?? null;
      race.lapsNotDelimiters = body.lapsNotDelimiters ?? null;
      race.stintByPilots = body.stintByPilots ?? null;
      race.rawData = body.rawData ?? null;
      race.calculatedData = body.calculatedData ?? null;

      const savedRace = await raceRepository.save(race);

      res.status(201).json(savedRace);
    } catch (error) {
      console.error("Error creating race:", error);
      res.status(400).json({ message: "Error creating race" });
    }
  }

  static async updateRace(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);

      if (isNaN(id)) {
        res.status(400).json({ message: "Invalid race ID" });
        return;
      }

      const race = await raceRepository.findOne({ where: { id } });

      if (!race) {
        res.status(404).json({ message: "Race not found" });
        return;
      }

      const body = req.body as UpdateRaceDto;
      if (body.name !== undefined) race.name = body.name;
      if (body.isPublished !== undefined) race.isPublished = body.isPublished;
      if (body.teamsAndPilots !== undefined) race.teamsAndPilots = body.teamsAndPilots;
      if (body.settings !== undefined) race.settings = body.settings;
      if (body.penalties !== undefined) race.penalties = body.penalties;
      if (body.results !== undefined) race.results = body.results;
      if (body.lapsNotDelimiters !== undefined) race.lapsNotDelimiters = body.lapsNotDelimiters;
      if (body.stintByPilots !== undefined) race.stintByPilots = body.stintByPilots;
      if (body.rawData !== undefined) race.rawData = body.rawData;
      if (body.calculatedData !== undefined) race.calculatedData = body.calculatedData;

      const updatedRace = await raceRepository.save(race);

      res.json(updatedRace);
    } catch (error) {
      console.error("Error updating race:", error);
      res.status(400).json({ message: "Error updating race" });
    }
  }

  static async deleteRace(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);

      if (isNaN(id)) {
        res.status(400).json({ message: "Invalid race ID" });
        return;
      }

      const race = await raceRepository.findOne({ where: { id } });

      if (!race) {
        res.status(404).json({ message: "Race not found" });
        return;
      }

      await raceRepository.remove(race);

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting race:", error);
      res.status(500).json({ message: "Error deleting race" });
    }
  }
}
