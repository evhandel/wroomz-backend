import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { User } from "../models/User";
import { Race } from "../models/Race";
import { AuthService } from "../services/AuthService";
import { CreateTeamUserDto, UpdateTeamUserDto } from "../dtos/AdminDto";
import type { TeamUserListItem } from "@evhandel/wroomz-types";

const userRepository = AppDataSource.getRepository(User);
const raceRepository = AppDataSource.getRepository(Race);

function toTeamUserListItem(user: User): TeamUserListItem {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    teamName: user.teamName,
    logoKey: user.logoKey,
    organizer: user.organizer,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class AdminController {
  static async listTeamUsers(_req: Request, res: Response): Promise<void> {
    try {
      const users = await userRepository.find({
        order: { createdAt: "ASC" },
      });
      res.json(users.map(toTeamUserListItem));
    } catch (error) {
      console.error("Error listing team users:", error);
      res.status(500).json({ message: "Error listing team users" });
    }
  }

  static async createTeamUser(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body as CreateTeamUserDto;

      const existing = await userRepository.findOne({
        where: { email: body.email },
      });
      if (existing) {
        res.status(409).json({ message: "Email already in use" });
        return;
      }

      const hashedPassword = await AuthService.hashPassword(body.password);

      const user = userRepository.create({
        email: body.email,
        password: hashedPassword,
        firstName: body.firstName,
        lastName: body.lastName,
        teamName: body.teamName,
        logoKey: body.logoKey ?? null,
        organizer: body.organizer ?? null,
        role: "TEAM",
      });

      const saved = await userRepository.save(user);
      res.status(201).json(toTeamUserListItem(saved));
    } catch (error) {
      console.error("Error creating team user:", error);
      res.status(400).json({ message: "Error creating team user" });
    }
  }

  static async updateTeamUser(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        res.status(400).json({ message: "Invalid user ID" });
        return;
      }

      const user = await userRepository.findOne({ where: { id } });
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      const body = req.body as UpdateTeamUserDto;

      if (body.email !== undefined && body.email !== user.email) {
        const taken = await userRepository.findOne({
          where: { email: body.email },
        });
        if (taken) {
          res.status(409).json({ message: "Email already in use" });
          return;
        }
        user.email = body.email;
      }

      if (body.password !== undefined) {
        user.password = await AuthService.hashPassword(body.password);
      }
      if (body.firstName !== undefined) user.firstName = body.firstName;
      if (body.lastName !== undefined) user.lastName = body.lastName;
      if (body.teamName !== undefined) user.teamName = body.teamName;
      if (body.logoKey !== undefined) user.logoKey = body.logoKey;
      if (body.organizer !== undefined) user.organizer = body.organizer;

      const saved = await userRepository.save(user);
      res.json(toTeamUserListItem(saved));
    } catch (error) {
      console.error("Error updating team user:", error);
      res.status(400).json({ message: "Error updating team user" });
    }
  }

  static async deleteTeamUser(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        res.status(400).json({ message: "Invalid user ID" });
        return;
      }

      if (req.user && req.user.id === id) {
        res.status(400).json({ message: "Cannot delete yourself" });
        return;
      }

      const user = await userRepository.findOne({ where: { id } });
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      if (user.role === "SUPERADMIN") {
        res.status(400).json({ message: "Cannot delete a SUPERADMIN" });
        return;
      }

      const ownedRaces = await raceRepository.count({
        where: { ownerId: id },
      });
      if (ownedRaces > 0) {
        res.status(409).json({
          message: "User owns one or more races and cannot be deleted",
        });
        return;
      }

      await userRepository.remove(user);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting team user:", error);
      res.status(500).json({ message: "Error deleting team user" });
    }
  }
}
