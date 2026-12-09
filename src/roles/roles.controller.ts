import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { AssignPermissionDto } from './dto/assign-permission.dto.js';
import { SetPermissionsDto } from './dto/set-permissions.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

// bisa diakses lewat /role/... (sesuai spek dosen) maupun /roles/...
@Controller(['role', 'roles'])
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions({ action: 'read', subject: 'Role' })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  @RequirePermissions({ action: 'read', subject: 'Role' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolesService.findOne(id);
  }

  @Post()
  @RequirePermissions({ action: 'create', subject: 'Role' })
  create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions({ action: 'update', subject: 'Role' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoleDto) {
    return this.rolesService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions({ action: 'delete', subject: 'Role' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolesService.remove(id);
  }

  // tambah satu permission ke role: POST /role/:id/assign-permission
  @Post(':id/assign-permission')
  @RequirePermissions({ action: 'update', subject: 'Role' })
  assignPermission(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignPermissionDto) {
    return this.rolesService.assignPermission(id, dto.permission);
  }

  // ganti seluruh permission role (transaksi)
  @Put(':id/permissions')
  @RequirePermissions({ action: 'update', subject: 'Role' })
  setPermissions(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SetPermissionsDto) {
    return this.rolesService.setPermissions(id, dto.permissionIds);
  }

  @Delete(':id/permissions/:permissionId')
  @RequirePermissions({ action: 'update', subject: 'Role' })
  revokePermission(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('permissionId', ParseUUIDPipe) permissionId: string,
  ) {
    return this.rolesService.revokePermission(id, permissionId);
  }
}