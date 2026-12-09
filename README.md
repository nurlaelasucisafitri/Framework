## Auth, RBAC, dan ABAC (JWT + Role/Permission berbasis database + CASL)

Proyek BookStore API (NestJS 12, TypeORM, PostgreSQL) dilengkapi autentikasi JWT dan kontrol akses:

- **Autentikasi:** register dan login, password di-hash dengan Argon2id, JWT berisi `sub` saja dan berlaku 15 menit.
- **RBAC:** role dan permission disimpan di database (`roles`, `permissions`, `user_roles`, `role_permissions`) dan dibaca di setiap request, sehingga perubahan role langsung berlaku tanpa login ulang.
- **ABAC (CASL):** `editor` hanya boleh mengubah buku miliknya sendiri (`books.created_by = id user`).
- **Status error:** `401` = belum login atau token tidak valid, `403` = sudah login tetapi tidak punya izin.

### Menjalankan
```bash
cp .env.example .env        # isi DB_*, JWT_SECRET (min. 32 karakter)
docker compose up -d        # PostgreSQL
npm install
npm run seed                # role, permission, dan akun demo (aman diulang)
npm run start:dev           # http://localhost:3000
```
Membuat `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Akun demo (dibuat oleh `npm run seed`)
| Role | Email | Password |
|---|---|---|
| admin | admin@mail.com | admin123456 |
| editor | editor@mail.com | editor123456 |
| staff | staff@mail.com | staff123456 |
| user | user@mail.com | user123456 |

Akun baru dari `POST /auth/register` otomatis mendapat role `user`.

### Hak akses per role
| Role | Hak akses |
|---|---|
| **admin** | Semua modul, termasuk user, role, dan permission |
| **editor** | Baca katalog; buat/ubah author, category, publisher; buat buku; ubah buku **milik sendiri** (ABAC); tidak bisa menghapus |
| **staff** | Baca katalog; kelola customer dan alamat; baca/buat/ubah order, payment, shipment; tidak bisa menghapus |
| **user** | Baca katalog; kelola customer dan alamat; baca/buat order dan payment; baca shipment |
| **Guest** (tanpa login) | Hanya `GET` katalog: `/books`, `/categories`, `/publishers`, `/authors` |

### Endpoint utama
| Method | Path | Keterangan |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | publik |
| GET | `/auth/me` | profil, role, dan permission user yang login |
| POST/GET/PATCH/DELETE | `/roles`, `/roles/:id` | CRUD role |
| POST/GET/PATCH/DELETE | `/permissions`, `/permissions/:id` | CRUD permission |
| **POST** | **`/role/:id/assign-permission`** | body `{ "permission": "<id>" }`, menetapkan permission ke role |
| **POST** | **`/user/:id/assign-role`** | body `{ "role": "<id>" }`, menetapkan role ke user |
| DELETE | `/roles/:id/permissions/:permissionId`, `/users/:id/roles/:roleId` | mencabut permission atau role |

Spesifikasi lengkap: [`openapi.yaml`](./openapi.yaml) dan [`docs/API-SPEC-RBAC.md`](./docs/API-SPEC-RBAC.md).

### Pengujian
Import `bookstore-rbac-skenario.postman_collection.json` ke Postman, lalu **Run** semua folder (88 request, 89 assertion). Skenario yang diuji:
- **A. Guest:** katalog publik 200; order, customer, users, dan tambah buku tanpa token 401.
- **B. Admin:** akses users, roles, permissions; membuat dan menghapus data katalog.
- **C. Editor:** ubah buku sendiri 200, ubah buku milik admin 403 (ABAC), hapus apa pun 403.
- **D. Staff:** kelola customer, order, payment, shipment 200; tulis katalog dan hapus data 403.
- **E. User:** register, login, `GET /auth/me` menampilkan role `user`; aksi di luar wewenang 403.
- **F. Checklist:** CRUD role dan permission, `assign-permission`, dan `assign-role`.

### Struktur kode terkait
```
src/
├── auth/         login, register, JWT strategy, JwtAuthGuard
├── users/ roles/ permissions/   entity, service, controller
├── casl/         pembuat ability CASL dari permission di database
├── common/       @RequirePermissions, @Public, PermissionsGuard, daftar action/subject
└── seed/         data awal role, permission, akun demo (npm run seed)
```
