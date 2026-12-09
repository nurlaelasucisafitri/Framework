import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { User } from './entities/user.entity.js';
import { Role } from '../roles/entities/role.entity.js';
import { UserRole } from '../roles/entities/user-role.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';

// Argon2id sesuai rekomendasi OWASP
export const ARGON2_OPTIONS: argon2.HashOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const email = dto.email.trim().toLowerCase();
    if (await this.findByEmail(email)) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const user = this.userRepository.create({
      nama: dto.nama,
      email,
      phone: dto.phone ? Number(dto.phone) : null,
      alamat: dto.alamat ?? null,
      password: await argon2.hash(dto.password, ARGON2_OPTIONS),
    });
    const saved = await this.userRepository.save(user);
    return await this.findOne(saved.id); // dibaca ulang -> tanpa password
  }

  async findAll(): Promise<User[]> {
    return await this.userRepository.find({
      relations: { userRoles: { role: true } },
      order: { createdAt: 'DESC' },
    });
  }

  // dipakai JwtStrategy (tanpa relasi, ringan)
  async findById(id: string): Promise<User | null> {
    return await this.userRepository.findOneBy({ id });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: { userRoles: { role: true } },
    });
    if (!user) throw new NotFoundException(`User ${id} tidak ditemukan`);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOneBy({ email: email.trim().toLowerCase() });
  }

  // khusus login: password ikut diambil
  async findByEmailWithPassword(email: string): Promise<User | null> {
    return await this.userRepository
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  async assignRole(userId: string, roleId: string): Promise<User> {
    await this.findOne(userId);
    const role = await this.roleRepository.findOneBy({ id: roleId });
    if (!role) throw new NotFoundException(`Role ${roleId} tidak ditemukan`);

    if (await this.userRoleRepository.existsBy({ userId, roleId })) {
      throw new ConflictException('User sudah memiliki role ini');
    }
    await this.userRoleRepository.insert({ userId, roleId });
    return await this.findOne(userId);
  }

  async revokeRole(userId: string, roleId: string): Promise<User> {
    await this.findOne(userId);
    const result = await this.userRoleRepository.delete({ userId, roleId });
    if (!result.affected) throw new NotFoundException('User tidak memiliki role ini');
    return await this.findOne(userId);
  }
}