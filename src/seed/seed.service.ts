import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager, In, Not } from 'typeorm';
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

const p = (action: string, subject: string, description: string, conditions?: Record<string, unknown>): PermissionSeed => ({
  action,
  subject,
  description,
  ...(conditions ? { conditions } : {}),
});

const OWN_BOOK = { created_by: '$user.id' };
const catalogRead = [
  p('read', 'Book', 'Melihat buku'),
  p('read', 'Author', 'Melihat pengarang'),
  p('read', 'Category', 'Melihat kategori'),
  p('read', 'Publisher', 'Melihat penerbit'),
  p('read', 'BookAuthor', 'Melihat relasi buku-pengarang'),
];
const customerCrud = [
  p('read', 'Customer', 'Melihat pelanggan'),
  p('create', 'Customer', 'Menambah pelanggan'),
  p('update', 'Customer', 'Mengubah pelanggan'),
  p('read', 'CustomerAddress', 'Melihat alamat'),
  p('create', 'CustomerAddress', 'Menambah alamat'),
  p('update', 'CustomerAddress', 'Mengubah alamat'),
  p('delete', 'CustomerAddress', 'Menghapus alamat'),
];

// Matriks role (sama dengan docs/ROLES_AND_PERMISSIONS dosen):
// admin = semua, editor = katalog (buku hanya milik sendiri, tanpa hapus),
// staff = operasional, user = pelanggan (role default saat register)
const ROLE_SEEDS: { name: string; description: string; permissions: PermissionSeed[] }[] = [
  {
    name: 'admin',
    description: 'Administrator, boleh semua',
    permissions: [p('manage', 'all', 'Akses penuh ke semua data')],
  },
  {
    name: 'editor',
    description: 'Pengelola katalog; edit buku hanya milik sendiri',
    permissions: [
      ...catalogRead,
      p('create', 'Book', 'Menambah buku'),
      p('update', 'Book', 'Mengubah buku milik sendiri', OWN_BOOK),
      p('create', 'Author', 'Menambah pengarang'),
      p('update', 'Author', 'Mengubah pengarang'),
      p('create', 'Category', 'Menambah kategori'),
      p('update', 'Category', 'Mengubah kategori'),
      p('create', 'Publisher', 'Menambah penerbit'),
      p('update', 'Publisher', 'Mengubah penerbit'),
      p('create', 'BookAuthor', 'Menghubungkan buku dengan pengarang'),
    ],
  },
  {
    name: 'staff',
    description: 'Staf operasional: pelanggan, order, payment, shipment',
    permissions: [
      ...catalogRead,
      ...customerCrud,
      p('read', 'Order', 'Melihat pesanan'),
      p('create', 'Order', 'Membuat pesanan'),
      p('update', 'Order', 'Mengubah pesanan'),
      p('read', 'Payment', 'Melihat pembayaran'),
      p('create', 'Payment', 'Mencatat pembayaran'),
      p('update', 'Payment', 'Mengubah pembayaran'),
      p('read', 'Shipment', 'Melihat pengiriman'),
      p('create', 'Shipment', 'Mencatat pengiriman'),
      p('update', 'Shipment', 'Mengubah pengiriman'),
    ],
  },
  {
    name: 'user',
    description: 'Pelanggan terdaftar (role default)',
    permissions: [
      ...catalogRead,
      ...customerCrud,
      p('read', 'Order', 'Melihat pesanan'),
      p('create', 'Order', 'Membuat pesanan'),
      p('read', 'Payment', 'Melihat pembayaran'),
      p('create', 'Payment', 'Mencatat pembayaran'),
      p('read', 'Shipment', 'Melihat status pengiriman'),
    ],
  },
];

// akun demo untuk menguji tiap role (email admin bisa diganti lewat .env)
const DEMO_ACCOUNTS = (adminEmail?: string, adminPassword?: string) => [
  { nama: 'Administrator', email: adminEmail ?? 'admin@mail.com', password: adminPassword ?? 'admin123456', role: 'admin' },
  { nama: 'Editor Katalog', email: 'editor@mail.com', password: 'editor123456', role: 'editor' },
  { nama: 'Staff Operasional', email: 'staff@mail.com', password: 'staff123456', role: 'staff' },
  { nama: 'User Demo', email: 'user@mail.com', password: 'user123456', role: 'user' },
];

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  // Aman dijalankan berulang kali (idempotent): data yang sudah ada tidak diduplikasi,
  // dan permission role bawaan disamakan dengan matriks di atas.
  async run() {
    await this.dataSource.transaction(async (manager) => {
      await this.renameLegacyRole(manager);
      for (const seed of ROLE_SEEDS) await this.seedRole(manager, seed);
    });
    await this.seedDemoAccounts();
    this.logger.log('Seed selesai');
  }

  // role lama "customer" (versi sebelumnya) diganti nama jadi "user" supaya user lama tetap punya role
  private async renameLegacyRole(manager: EntityManager) {
    const legacy = await manager.findOneBy(Role, { name: 'customer' });
    const current = await manager.findOneBy(Role, { name: 'user' });
    if (legacy && !current) {
      await manager.update(Role, legacy.id, { name: 'user' });
      this.logger.log('Role "customer" diganti nama menjadi "user"');
    }
  }

  private async seedRole(
    manager: EntityManager,
    seed: { name: string; description: string; permissions: PermissionSeed[] },
  ) {
    let role = await manager.findOneBy(Role, { name: seed.name });
    if (!role) {
      role = await manager.save(manager.create(Role, { name: seed.name, description: seed.description }));
      this.logger.log(`Role dibuat: ${seed.name}`);
    }

    const keepIds: string[] = [];
    for (const ps of seed.permissions) {
      const candidates = await manager.findBy(Permission, { action: ps.action, subject: ps.subject, inverted: false });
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
      keepIds.push(permission.id);
      if (!(await manager.existsBy(RolePermission, { roleId: role.id, permissionId: permission.id }))) {
        await manager.insert(RolePermission, { roleId: role.id, permissionId: permission.id });
      }
    }

    // buang permission lama yang tidak ada di matriks (mis. editor dulu boleh hapus buku)
    await manager.delete(RolePermission, { roleId: role.id, permissionId: Not(In(keepIds)) });
  }

  private async seedDemoAccounts() {
    const accounts = DEMO_ACCOUNTS(
      this.config.get<string>('SEED_ADMIN_EMAIL'),
      this.config.get<string>('SEED_ADMIN_PASSWORD'),
    );
    for (const acc of accounts) {
      let user = await this.usersService.findByEmail(acc.email);
      if (!user) {
        user = await this.usersService.create({ nama: acc.nama, email: acc.email, password: acc.password });
        this.logger.log(`User dibuat: ${acc.email} (${acc.role})`);
      }
      const role = await this.dataSource.getRepository(Role).findOneByOrFail({ name: acc.role });
      const repo = this.dataSource.getRepository(UserRole);
      if (!(await repo.existsBy({ userId: user.id, roleId: role.id }))) {
        await repo.insert({ userId: user.id, roleId: role.id });
      }
    }
  }
}