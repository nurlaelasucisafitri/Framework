import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from './entities/permission.entity.js';
import { RolePermission } from './entities/role-permission.entity.js';
import { CreatePermissionDto } from './dto/create-permission.dto.js';
import { UpdatePermissionDto } from './dto/update-permission.dto.js';
import { USER_ID_PLACEHOLDER } from '../common/constants/rbac.constants.js';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
  ) {}

  // conditions hanya boleh: { field: nilai biasa } atau { field: "$user.id" }
  private validateConditions(conditions?: Record<string, unknown> | null) {
    if (!conditions) return;
    for (const [field, value] of Object.entries(conditions)) {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field)) {
        throw new BadRequestException(`Nama field condition "${field}" tidak valid`);
      }
      if (!['string', 'number', 'boolean'].includes(typeof value)) {
        throw new BadRequestException(`Nilai condition "${field}" harus string, number, atau boolean`);
      }
      if (typeof value === 'string' && value.startsWith('$') && value !== USER_ID_PLACEHOLDER) {
        throw new BadRequestException(`Placeholder "${value}" tidak didukung. Hanya "${USER_ID_PLACEHOLDER}"`);
      }
    }
  }

  private async assertNotDuplicate(
    dto: { action: string; subject: string; conditions?: Record<string, unknown> | null; inverted?: boolean },
    ignoreId?: string,
  ) {
    const same = await this.permissionRepository.find({
      where: { action: dto.action, subject: dto.subject, inverted: dto.inverted ?? false },
    });
    const key = JSON.stringify(dto.conditions ?? null);
    const dup = same.find((p) => p.id !== ignoreId && JSON.stringify(p.conditions ?? null) === key);
    if (dup) throw new ConflictException('Permission yang sama sudah ada');
  }

  async create(dto: CreatePermissionDto): Promise<Permission> {
    this.validateConditions(dto.conditions);
    await this.assertNotDuplicate(dto);
    const permission = this.permissionRepository.create({
      ...dto,
      conditions: dto.conditions ?? null,
      inverted: dto.inverted ?? false,
    });
    return await this.permissionRepository.save(permission);
  }

  async findAll(): Promise<Permission[]> {
    return await this.permissionRepository.find({ order: { subject: 'ASC', action: 'ASC' } });
  }

  async findOne(id: string): Promise<Permission> {
    const permission = await this.permissionRepository.findOneBy({ id });
    if (!permission) throw new NotFoundException(`Permission ${id} tidak ditemukan`);
    return permission;
  }

  async update(id: string, dto: UpdatePermissionDto): Promise<Permission> {
    const current = await this.findOne(id);
    const merged = {
      action: dto.action ?? current.action,
      subject: dto.subject ?? current.subject,
      conditions: dto.conditions !== undefined ? dto.conditions : current.conditions,
      inverted: dto.inverted ?? current.inverted,
    };
    this.validateConditions(merged.conditions);
    await this.assertNotDuplicate(merged, id);
    Object.assign(current, dto);
    return await this.permissionRepository.save(current);
  }

  async remove(id: string): Promise<{ message: string; deletedId: string }> {
    await this.findOne(id);
    const used = await this.rolePermissionRepository.countBy({ permissionId: id });
    if (used > 0) {
      throw new ConflictException(`Permission masih dipakai oleh ${used} role, lepaskan dulu dari role`);
    }
    await this.permissionRepository.delete(id);
    return { message: `Permission ${id} berhasil dihapus`, deletedId: id };
  }

  // semua permission milik user lewat role-nya (role yang sudah dihapus tidak dihitung)
  async findByUserId(userId: string): Promise<Permission[]> {
    return await this.permissionRepository
      .createQueryBuilder('p')
      .innerJoin('p.rolePermissions', 'rp')
      .innerJoin('rp.role', 'r')
      .innerJoin('r.userRoles', 'ur')
      .where('ur.userId = :userId', { userId })
      .andWhere('r.deletedAt IS NULL')
      .getMany();
  }
}