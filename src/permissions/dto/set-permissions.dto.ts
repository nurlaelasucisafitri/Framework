import { ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class SetPermissionsDto {
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  permissionIds: string[];
}