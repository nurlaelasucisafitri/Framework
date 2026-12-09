import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register-dto.js';
import { LoginDto } from './dto/login-dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { UsersService } from '../users/users.service.js';
import { PermissionsService } from '../permissions/permissions.service.js';
import type { AuthRequest } from '../common/types/auth-request.type.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly permissionsService: PermissionsService,
    private readonly usersService: UsersService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // profil user yang sedang login + permission-nya
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: AuthRequest) {
    const permissions = await this.permissionsService.findByUserId(req.user.id);
    const user = await this.usersService.findOne(req.user.id);
    return {
      id: req.user.id,
      nama: req.user.nama,
      email: req.user.email,
      roles: user.userRoles.map((ur) => ur.role.name),
      permissions: permissions.map((p) => ({
        action: p.action,
        subject: p.subject,
        conditions: p.conditions,
        inverted: p.inverted,
      })),
    };
  }

  // placeholder (belum diimplementasi di tugas ini)
  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword() {
    return { message: 'Fitur lupa password belum tersedia' };
  }

  @Post('password-recovery')
  @HttpCode(200)
  passwordRecovery() {
    return { message: 'Fitur pemulihan password belum tersedia' };
  }
}