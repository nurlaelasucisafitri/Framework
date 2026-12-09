import { IsUUID } from 'class-validator';

// body: { "permission": "<id permission>" }
export class AssignPermissionDto {
  @IsUUID()
  permission: string;
}