import { IsString, IsNotEmpty, IsEmail } from "class-validator";
import { Expose } from "class-transformer";

export class LoginDto {
  @Expose()
  @IsEmail()
  email!: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  password!: string;
}
