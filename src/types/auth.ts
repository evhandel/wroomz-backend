export interface JwtUserPayload {
  id: number;
  email: string;
  iat?: number;
  exp?: number;
}
