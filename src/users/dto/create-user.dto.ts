import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama harus diisi' })
  @MaxLength(100)
  nama: string;

  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(150)
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password minimal 8 karakter' })
  @MaxLength(72)
  password: string;

  @IsOptional()
  @Matches(/^\d{8,15}$/, { message: 'Nomor telepon harus 8-15 digit angka' })
  phone?: string;

  @IsOptional()
  @IsString()
  alamat?: string;
}