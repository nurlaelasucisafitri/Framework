import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Role } from './entities/role.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { Permission } from '../permissions/entities/permission.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateRoleDto): Promise<Role> {
    const exists = await this.roleRepository.findOneBy({ name: dto.name });
    if (exists) throw new ConflictException(`Role "${dto.name}" sudah ada`);
    return await this.roleRepository.save(this.roleRepository.create(dto));
  }

  async findAll(): Promise<Role[]> {
    return await this.roleRepository.find({
      relations: { rolePermissions: { permission: true } },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: { rolePermissions: { permission: true } },
    });
    if (!role) throw new NotFoundException(`Role ${id} tidak ditemukan`);
    return role;
  }

  async findByName(name: string): Promise<Role | null> {
    return await this.roleRepository.findOneBy({ name });
  }

  async update(id: string, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOne(id);
    if (dto.name && dto.name !== role.name) {
      const dup = await this.roleRepository.findOneBy({ name: dto.name });
      if (dup) throw new ConflictException(`Role "${dto.name}" sudah ada`);
    }
    await this.roleRepository.update(id, dto);
    return await this.findOne(id);
  }

  // soft delete; role yang masih dipakai user tidak boleh dihapus
  async remove(id: string): Promise<{ message: string; deletedId: string }> {
    await this.findOne(id);
    const used = await this.userRoleRepository.countBy({ roleId: id });
    if (used > 0) throw new ConflictException(`Role masih dipakai oleh ${used} user`);
    await this.roleRepository.softDelete(id);
    return { message: `Role ${id} berhasil dihapus`, deletedId: id };
  }

  async assignPermission(roleId: string, permissionId: string): Promise<Role> {
    await this.findOne(roleId);
    const permission = await this.permissionRepository.findOneBy({ id: permissionId });
    if (!permission) throw new NotFoundException(`Permission ${permissionId} tidak ditemukan`);

    const exists = await this.rolePermissionRepository.existsBy({ roleId, permissionId });
    if (exists) throw new ConflictException('Role sudah memiliki permission ini');

    await this.rolePermissionRepository.insert({ roleId, permissionId });
    return await this.findOne(roleId);
  }

  async revokePermission(roleId: string, permissionId: string): Promise<Role> {
    await this.findOne(roleId);
    const result = await this.rolePermissionRepository.delete({ roleId, permissionId });
    if (!result.affected) throw new NotFoundException('Role tidak memiliki permission ini');
    return await this.findOne(roleId);
  }

  // ganti SEMUA permission role sekaligus. Hapus lama + tambah baru harus satu paket
  // (transaksi): kalau gagal di tengah, permission lama tetap utuh.
  async setPermissions(roleId: string, permissionIds: string[]): Promise<Role> {
    await this.findOne(roleId);

    if (permissionIds.length > 0) {
      const found = await this.permissionRepository.findBy({ id: In(permissionIds) });
      if (found.length !== permissionIds.length) {
        const foundIds = new Set(found.map((p) => p.id));
        const missing = permissionIds.filter((id) => !foundIds.has(id));
        throw new NotFoundException(`Permission tidak ditemukan: ${missing.join(', ')}`);
      }
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(RolePermission, { roleId });
      if (permissionIds.length > 0) {
        await manager.insert(
          RolePermission,
          permissionIds.map((permissionId) => ({ roleId, permissionId })),
        );
      }
    });

    return await this.findOne(roleId);
  }
}