import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Race } from "../models/Race";
import { CreateRaceDto, UpdateRaceDto } from "../dtos/RaceDto";
import type {
  RaceResponse,
  RaceListResponse,
} from "@evhandel/wroomz-types";

const raceRepository = AppDataSource.getRepository(Race);

function toRaceResponse(race: Race): RaceResponse {
  return {
    id: race.id,
    name: race.name,
    organizer: race.organizer,
    isPublished: race.isPublished,
    teamsAndPilots: race.teamsAndPilots,
    settings: race.settings,
    penalties: race.penalties,
    results: race.results,
    lapsNotDelimiters: race.lapsNotDelimiters,
    stintByPilots: race.stintByPilots,
    rawData: race.rawData,
    calculatedData: race.calculatedData,
    ownerId: race.ownerId,
    teamName: race.owner ? race.owner.teamName : null,
    logoKey: race.owner ? race.owner.logoKey : null,
    createdAt: race.createdAt.toISOString(),
    updatedAt: race.updatedAt.toISOString(),
  };
}

function toRaceListItem(race: Race): RaceListResponse {
  return {
    id: race.id,
    name: race.name,
    organizer: race.organizer,
    isPublished: race.isPublished,
    ownerId: race.ownerId,
    teamName: race.owner ? race.owner.teamName : null,
    logoKey: race.owner ? race.owner.logoKey : null,
    createdAt: race.createdAt.toISOString(),
    updatedAt: race.updatedAt.toISOString(),
  };
}

export class RaceController {
  static async getAllRaces(req: Request, res: Response): Promise<void> {
    try {
      const qb = raceRepository
        .createQueryBuilder("race")
        .leftJoinAndSelect("race.owner", "owner")
        .select([
          "race.id",
          "race.name",
          "race.organizer",
          "race.isPublished",
          "race.ownerId",
          "race.createdAt",
          "race.updatedAt",
          "owner.id",
          "owner.teamName",
          "owner.logoKey",
        ])
        .orderBy("race.createdAt", "DESC");

      if (!req.user) {
        qb.where("race.isPublished = :published", { published: true });
      }

      const races = await qb.getMany();

      res.json(races.map(toRaceListItem));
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

      const race = await raceRepository.findOne({
        where: { id },
        relations: { owner: true },
      });

      if (!race || (!req.user && !race.isPublished)) {
        res.status(404).json({ message: "Race not found" });
        return;
      }

      res.json(toRaceResponse(race));
    } catch {
      res.status(500).json({ message: "Error fetching race" });
    }
  }

  static async createRace(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ message: "Authentication required" });
        return;
      }

      const body = req.body as CreateRaceDto;

      // Organizer enforcement:
      //  - SUPERADMIN may set organizer freely (defaults to 'wroomz' if absent).
      //  - TEAM users always get their own organizer regardless of body.
      //    (TEAM users with organizer=null fall back to 'wroomz'.)
      let organizer: "wroomz" | "noorracing";
      if (req.user.role === "SUPERADMIN") {
        organizer = body.organizer ?? "wroomz";
      } else {
        organizer = req.user.organizer ?? "wroomz";
      }

      const race = new Race();
      race.name = body.name;
      race.organizer = organizer;
      race.isPublished = body.isPublished ?? false;
      race.teamsAndPilots = body.teamsAndPilots ?? null;
      race.settings = body.settings ?? null;
      race.penalties = body.penalties ?? null;
      race.results = body.results ?? null;
      race.lapsNotDelimiters = body.lapsNotDelimiters ?? null;
      race.stintByPilots = body.stintByPilots ?? null;
      race.rawData = body.rawData ?? null;
      race.calculatedData = body.calculatedData ?? null;
      race.ownerId = req.user.id;

      const savedRace = await raceRepository.save(race);

      const fullRace = await raceRepository.findOne({
        where: { id: savedRace.id },
        relations: { owner: true },
      });

      if (!fullRace) {
        res.status(500).json({ message: "Error creating race" });
        return;
      }

      res.status(201).json(toRaceResponse(fullRace));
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

      // Only SUPERADMIN may change the organizer of an existing race.
      if (body.organizer !== undefined && body.organizer !== race.organizer) {
        if (!req.user || req.user.role !== "SUPERADMIN") {
          res
            .status(403)
            .json({ message: "Only SUPERADMIN may change the organizer" });
          return;
        }
        race.organizer = body.organizer;
      }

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

      await raceRepository.save(race);

      const fullRace = await raceRepository.findOne({
        where: { id: race.id },
        relations: { owner: true },
      });

      if (!fullRace) {
        res.status(500).json({ message: "Error updating race" });
        return;
      }

      res.json(toRaceResponse(fullRace));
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
