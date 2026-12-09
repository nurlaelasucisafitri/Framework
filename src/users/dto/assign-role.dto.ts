import { IsUUID } from 'class-validator';

// body: { "role": "<id role>" }
export class AssignRoleDto {
  @IsUUID()
  role: string;
}