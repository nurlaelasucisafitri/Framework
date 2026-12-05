import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Role } from './role.entity.js';

@Entity({ name: 'user_roles' })
export class UserRole {
    @PrimaryColumn({ type: 'uuid', name: 'user_id' })
    userId: string;

    @PrimaryColumn({ type: 'uuid', name: 'role_id' })
    roleId: string;

    // user dihapus -> relasinya ikut terhapus
    @ManyToOne('User', 'userRoles', { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: Relation<User>;

    // role yang masih dipakai user tidak boleh dihapus
    @ManyToOne('Role', 'userRoles', { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'role_id' })
    role: Relation<Role>;
}