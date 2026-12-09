import { IsBoolean, IsIn, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { SUPPORTED_ACTIONS, SUPPORTED_SUBJECTS } from '../../common/constants/rbac.constants.js';

export class CreatePermissionDto {
  @IsIn(SUPPORTED_ACTIONS, { message: `action harus salah satu dari: ${SUPPORTED_ACTIONS.join(', ')}` })
  action: string;

  @IsIn(SUPPORTED_SUBJECTS, { message: `subject harus salah satu dari: ${SUPPORTED_SUBJECTS.join(', ')}` })
  subject: string;

  // contoh: { "created_by": "$user.id" }
  @IsOptional()
  @IsObject()
  conditions?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  inverted?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}