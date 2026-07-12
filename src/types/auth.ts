import type { UserRole, Organizer } from "@evhandel/wroomz-types";

export interface JwtUserPayload {
  id: number;
  email: string;
  role: UserRole;
  organizer: Organizer | null;
  iat?: number;
  exp?: number;
}
