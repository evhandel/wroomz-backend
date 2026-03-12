import { Request, Response } from "express";
import { AuthService } from "../services/AuthService";

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { firstName, lastName, email, password, inviteCode } = req.body;

      if (!process.env.INVITE_CODE) {
        res.status(403).json({ message: "Registration is disabled" });
        return;
      }

      if (inviteCode !== process.env.INVITE_CODE) {
        res.status(403).json({ message: "Invalid invite code" });
        return;
      }

      const userData = await AuthService.register({
        firstName,
        lastName,
        email,
        password,
      });

      res.status(201).json(userData);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Registration failed" });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      const userData = await AuthService.login(email, password);
      res.json(userData);
    } catch (error: any) {
      res
        .status(401)
        .json({ message: error.message || "Authentication failed" });
    }
  }
}
