import { Request, Response } from "express";
import { AuthService } from "../services/AuthService";

export class AuthController {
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
