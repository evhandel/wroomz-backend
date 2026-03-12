import { IsString, IsNotEmpty, IsEmail, MinLength } from "class-validator";
import { Expose } from "class-transformer";

export class RegisterDto {
  @Expose()
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @Expose()
  @IsEmail()
  email!: string;

  @Expose()
  @IsString()
  @MinLength(6)
  password!: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  inviteCode!: string;
}

export class LoginDto {
  @Expose()
  @IsEmail()
  email!: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  password!: string;
}
