import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama role harus diisi' })
  @MaxLength(85)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}