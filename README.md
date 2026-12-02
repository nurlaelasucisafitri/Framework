# BookStore API: Transaksi Order (Semua Berhasil atau Semua Batal)

Dokumen ini menjelaskan penerapan **database transaction** pada pembuatan order di proyek BookStore (NestJS + TypeORM + PostgreSQL), beserta bukti pengujiannya.

> Prinsip yang diterapkan: **jika semua langkah berhasil, data disimpan. Jika ada satu langkah yang gagal, tidak ada data yang tersimpan.**

---

## 1. Penjelasan singkat

Saat pelanggan membuat pesanan, sistem melakukan beberapa hal sekaligus:

1. membuat data **order**,
2. membuat **order detail** untuk setiap buku yang dipesan,
3. **mengurangi stok** setiap buku.

Ketiganya harus dianggap **satu paket**. Jika salah satu gagal (misalnya buku tidak ditemukan atau stok tidak cukup), paket tersebut dibatalkan seluruhnya (*rollback*). Dengan begitu tidak pernah ada data yang tersimpan setengah-setengah, misalnya stok sudah berkurang padahal order tidak jadi dibuat.

## 2. Lokasi kode

| Bagian | Lokasi |
|---|---|
| Logika pembuatan order dan transaction | `src/orders/orders.service.ts`, method `create()` |
| Endpoint | `POST /orders` |
| Validasi input | `src/orders/dto/create-order.dto.ts` |

## 3. Alur pembuatan order

| No | Langkah | Jika gagal |
|---|---|---|
| 1 | Buat order baru | |
| 2 | Simpan order | |
| 3 | Membuat order detail untuk setiap item | |
| 4 | Periksa buku: jika tidak ditemukan, lempar error | 404, seluruh proses dibatalkan |
| 5 | Periksa stok buku cukup atau tidak | 400, seluruh proses dibatalkan |
| 6 | Jika stok cukup, kurangi stok buku | |
| 7 | Buat order detail | |
| 8 | Simpan order detail | |

Setelah semua item diproses, total harga order diperbarui. Jika semua langkah lolos, transaksi di-**commit** (disimpan permanen). Jika ada error di langkah mana pun, transaksi di-**rollback** (semua perubahan dibatalkan).

Kerangka alurnya:

```
mulai transaksi
  coba:
    1-2. buat dan simpan order
    3.   untuk setiap item:
           4. buku tidak ada       -> error 404
           5. stok tidak cukup     -> error 400
           6. kurangi stok buku
           7. buat order detail
    8.   simpan semua order detail
    perbarui total harga order
    COMMIT   (semua berhasil -> tersimpan)
  jika ada error:
    ROLLBACK (semua dibatalkan -> tidak ada yang tersimpan)
```

## 4. Skenario pengujian dan hasil

Pengujian dilakukan dengan dua jenis skenario sesuai arahan dosen: **satu skenario benar semua** dan **skenario di mana ada yang disalahkan**.

| Skenario | Data yang dikirim | Hasil yang diharapkan | Hasil |
|---|---|---|---|
| **Tes 1: benar semua** | Dua buku valid, masing-masing jumlah 1 | Status 201. Order tersimpan, stok kedua buku berkurang 1, total sama dengan harga A + harga B | Sesuai |
| **Tes 2: stok tidak cukup** | Buku A jumlah 1 (valid), buku B jumlah 9999 (melebihi stok) | Status 400 "Stok buku ... tidak cukup". Order tidak tersimpan, stok A dan B tidak berubah | Sesuai |
| **Tes 3: buku tidak ditemukan** | Buku A jumlah 1 (valid), buku kedua dengan id yang tidak ada | Status 404 "Buku ... tidak ditemukan". Order tidak tersimpan, stok A tidak berubah | Sesuai |

Pada Tes 2 dan Tes 3, item pertama sebenarnya valid dan sempat diproses. Namun karena item berikutnya gagal, seluruh perubahan dibatalkan. Inilah bukti bahwa transaksi berjalan: stok buku A **tidak berkurang** dan jumlah order **tidak bertambah**.

### Bukti Tes 1 (benar semua)

<img width="770" height="385" alt="image" src="https://github.com/user-attachments/assets/f6668294-3aa8-48da-8ea0-12eb82f75189" />


### Bukti Tes 2 (stok tidak cukup)

<img width="767" height="304" alt="image" src="https://github.com/user-attachments/assets/2f990475-b914-4542-af92-b534a82ce668" />


### Bukti Tes 3 (buku tidak ditemukan)

<img width="769" height="311" alt="image" src="https://github.com/user-attachments/assets/04252f11-92f1-4f8c-a1c7-9dc36da7029c" />


## 7. Kesimpulan

Pembuatan order di BookStore dijalankan dalam satu database transaction. Jika semua langkah berhasil, order, order detail, dan pengurangan stok tersimpan bersama. Jika ada langkah yang gagal, seluruh perubahan dibatalkan sehingga data tetap konsisten.
