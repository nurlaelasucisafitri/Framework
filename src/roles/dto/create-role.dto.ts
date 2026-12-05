import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRoleDto {
    @IsString()
    @IsNotEmpty({ message: 'name harus diisi' })
    @MaxLength(85)
    name: string;

    @IsOptional()
    @IsString()
    description?: string;
}