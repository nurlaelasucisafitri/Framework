import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { UserRole } from '../../roles/entities/user-role.entity.js';

@Entity({ name: 'users' })
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    nama: string;

    @Column({ type: 'varchar', length: 100, unique: true })
    email: string;

    // hanya menyimpan hash, tidak ikut terambil kecuali diminta
    @Column({ type: 'varchar', length: 255, select: false })
    password: string;

    @Column({ type: 'bigint', nullable: true })
    phone: number | null;

    @Column({ type: 'text', nullable: true })
    alamat: string | null;

    @Column({ name: 'is_active', type: 'boolean', default: true })
    isActive: boolean;

    @OneToMany('UserRole', 'user')
    userRoles: UserRole[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'deleted_at', default: null })
    deletedAt: Date;
}