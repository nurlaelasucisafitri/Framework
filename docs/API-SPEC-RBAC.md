# API Spec: Auth, Roles, Permissions (BookStore)

Base URL: `http://localhost:3000` · Format: JSON · Autentikasi: `Authorization: Bearer <access_token>`

## Ringkasan akses
| Kode | Arti |
|---|---|
| 401 Unauthorized | belum login / token salah / token kedaluwarsa |
| 403 Forbidden | sudah login, tapi tidak punya izin (RBAC), atau bukan pemilik data (ABAC) |
| 400 Bad Request | body tidak lolos validasi |
| 404 Not Found | data tidak ditemukan |
| 409 Conflict | data ganda / masih dipakai |

Permission dicek dari database di setiap request. Format permission: `action` ∈ {manage, create, read, update, delete}, `subject` ∈ {all, Book, Author, BookAuthor, Category, Publisher, Customer, CustomerAddress, Order, Payment, Shipment, User, Role, Permission}, `conditions` (opsional, contoh `{"created_by":"$user.id"}`), `inverted` (true = larangan).

## 1. Auth
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | /auth/register | publik | daftar, otomatis role `user` |
| POST | /auth/login | publik | login, mengembalikan JWT |
| GET | /auth/me | login | profil + daftar permission |

**POST /auth/register**: body `{ "nama": "Budi", "email": "budi@mail.com", "password": "Password123", "phone": "08123456789" (opsional), "alamat": "..." (opsional) }`
- 201 `{ "message": "Registrasi berhasil", "user": { "id": "<uuid>", "nama": "Budi", "email": "budi@mail.com" } }`
- 400 validasi · 409 email sudah terdaftar

**POST /auth/login**: body `{ "email": "budi@mail.com", "password": "Password123" }`
- 200 `{ "access_token": "<jwt>", "token_type": "Bearer", "user": { "id", "nama", "email" } }`
- 401 `{ "message": "Email atau password salah" }` (pesan sama untuk email tak terdaftar maupun password salah)
- Payload JWT hanya `{ "sub": "<user id>", "iat", "exp" }`, masa berlaku `JWT_EXPIRES_IN` (default 15m).

**GET /auth/me** → 200 `{ "id", "nama", "email", "permissions": [ { "action": "read", "subject": "Book", "conditions": null, "inverted": false } ] }`

## 2. Roles (butuh permission subject `Role`)
| Method | Path | Permission | Keterangan |
|---|---|---|---|
| POST | /roles | create Role | buat role |
| GET | /roles | read Role | daftar role + permission-nya |
| GET | /roles/:id | read Role | detail role |
| PATCH | /roles/:id | update Role | ubah role |
| DELETE | /roles/:id | delete Role | hapus (soft delete) |
| **POST** | **/role/:id/assign-permission** | update Role | **tetapkan permission ke role** |
| PUT | /roles/:id/permissions | update Role | ganti semua permission role (transaksi) |
| DELETE | /roles/:id/permissions/:permissionId | update Role | lepas permission dari role |

(`/role/...` dan `/roles/...` sama-sama bisa dipakai.)

- **POST /roles**: body `{ "name": "staff" (maks 85), "description": "..." (opsional) }` → 201 role · 409 nama sudah ada
- **PATCH /roles/:id**: body `{ "name"?, "description"? }` → 200 role
- **DELETE /roles/:id** → 200 `{ "message": "...", "deletedId": "<uuid>" }` · 409 jika masih dipakai user
- **POST /role/:id/assign-permission**: body `{ "permission": "<uuid permission>" }` → 201 role beserta `rolePermissions` · 404 role/permission tidak ada · 409 role sudah punya permission itu
- **PUT /roles/:id/permissions**: body `{ "permissionIds": ["<uuid>", ...] }` → 200 role. Semua-atau-tidak-sama-sekali (transaksi); jika ada id tidak valid → 404 dan data lama tetap utuh.

## 3. Permissions (butuh permission subject `Permission`)
| Method | Path | Permission |
|---|---|---|
| POST | /permissions | create Permission |
| GET | /permissions | read Permission |
| GET | /permissions/:id | read Permission |
| PATCH | /permissions/:id | update Permission |
| DELETE | /permissions/:id | delete Permission |

- **POST /permissions**: body `{ "action": "update", "subject": "Book", "conditions": { "created_by": "$user.id" } (opsional), "inverted": false (opsional), "description": "..." (opsional) }`
  → 201 `{ "id", "action", "subject", "conditions", "inverted", "description" }`
  → 400 jika action/subject tidak didukung, atau conditions memakai placeholder selain `$user.id` · 409 permission yang sama sudah ada
- **PATCH /permissions/:id**: body sama seperti POST, semua opsional → 200
- **DELETE /permissions/:id** → 200 `{ "message", "deletedId" }` · 409 jika masih dipakai role

## 4. Users: menetapkan role (butuh permission `update User`)
| Method | Path | Permission |
|---|---|---|
| GET | /users | read User |
| GET | /users/:id | read User |
| **POST** | **/user/:id/assign-role** | update User |
| DELETE | /users/:id/roles/:roleId | update User |

(`/user/...` dan `/users/...` sama-sama bisa dipakai.)

- **POST /user/:id/assign-role**: body `{ "role": "<uuid role>" }` → 201 user beserta `userRoles` · 404 user/role tidak ada · 409 user sudah punya role itu
- **DELETE /users/:id/roles/:roleId** → 200 user · 404 jika user tidak punya role itu
- Password tidak pernah ikut di respons.

## 5. Katalog, pelanggan, dan transaksi
GET untuk katalog bersifat **publik** (tanpa token): `/books`, `/books/:id`, `/categories`, `/categories/:id`, `/publishers`, `/publishers/:id`, `/authors`, `/authors/:id`.
Endpoint lain di bawah ini butuh login + permission:

| Endpoint | create | update | delete | read |
|---|---|---|---|---|
| /books (POST, PUT, DELETE) | Book | Book (ABAC) | Book (ABAC) | publik |
| /authors, /categories, /publishers | masing-masing | masing-masing | masing-masing | publik |
| /book-authors | BookAuthor | - | BookAuthor | BookAuthor |
| /customers | Customer | Customer | Customer | Customer |
| /customer-addresses | CustomerAddress | CustomerAddress | CustomerAddress | CustomerAddress |
| /orders (PATCH :id/status = update) | Order | Order | Order | Order |
| /payments (PATCH :id/confirm = update) | Payment | Payment | Payment | Payment |
| /shipments (PATCH :id/ship, :id/deliver = update) | Shipment | Shipment | Shipment | Shipment |

Aturan data (ABAC): role `editor` hanya boleh mengubah buku dengan `created_by` = id-nya sendiri, selain itu 403. `created_by` diisi otomatis dari token saat `POST /books`.

## 6. Data awal (`npm run seed`, aman diulang)
| Role | Hak akses |
|---|---|
| admin | manage all |
| editor | baca katalog; buat/ubah author, category, publisher; buat buku; ubah buku **milik sendiri**; tanpa hapus |
| staff | baca katalog; kelola customer & alamat; baca/buat/ubah order, payment, shipment; tanpa hapus (kecuali alamat) |
| user | baca katalog; kelola customer & alamat; baca/buat order dan payment; baca shipment (role default register) |

Akun demo: `admin@mail.com/admin123456`, `editor@mail.com/editor123456`, `staff@mail.com/staff123456`, `user@mail.com/user123456` (email/password admin bisa diganti lewat `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`).