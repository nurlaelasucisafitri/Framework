import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { Role } from '../roles/entities/role.entity.js';
import { UserRole } from '../roles/entities/user-role.entity.js';
import { Permission } from '../permissions/entities/permission.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { UsersService } from '../users/users.service.js';

interface PermissionSeed {
  action: string;
  subject: string;
  conditions?: Record<string, unknown>;
  description: string;
}

const ROLE_SEEDS: { name: string; description: string; permissions: PermissionSeed[] }[] = [
  {
    name: 'admin',
    description: 'Administrator, boleh semua',
    permissions: [{ action: 'manage', subject: 'all', description: 'Akses penuh ke semua data' }],
  },
  {
    name: 'editor',
    description: 'Mengelola buku miliknya sendiri',
    permissions: [
      { action: 'read', subject: 'Book', description: 'Melihat buku' },
      { action: 'create', subject: 'Book', description: 'Menambah buku' },
      {
        action: 'update',
        subject: 'Book',
        conditions: { created_by: '$user.id' },
        description: 'Mengubah buku milik sendiri',
      },
      {
        action: 'delete',
        subject: 'Book',
        conditions: { created_by: '$user.id' },
        description: 'Menghapus buku milik sendiri',
      },
    ],
  },
  {
    name: 'customer',
    description: 'Pelanggan, hanya melihat buku',
    permissions: [{ action: 'read', subject: 'Book', description: 'Melihat buku' }],
  },
];

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  // Aman dijalankan berulang kali (idempotent): data yang sudah ada tidak diduplikasi.
  async run() {
    await this.dataSource.transaction(async (manager) => {
      for (const seed of ROLE_SEEDS) {
        let role = await manager.findOneBy(Role, { name: seed.name });
        if (!role) {
          role = await manager.save(manager.create(Role, { name: seed.name, description: seed.description }));
          this.logger.log(`Role dibuat: ${seed.name}`);
        }

        for (const ps of seed.permissions) {
          const candidates = await manager.findBy(Permission, {
            action: ps.action,
            subject: ps.subject,
            inverted: false,
          });
          const key = JSON.stringify(ps.conditions ?? null);
          let permission = candidates.find((c) => JSON.stringify(c.conditions ?? null) === key);
          if (!permission) {
            permission = await manager.save(
              manager.create(Permission, {
                action: ps.action,
                subject: ps.subject,
                conditions: ps.conditions ?? null,
                inverted: false,
                description: ps.description,
              }),
            );
          }

          const linked = await manager.existsBy(RolePermission, {
            roleId: role.id,
            permissionId: permission.id,
          });
          if (!linked) {
            await manager.insert(RolePermission, { roleId: role.id, permissionId: permission.id });
          }
        }
      }
    });

    await this.seedAdminUser();
    this.logger.log('Seed selesai');
  }

  // admin pertama dibuat dari .env (SEED_ADMIN_EMAIL & SEED_ADMIN_PASSWORD), tidak ditulis di kode
  private async seedAdminUser() {
    const email = this.config.get<string>('SEED_ADMIN_EMAIL');
    const password = this.config.get<string>('SEED_ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn('SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD belum diisi, user admin tidak dibuat');
      return;
    }

    let user = await this.usersService.findByEmail(email);
    if (!user) {
      user = await this.usersService.create({ nama: 'Administrator', email, password });
      this.logger.log(`User admin dibuat: ${email}`);
    }

    const admin = await this.dataSource.getRepository(Role).findOneByOrFail({ name: 'admin' });
    const has = await this.dataSource.getRepository(UserRole).existsBy({ userId: user.id, roleId: admin.id });
    if (!has) await this.dataSource.getRepository(UserRole).insert({ userId: user.id, roleId: admin.id });
  }
}