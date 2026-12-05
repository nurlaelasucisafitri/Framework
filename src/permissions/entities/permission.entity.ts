import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { RolePermission } from './role-permission.entity.js';

@Entity({ name: 'permissions' })
export class Permission {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    // aksi: create, read, update, delete, manage
    @Column({ type: 'varchar', length: 50 })
    action: string;

    // resource: Book, User, Role, Permission
    @Column({ type: 'varchar', length: 100 })
    subject: string;

    // syarat tambahan untuk ABAC, contoh: { "authorId": "$user.id" }
    @Column({ type: 'jsonb', nullable: true })
    conditions: Record<string, any> | null;

    // true = aturan penolakan
    @Column({ type: 'boolean', default: false })
    inverted: boolean;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @OneToMany('RolePermission', 'permission')
    rolePermissions: RolePermission[];
}