import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { AssignRoleDto } from './dto/assign-role.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

// bisa diakses lewat /user/... (sesuai spek dosen) maupun /users/...
@Controller(['user', 'users'])
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions({ action: 'read', subject: 'User' })
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @RequirePermissions({ action: 'read', subject: 'User' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  // tetapkan role ke user: POST /user/:id/assign-role
  @Post(':id/assign-role')
  @RequirePermissions({ action: 'update', subject: 'User' })
  assignRole(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignRoleDto) {
    return this.usersService.assignRole(id, dto.role);
  }

  @Delete(':id/roles/:roleId')
  @RequirePermissions({ action: 'update', subject: 'User' })
  revokeRole(@Param('id', ParseUUIDPipe) id: string, @Param('roleId', ParseUUIDPipe) roleId: string) {
    return this.usersService.revokeRole(id, roleId);
  }
}