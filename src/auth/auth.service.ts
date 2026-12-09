import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { UsersService, ARGON2_OPTIONS } from '../users/users.service.js';
import { RolesService } from '../roles/roles.service.js';
import { RegisterDto } from './dto/register-dto.js';
import { LoginDto } from './dto/login-dto.js';
import type { User } from '../users/entities/user.entity.js';

export const DEFAULT_ROLE = 'customer';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private dummyHash?: Promise<string>;

  constructor(
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const user = await this.usersService.create(dto);

    // user baru otomatis berperan "customer" (kalau role-nya sudah di-seed).
    // Role TIDAK pernah diambil dari body request.
    const role = await this.rolesService.findByName(DEFAULT_ROLE);
    if (role) await this.usersService.assignRole(user.id, role.id);
    else this.logger.warn(`Role "${DEFAULT_ROLE}" belum ada. Jalankan: npm run seed`);

    return { message: 'Registrasi berhasil', user: this.toPublic(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.email);

    // user tidak ada tetap diverifikasi ke hash palsu -> waktu respons mirip,
    // dan pesan error sama persis (tidak membocorkan email terdaftar atau tidak)
    this.dummyHash ??= argon2.hash('dummy-password', ARGON2_OPTIONS);
    const hash = user?.password ?? (await this.dummyHash);
    const valid = await argon2.verify(hash, dto.password).catch(() => false);

    if (!user || !valid || !user.isActive) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const access_token = await this.jwtService.signAsync({ sub: user.id });
    return { access_token, token_type: 'Bearer', user: this.toPublic(user) };
  }

  private toPublic(user: User) {
    return { id: user.id, nama: user.nama, email: user.email };
  }
}