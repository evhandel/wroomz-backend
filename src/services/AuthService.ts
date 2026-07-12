import { AppDataSource } from "../config/database";
import { User } from "../models/User";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { JwtUserPayload } from "../types/auth";
import type { AuthUserResponse } from "@evhandel/wroomz-types";

const userRepository = AppDataSource.getRepository(User);
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is not set");
}
const JWT_SECRET: string = process.env.JWT_SECRET;

export class AuthService {
  static async hashPassword(plain: string): Promise<string> {
    return bcrypt.hash(plain, 10);
  }

  static async login(email: string, password: string): Promise<AuthUserResponse> {
    const user = await userRepository.findOne({
      where: { email },
    });

    if (!user) {
      throw new Error("Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    const token = this.generateToken(user);

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      organizer: user.organizer,
      teamName: user.teamName,
      logoKey: user.logoKey,
      token,
    };
  }

  static generateToken(user: User) {
    // Generate JWT token, excluding the password from the payload
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        organizer: user.organizer,
      },
      JWT_SECRET,
      { expiresIn: "24h" },
    );
  }

  static verifyToken(token: string): JwtUserPayload {
    try {
      return jwt.verify(token, JWT_SECRET) as JwtUserPayload;
    } catch {
      throw new Error("Invalid token");
    }
  }
}
