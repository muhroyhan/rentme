# 2. SYSTEM DESIGN (Architecture & Data)

*Bagian dari [Software Development Plan — rentme](README.md).*

## 2.1 Arsitektur

### 2.1.1 Prinsip desain

| Prinsip | Diturunkan dari |
|---|---|
| **Orderline adalah unit transaksi, bukan order** | Setiap orderline punya vendor, periode, pengiriman, status, dan pembatalan sendiri |
| **Status adalah mesin, bukan kolom** | 16 status, transisi dibatasi aktor (§1.4.3), riwayat wajib |
| **Satu jalur untuk semua booking type** | — `booking_type` hanya mengubah tenggat, bukan jalur |
| **Waktu adalah data kelas satu** | Rentang sewa, jam buka, hari libur, ambang 1/2/24/48 jam |
| **Semua mutasi uang adalah ledger** | Deposit, fee, refund ke saldo, withdrawal, saldo sebagai alat bayar |
| **Input eksternal tidak dipercaya dan tidak berurutan** | Webhook Xendit & kurir dapat datang berulang, terlambat, tidak berurutan |
| **Cronjob mengubah state bisnis** | 4 job MVP mengubah status order; wajib idempoten |
| **Domain tidak tahu apa-apa soal HTTP, ORM, dan vendor** | C5 — memungkinkan aturan yang sama dipakai dari controller, job, dan webhook |

### 2.1.2 Stack & alasan pemilihan library (C5)

| Kebutuhan | Pilihan | Alasan |
|---|---|---|
| **Framework backend** | **NestJS + Fastify adapter** | Ditetapkan C5. Modul, DI, dan guard bawaan memetakan langsung ke kebutuhan otorisasi per-resource (§1.4.2). Fastify memberi throughput lebih tinggi dari Express dengan API adapter resmi |
| **ORM** | **Prisma** | Rekomendasi. Migrasi deklaratif dengan file SQL yang dapat diaudit, tipe hasil query yang aman, dan tooling introspeksi yang matang. **Catatan penting:** Prisma belum mendukung tipe `tstzrange` dan exclusion constraint secara native — keduanya dipasang lewat **migrasi SQL manual**, dan query ketersediaan memakai `$queryRaw` yang diketik. Ini pengecualian yang disengaja dan terlokalisasi pada satu repository |
| *(alternatif ORM)* | TypeORM | Lebih dekat ke gaya NestJS dan mendukung tipe kustom lebih luwes, tetapi migrasinya lebih rapuh dan pengembangannya lebih lambat. **Sugesti: Prisma**, kecuali Anda ingin menghindari `$queryRaw` sama sekali |
| **Queue & scheduler** | **BullMQ** (+ Redis) | Ditetapkan C5. Satu pustaka menutup **dua** kebutuhan: job terjadwal (`repeatable jobs`, menggantikan 14 Lambda legacy) dan job asinkron pasca-commit (notifikasi, panggilan pihak ketiga). Punya integrasi resmi `@nestjs/bullmq`, retry dengan backoff, dan dashboard siap pakai |
| *(catatan RabbitMQ)* | — | RabbitMQ unggul untuk *message broker* antar layanan, tetapi rentme adalah satu backend. Menambah broker berarti menambah komponen yang harus di-host — bertentangan dengan C6. **BullMQ lebih tepat di sini** |
| **Validasi** | `class-validator` + `class-transformer` | Standar ekosistem NestJS; `ValidationPipe` global |
| **Auth** | `@nestjs/jwt` + Passport | Standar; refresh token disimpan hashed |
| **Testing backend** | **Jest** + Supertest + Testcontainers | Ditetapkan C7. Testcontainers menjalankan PostgreSQL nyata untuk uji konkurensi (§4.2.3) — wajib, karena yang diuji adalah perilaku penguncian database |
| **Dokumentasi API** | `@nestjs/swagger` | OpenAPI dari dekorator; menjadi kontrak untuk frontend dan bahan panduan interaktif (§7.2) |
| **Frontend** | **Next.js App Router** | Ditetapkan C3. SSR native untuk SEO |
| **Styling** | Tailwind CSS + shadcn/ui | Token desain §6.2 dipetakan ke konfigurasi Tailwind; shadcn memberi komponen aksesibel tanpa mengunci gaya |
| **Data fetching FE** | TanStack Query | Cache, retry, invalidasi — untuk bagian interaktif di client |
| **Testing frontend** | **Playwright** | Ditetapkan C7 |
| **Object storage** | Cloudflare R2 / Supabase Storage | Free tier; §5.2 |

> **Aturan anti-custom-build (C5):** tidak ada komponen buatan sendiri untuk kebutuhan yang sudah punya solusi matang — scheduler, retry, validasi, autentikasi, migrasi. Satu-satunya pengecualian yang direncanakan adalah **query ketersediaan berbasis rentang**, karena tidak ada ORM TypeScript yang mendukung `tstzrange` + GiST secara native, sementara kemampuan itu justru inti dari sistem ini (§2.5.1).

### 2.1.3 Diagram arsitektur

```
┌────────────────────────┐ ┌────────────────────────┐
│ Web Marketplace │ │ Web CMS (Admin) │
│ Next.js · SSR · SEO │ │ Next.js │
└───────────┬────────────┘ └───────────┬────────────┘
 │ │
 └──────────┬─────────────────┘
 │ HTTPS · REST · JWT
 │ (kontrak OpenAPI)
 ┌──────────────▼───────────────────────────────┐
 │ API Server — NestJS + Fastify │
 │ │
 │ ┌────────────────────────────────────────┐ │
 │ │ Controllers · Guards · Pipes │ │ ← auth, bentuk input
 │ ├────────────────────────────────────────┤ │
 │ │ Application Services (orkestrasi) │ │ ← transaksi, koordinasi
 │ ├────────────────────────────────────────┤ │
 │ │ DOMAIN — tanpa I/O, tanpa framework │ │ ← SATU-SATUNYA tempat
 │ │ · OrderStateMachine │ │ aturan bisnis
 │ │ · AvailabilityPolicy │ │
 │ │ · PricingCalculator │ │
 │ │ · CancellationPolicy │ │
 │ │ · Ledger │ │
 │ │ · BusinessHours │ │
 │ ├────────────────────────────────────────┤ │
 │ │ Ports (interface) → Adapters │ │ ← anti-corruption layer
 │ └────────────────────────────────────────┘ │
 └───┬───────────────┬──────────────┬───────────┘
 │ │ │
 ┌───────▼──────┐ ┌──────▼───────┐ ┌───▼──────────────┐
 │ PostgreSQL │ │ Redis+BullMQ │ │ Object Storage │
 │ transaksi │ │ scheduler + │ │ foto, dokumen │
 │ ledger │ │ job async │ │ │
 │ availability │ └──────────────┘ └──────────────────┘
 └──────────────┘
 │
 ┌───────▼──────────────────────────────────────────┐
 │ Adapters pihak ketiga (semua SANDBOX/MOCK) │
 │ Xendit · Kurir · Email · WA(mock) · │
 │ Asuransi(mock) · Dukcapil(mock) · OTP(stub) │
 └──────────────────────────────────────────────────┘
```

**Aturan yang mengikat:**

1. **Controller tidak memuat aturan bisnis.** Ia melakukan autentikasi, validasi bentuk, memanggil Application Service, memetakan hasil. Aturan yang sama harus berlaku identik ketika dipanggil dari controller, dari job terjadwal, dan dari webhook. Bila `autoCancelOrders` memakai jalur pembatalan berbeda dari tombol Cancel renter, cancel counter vendor — yang secara eksplisit mencakup **kedua** sumber (REQ-FEE-04) — akan menyimpang.
2. **Domain tidak mengimpor apa pun dari NestJS, Prisma, atau SDK vendor.** Ini yang membuat aturan bisnis dapat diuji tanpa database dan tanpa HTTP, dan yang membuat cakupan test 90%+ di `domain/` realistis dan bukan angka kosmetik.
3. **Seluruh status pihak ketiga dipetakan di adapter.** Status mentah kurir (`Enroute Pickup`, `Hold Dropoff`, `locating_driver`) dan Xendit **tidak boleh** bocor ke domain (REQ-INT-17).

### 2.1.4 Struktur folder

```
rentme/
├── apps/
│ ├── api/ # NestJS + Fastify
│ │ ├── src/
│ │ │ ├── modules/ # fitur: auth, items, orders,...
│ │ │ │ └── orders/
│ │ │ │ ├── orders.controller.ts
│ │ │ │ ├── orders.service.ts # orkestrasi
│ │ │ │ └── dto/
│ │ │ ├── domain/ # MURNI — tanpa I/O
│ │ │ │ ├── order/ # state machine, guard transisi
│ │ │ │ ├── availability/ # kebijakan ketersediaan
│ │ │ │ ├── pricing/ # tarif berjenjang, fee, deposit
│ │ │ │ ├── cancellation/ # policy & counter
│ │ │ │ ├── ledger/ # mutasi uang
│ │ │ │ └── schedule/ # businessHours, hari libur
│ │ │ ├── infra/
│ │ │ │ ├── prisma/
│ │ │ │ ├── adapters/ # xendit | courier | email | wa | insurance
│ │ │ │ └── queue/ # BullMQ producers & processors
│ │ │ ├── jobs/ # job terjadwal
│ │ │ └── common/ # filter error, interceptor, guard
│ │ ├── prisma/
│ │ │ ├── schema.prisma
│ │ │ ├── migrations/ # termasuk SQL manual untuk tstzrange
│ │ │ └── seed/ # §7.1
│ │ └── test/ # e2e API (Jest + Supertest)
│ └── web/ # Next.js
│ ├── app/
│ │ ├── (marketplace)/
│ │ ├── (admin)/
│ │ ├── (legal)/ # terms, privacy — C4
│ │ ├── blog/ # C4
│ │ └── panduan/ # C10 — panduan interaktif
│ ├── components/
│ ├── lib/
│ └── e2e/ # Playwright
├── packages/
│ ├── contracts/ # tipe bersama, dihasilkan dari OpenAPI
│ └── config/ # eslint, tsconfig, tailwind preset
└──.github/workflows/ # C6
```

> **Kenapa monorepo?** Karena `packages/contracts` menghilangkan kelas kesalahan yang paling sering muncul pada backend-frontend terpisah: tipe response yang menyimpang diam-diam. Tipe dihasilkan dari OpenAPI backend, sehingga perubahan kontrak yang merusak akan gagal di *typecheck* frontend saat CI — bukan di runtime saat demo berjalan.

### 2.1.5 Penjadwal — pengganti 14 Lambda legacy

Legacy memakai CloudWatch Event + Lambda. Karena C6 melarang AWS, penjadwal dipindah ke **BullMQ repeatable jobs** di dalam proses API.

| Aspek | Penanganan |
|---|---|
| Definisi jadwal | Cron expression pada `@nestjs/bullmq`, terdaftar saat bootstrap |
| Zona waktu | Seluruh jadwal legacy memakai GMT+7 (satu memakai GMT+9). BullMQ mendukung `tz` per job |
| Eksekusi tunggal | Repeatable job BullMQ dikunci lewat Redis — aman meski ada lebih dari satu instans API |
| Kegagalan | Retry dengan exponential backoff; kegagalan final masuk *dead letter* dan memicu alert |
| Idempotensi | Kriteria berbasis **state saat ini**, bukan penanda "sudah pernah jalan" (§2.5.5) |
| **Risiko free tier** | Instans free tier sering **di-sleep saat idle**, sehingga job terjadwal bisa terlewat. Mitigasi di §5.2.3 — ini risiko nyata yang harus ditangani, bukan diasumsikan hilang |

### 2.1.6 Adapter pihak ketiga

Setiap integrasi berada di balik *port* (interface domain) dengan implementasi yang dapat ditukar.

| Port | Adapter MVP | Mode | Catatan |
|---|---|---|---|
| `PaymentGateway` | Xendit | **Sandbox** | Tampilkan semua metode yang tersedia (REQ-INT-14) |
| `EmailSender` | Resend / SendGrid free tier | **Nyata** | Email benar-benar terkirim |
| `WhatsAppSender` | Mock tercatat | **Mock** | — dicatat & ditampilkan di panduan |
| `OtpProvider` | Stub | **Stub** | — kode tampil di UI demo |
| `CourierService` | — | Fase 2 | Sandbox Go-Send/Deliveree |
| `InsuranceProvider` | Mock | **Mock** | — termasuk simulasi kegagalan |
| `IdentityVerifier` | Mock | **Mock** | (Dukcapil) |
| `ObjectStorage` | R2 / Supabase | **Nyata** | — |

> **Semua adapter mock mengimplementasikan interface yang sama dengan versi nyatanya, termasuk mode kegagalan.** Ini bukan sekadar kemudahan demo: `InsuranceProvider` yang bisa gagal adalah satu-satunya cara membuktikan bahwa tombol *re-trigger Auto Extend Salvus* di Dashboard (REQ-CMS-02) benar-benar berfungsi. Mock yang selalu sukses akan menyembunyikan seluruh jalur penanganan error.

## 2.2 Skema Database

**Basis:** PostgreSQL. Konvensi: `snake_case`; PK `id` `BIGSERIAL`; timestamp `TIMESTAMPTZ` (wajib — jadwal beroperasi lintas zona); uang `BIGINT` dalam rupiah **(tidak pernah `FLOAT`)**; enum sebagai tipe enum PostgreSQL.

Penamaan mengacu ERD legacy (Appendix 6) agar tetap mudah dibaca silang, dengan penyesuaian ke bentuk jamak dan perbaikan typo (`identifiication` → `identifications`).

> **Perubahan pada skema** ditandai di setiap tabel yang berubah. Tabel yang tidak ditandai diteruskan dari skema legacy tanpa perubahan.
### 2.2.1 Domain: Identitas & Akun

#### `users`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `email` | CITEXT | UNIQUE, NOT NULL | Unik (REQ-AUTH-07); CITEXT agar case-insensitive |
| `password_hash` | TEXT | NULL | NULL bila akun hanya social login |
| `full_name` | VARCHAR(255) | NOT NULL | |
| `phone_number` | VARCHAR(20) | UNIQUE | Unik (REQ-AUTH-07) |
| `phone_verified_at` | TIMESTAMPTZ | NULL | REQ-AUTH-03 |
| `email_verified_at` | TIMESTAMPTZ | NULL | REQ-AUTH-04 |
| `identity_status` | ENUM | NOT NULL | `unverified` \| **`pendingReview`** \| `verified` \| `rejected` — status agregat yang menjadi gerbang menyewa (REQ-AUTH-02). **Diubah di S2** dari `pending`: Kamus Status (Mesin 2, `docs/design/README.md`) adalah otoritas penamaan status dan menuliskannya `pendingReview`, sama seperti runbook §9.5 S2. Migrasi memakai `ALTER TYPE ... RENAME VALUE` sehingga baris yang sudah ada terbawa utuh |
| `is_banned` | BOOLEAN | NOT NULL DEFAULT false | REQ-AUTH-09 |
| `balance_cents` | BIGINT | NOT NULL DEFAULT 0 | Saldo platform. **Boleh negatif** — tidak ada `CHECK` database. Non-negatif ditegakkan di level aplikasi, **kecuali** denda `forfeited` jalur cron (REQ-ORD-34c). *Cache* dari `ledger_entries`, direkonsiliasi harian (§2.5.6) |
| `rating_avg` | DECIMAL(3,2) | NULL | Rating renter sebagai penyewa, dari review vendor (order `completed` tanpa riwayat `forfeited`, REQ-RVW-03). **Tidak publik** — hanya terlihat vendor dengan order aktif/tertunda dari renter tsb (REQ-RVW-06) |
| `rating_count` | INT | NOT NULL DEFAULT 0 | |
| `forfeit_count` | INT | NOT NULL DEFAULT 0 | Bertambah setiap kali order **mencapai** `forfeited` (REQ-ORD-31). **Permanen — tidak pernah direset.** Tidak ditampilkan mentah; UI menampilkan **`forfeit_rate`** = `forfeit_count / total order selesai sebagai renter`. Visibilitas terbatas vendor dengan order aktif/tertunda (REQ-RVW-06) |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa `identity_status` sebagai kolom agregat, bukan dihitung dari `identifications`?** Karena kolom ini dibaca pada setiap checkout untuk memutuskan apakah order masuk `pendingVerification` atau `awaitingConfirmation` (REQ-ORD-02). Menghitungnya on-the-fly dari 3 dokumen upload pada jalur terpanas adalah pemborosan; kolom ini diperbarui oleh satu-satunya penulis, yaitu aksi verifikasi admin.

#### `user_auth_providers`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id` | |
| `provider` | ENUM | NOT NULL | `google` \| `facebook` \| `apple` (REQ-INT-12) |
| `provider_user_id` | VARCHAR(255) | NOT NULL | |
| | | UNIQUE(`provider`, `provider_user_id`) | |

> **Kenapa tabel terpisah, bukan kolom di `users`?** Satu akun dapat menautkan lebih dari satu provider, dan dokumen menyebut tiga provider berbeda. Menyimpannya sebagai kolom akan memaksa penambahan kolom setiap kali provider bertambah.

#### `identifications`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id` | |
| `type` | ENUM | NOT NULL | `individual` \| `company` (REQ-KYC-01) |
| `identification_number` | VARCHAR(50) | NOT NULL | Wajib untuk verifikasi (REQ-KYC-06) |
| `status` | ENUM | NOT NULL | `pending` \| `verified` \| `rejected` |
| `reviewed_by_admin_id` | BIGINT | FK → `admin_users.id`, NULL | Jejak siapa yang memutuskan (REQ-KYC-05) |
| `reviewed_at` | TIMESTAMPTZ | NULL | |
| `rejection_reason` | TEXT | NULL | Dipakai pada email/push penolakan (REQ-KYC-09) |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

#### `identification_documents`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `identification_id` | BIGINT | FK → `identifications.id` ON DELETE CASCADE | |
| `document_type` | ENUM | NOT NULL | `ktp` \| `selfie_ktp` \| `sim` \| `npwp` \| `family_card` \| `passport` \| `ktp_pengurus` \| `siup_nib` (REQ-KYC-02, 03) |
| `file_url` | TEXT | NOT NULL | **Kunci objek**, bukan URL publik. Pembacaan selalu lewat signed URL berumur pendek yang dibuat ulang tiap permintaan |
| `thumbnail_url` | TEXT | NULL | **Ditambahkan S2.** Kunci thumbnail hasil job BullMQ; NULL sampai job jalan. Penampil admin jatuh ke dokumen ukuran penuh bila kosong — thumbnail yang gagal tidak boleh memblokir tinjauan |
| `ocr_result` | JSONB | NULL | Disiapkan untuk REQ-KYC-04 yang berstatus [DISABLED] |

> **Nama berkas diacak, bukan dibersihkan (S2).** Kunci objek dibentuk sebagai `kyc/{user_id}/{uuid}.{ext}` dan **tidak memuat nama berkas unggahan sama sekali**. Dua alasan, dan yang kedua yang menentukan: (a) nama dari pengguna adalah permukaan injeksi — path traversal, null byte, panjang absurd — dan membersihkannya berarti mendaftar semua triknya, sedangkan membuangnya berarti tidak ada yang perlu didaftar; (b) nama berkas bocor — `ktp_budi_santoso.jpg` menyebut seorang manusia di dalam URL yang berakhir di log dan proxy, persis kebocoran yang bucket privat seharusnya cegah. Ekstensinya diambil dari MIME hasil *sniffing*, bukan dari nama yang diunggah.

> **Kenapa dokumen dipisah dari `identifications`?** Karena jumlah dan jenis dokumen berbeda antara individual dan company (masing-masing 3 jenis berbeda), dan salah satu slot individual bersifat "salah satu dari empat". Menyimpannya sebagai kolom tetap akan menghasilkan kolom yang selalu NULL untuk separuh kasus.

#### `dukcapil_requests`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id` | |
| `identification_id` | BIGINT | FK → `identifications.id`, NULL | |
| `trigger_source` | ENUM | NOT NULL | `after_identification` \| `after_cancel` \| `after_decline` |
| `status` | ENUM | NOT NULL | `pending` \| `success` \| `failed` |
| `request_payload` / `response_payload` | JSONB | NULL | Jejak audit integrasi |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

> Dukcapil tidak punya sandbox publik — diimplementasikan sebagai **mock service**. Tabel tetap dibangun penuh agar penggantian ke API nyata hanya menyentuh satu adapter. Modul ini masuk **Fase 2**.

#### `user_addresses`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id` | |
| `label` | VARCHAR(100) | | |
| `recipient_name` / `recipient_phone` | VARCHAR | NOT NULL | |
| `address_line` | TEXT | NOT NULL | |
| `district_id` | BIGINT | FK → `districts.id` | |
| `postal_code` | VARCHAR(10) | NULL | **Ditambahkan S1.** Ada di `renter/addresses.html` tetapi tidak di versi awal tabel ini. Nullable karena bukan syarat pengiriman — ongkir in-house memakai haversine, bukan kode pos |
| `latitude` / `longitude` | DECIMAL(10,7) | **NOT NULL** | Wajib — diisi lewat pemilih peta, dibantu geocoding dari `address_line`. Dasar perhitungan haversine untuk ongkir in-house. **Sampai pemilih peta ada (GAP-05), diisi dari sentroid `districts`** sehingga kolom tetap NOT NULL dan haversine punya masukan nyata (kasar), bukan nilai palsu |
| `is_primary` | BOOLEAN | NOT NULL DEFAULT false | REQ-ADDR-01 |
| | | Partial UNIQUE(`user_id`) WHERE `is_primary` | Menjamin **tepat satu** primary address per user di level database, bukan di level aplikasi |

> **Kenapa `cities`/`districts` dibangun di S1, bukan S3?** §3.2 menempatkan keduanya di S3 bersama toko, tetapi `district_id` di sini adalah FK **NOT NULL** dan REQ-ADDR-07 menuntut kaskade kota → kecamatan yang sudah tampil di form alamat S1. Keduanya dibangun di S1 sebagai **data referensi saja**; S3 tetap memiliki seluruh tabel sisi toko yang menggantung padanya. `districts` mendapat kolom `latitude`/`longitude` (sentroid) untuk keperluan di atas.

#### `user_bank_infos`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id` | |
| `bank_name` / `account_number` / `account_holder_name` | VARCHAR | NOT NULL | Tujuan pencairan (REQ-FIN-03) |
| `is_primary` | BOOLEAN | NOT NULL DEFAULT false | |
| | | Partial UNIQUE(`user_id`) WHERE `is_primary` | **Ditambahkan S1** — bentuk dan aturannya identik dengan `user_addresses`, ditegakkan di tempat yang sama (database) agar tidak ada dua rekening utama |

#### Tabel token autentikasi — *ditambahkan S1*

§2.2 semula tidak mendefinisikan penyimpanan token, tetapi gerbang keamanan S1 (§3.3) tidak dapat dipenuhi tanpanya: refresh token **hashed** (TC-TOK-07), token email & reset **sekali pakai** (TC-TOK-03, 05), rotasi dengan pencabutan seluruh keturunan (TC-TOK-06), dan OTP berbatas waktu (TC-TOK-08).

| Tabel | Kolom inti | Catatan |
|---|---|---|
| `refresh_tokens` | `user_id`, `token_hash` UNIQUE, `family_id` UUID, `expires_at`, `rotated_at`, `revoked_at` | Rotasi membuat baris baru dengan `family_id` sama. Menyodorkan token yang `rotated_at`-nya terisi = **replay** → seluruh family dicabut (TC-TOK-06) |
| `email_verification_tokens` | `user_id`, `token_hash` UNIQUE, `expires_at`, `used_at` | 7 hari (REQ-AUTH-04) |
| `password_reset_tokens` | `user_id`, `token_hash` UNIQUE, `expires_at`, `used_at` | 2 jam (REQ-AUTH-05). Reset sukses **mencabut seluruh refresh token** user tsb |
| `phone_otp_codes` | `user_id`, `phone_number`, `code_hash`, `expires_at`, `consumed_at`, `attempt_count` | 6 digit, 5 menit, maks. 5 percobaan, cooldown kirim ulang 60 detik |

> **Kenapa SHA-256, bukan Argon2id seperti password?** Karena keempatnya menyimpan nilai acak 256-bit dari CSPRNG, bukan rahasia pilihan manusia. Tidak ada kamus yang bisa dijalankan terhadapnya, sehingga hash lambat tidak menambah keamanan dan hanya menambah latensi pada **setiap** refresh. Yang dibutuhkan cuma satu: dump database tidak memuat token yang bisa dipakai — dan itu persis yang TC-TOK-07 periksa. Password tetap Argon2id, karena di sanalah kamus benar-benar berlaku.

#### `device_tokens`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id` ON DELETE CASCADE | |
| `token` | TEXT | UNIQUE, NOT NULL | |
| `platform` | ENUM | NOT NULL | `ios` \| `android` \| `web` |
| `last_active_at` | TIMESTAMPTZ | | Untuk membersihkan token mati |

> Aplikasi mobile keluar dari roadmap, sehingga tabel ini **tidak dibangun di MVP**. Dipertahankan dalam dokumen karena push notification web tetap mungkin dipakai di Fase 2.

#### `admin_users`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `email` | CITEXT | UNIQUE, NOT NULL | REQ-CMS-03 |
| `name` | VARCHAR(255) | NOT NULL | |
| `password_hash` | TEXT | NOT NULL | |
| `is_blocked` | BOOLEAN | NOT NULL DEFAULT false | Kolom "Blocked?" pada REQ-CMS-03 |
| `created_by_admin_id` | BIGINT | FK → `admin_users.id`, NULL | Self-reference; kolom "Created By" |
| `updated_by_admin_id` | BIGINT | FK → `admin_users.id`, NULL | Kolom "Updated By" |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa admin dipisah dari `users`?** Karena keduanya punya siklus hidup, gerbang autentikasi, dan permukaan otorisasi yang sama sekali berbeda — admin tidak melewati KYC, tidak punya saldo, dan tidak punya alamat. Menggabungkannya akan membuat setiap query user harus menyaring "yang bukan admin", dan satu kelalaian filter berarti admin ikut muncul di marketplace.

#### `admin_module_permissions`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `admin_user_id` | BIGINT | FK → `admin_users.id` ON DELETE CASCADE | |
| `module` | ENUM | NOT NULL | **11 modul MVP** dari §1.4.4 — sama persis dengan 11 kolom matriks di `admin/admin-users.html`. *(Semula tertulis "14 modul"; §1.4.4 sebenarnya mendaftar 15 baris, 11 di antaranya MVP dan 4 sisanya Fase 2–3. Angka MVP yang dipakai, sesuai alasan baris-per-modul di bawah.)* |
| | | UNIQUE(`admin_user_id`, `module`) | |

#### `admin_refresh_tokens` — *ditambahkan S2*

Bentuknya identik dengan `refresh_tokens` (§ tabel token autentikasi), termasuk `family_id` dan pencabutan seluruh keturunan saat replay (TC-TOK-06), dan memakai aturan yang sama dari `domain/auth/token-policy`.

> **Kenapa tabel terpisah, bukan `refresh_tokens` dengan kolom `admin_user_id`?** Karena satu tabel berarti satu jalur pencarian yang mengembalikan **entah** admin **entah** user, dan setiap tempat yang lupa memeriksa mana yang didapat akan menerima principal jenis yang salah. Itu persis kegagalan yang pemisahan `admin_users` dari `users` dibuat untuk cegah; menyatukan tokennya akan membatalkannya lewat pintu belakang.

> **Kenapa baris-per-modul, bukan kolom boolean atau bitmask?** Dokumen menampilkan akses sebagai *daftar* yang panjangnya bervariasi per admin (REQ-CMS-04). Bentuk baris membuat penambahan modul baru menjadi penambahan nilai enum, bukan migrasi kolom, dan memudahkan audit "siapa saja yang bisa menyetujui withdrawal". Struktur ini juga siap diperluas dengan kolom `level` bila terjawab bahwa ada pembedaan view/edit/approve.

### 2.2.2 Domain: Wilayah, Toko & Item

#### `cities` dan `districts`

| Tabel | Kolom | Key | Catatan |
|---|---|---|---|
| `cities` | `id` BIGSERIAL | PK | |
| | `province_name` VARCHAR(100) | NOT NULL | Filter lokasi menyebut "kota / provinsi" (REQ-SRC-02) |
| | `name` VARCHAR(100) | NOT NULL | |
| `districts` | `id` BIGSERIAL | PK | |
| | `city_id` BIGINT | FK → `cities.id` | |
| | `name` VARCHAR(100) | NOT NULL | |

> **Kenapa dua level dan bukan satu tabel wilayah rekursif?** Dokumen hanya memakai dua tingkat (`city`, `district` di ERD), dan filter pencarian bekerja pada tingkat kota/provinsi. Tabel rekursif akan menambah kompleksitas query tanpa kebutuhan yang tercatat.

#### `stores`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `name` | VARCHAR(255) | UNIQUE, NOT NULL | Nama toko unik (REQ-ADDR-04) |
| `slug` | VARCHAR(255) | UNIQUE, NOT NULL | |
| `description` | TEXT | NULL | |
| `status` | ENUM | NOT NULL | `open` \| `closed` (REQ-ADDR-06) |
| `closed_reason` | ENUM | NULL | `by_vendor` \| `by_admin` — nilai `auto_by_cancel_counter` **dihapus** bersama pencabutan REQ-FEE-05; tidak ada lagi penutupan toko otomatis |
| `address_id` | BIGINT | FK → `store_addresses.id`, NULL | NULL memblokir publish item (REQ-ITEM-15) |
| `is_featured_on_homepage` | BOOLEAN | NOT NULL DEFAULT false | Menggerakkan larangan tutup toko (REQ-ADDR-05) |
| ~~`cancel_counter_year`~~ | — | — | **DIHAPUS** — tidak ada lagi reset tahunan yang perlu dijaga |
| `vendor_cancel_count` | INT | NOT NULL DEFAULT 0 | Pembatalan oleh vendor. **Permanen, tidak pernah direset.** Ditampilkan sebagai `cancel_rate`, bukan angka mentah (REQ-RVW-08) |
| `system_cancel_count` | INT | NOT NULL DEFAULT 0 | Pembatalan oleh sistem — tetap **dihitung terpisah** agar `cancel_rate` dapat memisahkan kelalaian vendor dari kedaluwarsa sistem. Permanen, tidak pernah direset |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa counter tetap disimpan sebagai kolom, padahal reset tahunan dicabut?** Karena ia kini menjadi **penghitung seumur akun** yang dibaca setiap kali `cancel_rate` ditampilkan. Menghitungnya ulang dari `order_status_histories` pada jalur sepanas itu adalah pemborosan. Yang hilang bersama hanyalah `cancel_counter_year` — ia hanya ada untuk menjaga reset tahunan, dan tanpa reset ia tidak punya kegunaan. Konsekuensi angka ini kini **tidak lagi otomatis**: tidak ada penutupan toko, tidak ada verifikasi ulang paksa.

#### `store_users`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `store_id` | BIGINT | FK → `stores.id` | |
| `user_id` | BIGINT | FK → `users.id` | |
| `role` | ENUM | NOT NULL | `owner` \| `staff` |
| | | UNIQUE(`store_id`, `user_id`) | |

> **Kenapa many-to-many?** Karena ERD legacy memakai `user_store` sebagai tabel relasi, dan screenshot hal. 13 memperlihatkan satu akun menjalankan peran User dan Vendor sekaligus. Inilah tabel yang menjawab pertanyaan otorisasi "apakah orang ini vendor dari orderline ini" — bukan sebuah kolom `role` di `users`.  masih terbuka soal apakah `staff` benar-benar ada; kolom `role` disiapkan minimal dengan satu nilai `owner` yang pasti dipakai.

#### `store_addresses`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `store_id` | BIGINT | FK → `stores.id` | |
| `address_line` | TEXT | NOT NULL | |
| `district_id` | BIGINT | FK → `districts.id` | Dasar filter lokasi pencarian (REQ-SRC-01) |
| `latitude` / `longitude` | DECIMAL(10,7) | **NOT NULL** | Wajib, sama seperti `user_addresses` |

#### `store_hours`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `store_id` | BIGINT | FK → `stores.id` ON DELETE CASCADE | |
| `day_of_week` | SMALLINT | NOT NULL | 0–6 |
| `is_open_24h` | BOOLEAN | NOT NULL DEFAULT false | Toggle "buka 24 jam" (REQ-ADDR-08). Bila `true`, kolom jam diabaikan |
| `open_time` / `close_time` | TIME | NULL | NULL bila `is_closed` atau `is_open_24h` |
| `is_closed` | BOOLEAN | NOT NULL DEFAULT false | Tutup pada hari itu |
| | | UNIQUE(`store_id`, `day_of_week`) | Tepat satu baris per hari |
| | | CHECK | Bila bukan `is_closed` dan bukan `is_open_24h`, maka `open_time` dan `close_time` wajib terisi |

> Tabel ini **bukan sekadar informasi tampilan.** Ia adalah masukan wajib bagi `businessHoursElapsed` yang menentukan auto-cancel Standard Booking (§1.2.16). Karena itu ia masuk MVP meski terlihat seperti fitur profil.
>
> `is_open_24h` sengaja menjadi kolom tersendiri, bukan konvensi `open_time = 00:00, close_time = 23:59`. Konvensi itu tampak hemat tetapi menciptakan celah satu menit setiap hari yang akan muncul sebagai bug perhitungan yang sangat sulit ditelusuri.  — apakah toggle berlaku per hari (asumsi di sini) atau per toko.

#### `store_holidays`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `store_id` | BIGINT | FK → `stores.id` ON DELETE CASCADE | |
| `holiday_date` | DATE | NOT NULL | Tanggal spesifik, bukan pola berulang |
| `note` | VARCHAR(255) | NULL | Alasan yang ditampilkan ke renter |
| | | UNIQUE(`store_id`, `holiday_date`) | |
| | | INDEX(`store_id`, `holiday_date`) | Dibaca saat renter memilih tanggal |

> **Kenapa hari libur dipisah dari `store_hours`, padahal keduanya soal "kapan toko tidak melayani"?** Karena keduanya menjawab pertanyaan yang berbeda dan dibaca oleh kode yang berbeda:
>
> - `store_hours` adalah **pola mingguan berulang**, dibaca oleh cronjob auto-cancel setiap jam untuk menghitung jam operasional yang berlalu.
> - `store_holidays` adalah **pengecualian bertanggal**, dibaca saat renter memilih tanggal untuk memunculkan peringatan (REQ-ORD-26) dan menghitung hak tambahan hari gratis (REQ-ORD-27).
>
> Menggabungkannya akan memaksa cronjob yang berjalan tiap jam ikut memindai kalender libur untuk pekerjaan yang tidak diminta. Pemisahan ini juga persis mencerminkan cara vendor memikirkannya: jam buka diatur sekali, hari libur ditandai sewaktu-waktu.
>
>  — apakah hari libur juga dikecualikan dari `businessHoursElapsed`. Bila ya, cronjob **harus** membaca tabel ini, dan indeks di atas menjadi kritis.

#### `categories` dan `subcategories`

| Tabel | Kolom | Key | Catatan |
|---|---|---|---|
| `categories` | `id` BIGSERIAL | PK | Master data dikelola Admin (REQ-CMS-01) |
| | `name` VARCHAR(100), `slug` VARCHAR(100) UNIQUE | NOT NULL | |
| | `typical_item_value_min_cents` | BIGINT, NULL | NULL = tanpa batas bawah |
| | `typical_item_value_max_cents` | BIGINT, NULL | NULL = tanpa batas atas |
| `subcategories` | `id` BIGSERIAL | PK | |
| | `category_id` BIGINT | FK → `categories.id` | |
| | `name` VARCHAR(100), `slug` VARCHAR(100) | NOT NULL | |

> `typical_item_value_min/max_cents` menentukan apakah `items.item_value_cents` sebuah item otomatis disetujui atau menunggu tinjauan Admin (, lihat `items.item_value_status`).

#### `items`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `store_id` | BIGINT | FK → `stores.id` | Dasar seluruh pemeriksaan otorisasi vendor |
| `subcategory_id` | BIGINT | FK → `subcategories.id` | Kategori diturunkan lewat subkategori — mencegah item terhubung ke kategori yang tidak cocok |
| `name` | VARCHAR(255) | NOT NULL | Step 1 |
| `slug` | VARCHAR(255) | UNIQUE, NOT NULL | URL kanonik — fondasi SEO (C3) |
| `sku` | VARCHAR(100) | NOT NULL | UNIQUE(`store_id`, `sku`) |
| `description` | TEXT | NULL | |
| `quantity` | INT | NOT NULL | Total unit dimiliki vendor |
| `outstanding_quantity` | INT | NOT NULL DEFAULT 0 | Unit sedang keluar **dalam penyewaan yang sah**. Naik saat `renting`; turun saat `completed` (jalur `returned`) **atau** saat masuk `forfeited` — tepat satu pengurangan per orderline. Bersifat **sementara** |
| **`lost_quantity`** | **INT** | **NOT NULL DEFAULT 0** | Unit yang **tidak pernah kembali**. Naik otomatis saat order masuk `forfeited`; **hanya vendor** yang dapat menurunkannya, dan penurunan itu **sekaligus** menurunkan `quantity`. Dikurangkan dari kapasitas efektif (§2.5.1). **Tidak menggantikan** `outstanding_quantity` — keduanya menjawab pertanyaan berbeda|
| `min_rent_quantity` | INT | NOT NULL DEFAULT 1 | |
| `rental_unit` | ENUM | NOT NULL | `days` \| `hours` |
| `min_rent_duration` | INT | NOT NULL DEFAULT 1 | |
| `earliest_time_to_rent` | TIME | NULL | Wajib bila `rental_unit = hours` |
| `latest_time_to_rent` | TIME | NULL | Idem |
| **`item_value_cents`** | **BIGINT** | **NOT NULL** | Nilai barang. Dasar perhitungan deposit ( Opsi C) **dan** nilai pertanggungan asuransi. Satu angka, dua kegunaan. Ditampilkan ke renter sebagai *"nilai barang yang dijamin"* |
| `item_value_status` | ENUM | NOT NULL DEFAULT 'auto_approved' | `auto_approved` \| `pending_admin_review` \| `approved`. Menjadi `pending_admin_review` otomatis bila `item_value_cents` di luar `categories.typical_item_value_min/max_cents` — **memblokir publish** (kondisi keempat REQ-ITEM-15) sampai Admin menyetujui |
| ~~`deposit_override_cents`~~ | — | — | **DIHAPUS.** Peninggalan Opsi B yang tidak jadi dipilih; `item_value_status` di atas sudah menyediakan kontrol Admin yang setara (menahan publikasi, bukan menimpa angka deposit) |
| `booking_type` | ENUM | NOT NULL | `instant` \| `standard` \| `delay_24h`. Hanya memengaruhi ambang auto-cancel — **tidak** mengubah jalur status (REQ-ORD-24) |
| `cancellation_policy_id` | BIGINT | FK → `cancellation_policies.id` | |
| `inspection_type` | ENUM | NOT NULL | `in_house` \| `third_party` |
| `operator_included` | BOOLEAN | NOT NULL DEFAULT false | Menentukan service fee vendor 3% vs 10% **dan** apakah polis asuransi dibuat |
| `other_policies` | TEXT | NULL | |
| `allow_store_pickup` | BOOLEAN | NOT NULL DEFAULT false | |
| `allow_in_house_courier` | BOOLEAN | NOT NULL DEFAULT false | |
| `allow_online_courier` | BOOLEAN | NOT NULL DEFAULT false | Fase 2 |
| *(REQ-ITEM-15, kondisi keempat)* | — | — | Publish juga diblokir bila `item_value_status = pending_admin_review` |
| `address_id` | BIGINT | FK → `item_addresses.id`, NULL | NULL saat "Same As Store" |
| `use_store_address` | BOOLEAN | NOT NULL DEFAULT true | |
| `weight_grams` | INT | NOT NULL | Indikator utama pemilihan armada & batas kurir; komponen formula ongkir in-house (REQ-DLV-12) |
| `length_mm` / `width_mm` / `height_mm` | INT | NOT NULL | Menjadi NOT NULL — dibutuhkan komponen "ukuran" pada formula ongkir |
| `status` | ENUM | NOT NULL | `draft` \| `active` \| `inactive` — disederhanakan per |
| `rating_avg` | DECIMAL(3,2) | NULL | Cache agregat review (§2.2.9); dipakai `AggregateRating` JSON-LD untuk SEO |
| `rating_count` | INT | NOT NULL DEFAULT 0 | |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa `item_value_cents` wajib, padahal menambah satu field pada form vendor?** Karena ia adalah **satu-satunya variabel yang benar** untuk dua keputusan berbeda yang sama-sama menyangkut risiko: berapa deposit yang pantas, dan berapa nilai pertanggungan asuransi. Alternatifnya — menurunkan deposit dari harga sewa — memutus hubungan antara jaminan dan kerugian sesungguhnya.
>
> **Kenapa `item_value_status` dan bukan validasi tolak-langsung?** Karena barang bernilai tidak lazim itu **memang ada** (alat profesional langka, misalnya), dan menolaknya mentah-mentah akan menyingkirkan katalog yang sah. Menahan publikasi sampai Admin meninjau memberi jalan keluar tanpa membuka celah manipulasi nilai barang.

> **Kenapa dimensi menjadi NOT NULL?** Karena menjadikan ukuran sebagai komponen formula ongkir in-house, yang berada di jalur checkout. Dimensi yang NULL akan membuat ongkir tidak terhitung dan checkout gagal di langkah terakhir — kegagalan paling mahal dalam alur mana pun.

> **Kenapa tiga kolom boolean delivery, bukan tabel relasi?** Jumlahnya tetap tiga dan sudah disebut lengkap di dokumen, serta ketiganya selalu dibaca bersamaan saat menampilkan opsi pengiriman. Tabel relasi hanya menambah JOIN pada jalur terpanas tanpa menambah keluwesan yang dibutuhkan.

#### `platform_settings`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `key` | VARCHAR(100) | PK | mis. `forfeit_rate_warning_threshold` |
| `value` | JSONB | NOT NULL | Nilai dalam bentuk yang sesuai tipenya |
| `description` | TEXT | NULL | Ditampilkan di CMS agar Admin paham apa yang disetel |
| `updated_by_admin_id` | BIGINT | FK → `admin_users.id`, NULL | Jejak siapa yang mengubah |
| `updated_at` | TIMESTAMPTZ | NOT NULL | |

**Nilai awal:**

| `key` | Nilai awal | Fungsi |
|---|---|---|
| `forfeit_rate_warning_threshold` | `0.10` (10%) | Di atas ini, tombol konfirmasi vendor menjadi "Konfirmasi dengan kesadaran risiko" (REQ-RVW-07) |

> **Kenapa tabel dan bukan konstanta di kode?** Karena ambang peringatan adalah **parameter kebijakan** yang wajar disesuaikan setelah melihat data nyata, dan menyetelnya lewat rilis baru berarti setiap penyesuaian kecil menjadi deployment. Ini pola yang sama dengan `deposit_policies` dan `cancellation_policies`.
>
> **Ambang ini tidak pernah memblokir apa pun** — ia hanya mengubah tampilan menjadi peringatan. Renter dengan rasio setinggi apa pun tetap dapat memesan, dan vendor tetap dapat mengonfirmasi.

#### `deposit_policies`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `category_id` | BIGINT | FK → `categories.id`, NULL | NULL = kebijakan global (fallback) |
| `applies_to_operator_included` | ENUM | NOT NULL DEFAULT 'any' | `any` \| `with_operator` \| `without_operator` |
| `deposit_rate` | DECIMAL(5,4) | NOT NULL | Awal: **0,2000** (20%); lebih rendah untuk baris `with_operator` |
| `min_deposit_cents` | BIGINT | NOT NULL | Awal: **Rp 50.000**; lebih rendah untuk kategori barang murah |
| `max_deposit_cents` | BIGINT | NOT NULL | Awal: **Rp 5.000.000** |
| `is_active` | BOOLEAN | NOT NULL DEFAULT true | |
| | | UNIQUE(`category_id`, `applies_to_operator_included`) | Satu kebijakan aktif per kombinasi |
| | | CHECK (`min_deposit_cents <= max_deposit_cents`) | |

**Rumus final:**

```
deposit_per_unit = clamp(items.item_value_cents × deposit_rate, min_deposit_cents, max_deposit_cents)
deposit_total = min(deposit_per_unit × order_lines.quantity, max_deposit_cents)
```

**Urutan pencarian kebijakan** (paling spesifik menang):

1. `category_id` cocok **dan** `applies_to_operator_included` cocok dengan `items.operator_included`
2. `category_id` cocok **dan** `applies_to_operator_included = 'any'`
3. `category_id IS NULL` **dan** `applies_to_operator_included` cocok
4. `category_id IS NULL` **dan** `applies_to_operator_included = 'any'` — baris global bawaan, selalu ada

> **Kenapa parameter deposit menjadi tabel, bukan konstanta di kode atau kolom di `items`?** Karena ketiganya adalah **parameter kebijakan platform**, bukan properti barang. Menaruhnya di kode berarti setiap penyesuaian menjadi rilis baru; menaruhnya di `items` berarti 60 item harus diubah satu per satu ketika kebijakan berubah. Dengan tabel ini, menurunkan `min_deposit` untuk kategori barang murah atau `deposit_rate` untuk barang ber-operator  cukup satu baris `INSERT`/`UPDATE` — persis mengikuti pola yang sudah dipakai service fee (3% vs 10%, REQ-FEE-02) untuk pembedaan operator yang sama.
>
> **Kenapa clamp ganda pada kuantitas ?** `deposit_per_unit × quantity` menjaga proporsionalitas risiko untuk kuantitas kecil-menengah; clamp kedua ke `max_deposit_cents` mencegah kuantitas besar pada barang mahal menghasilkan deposit yang menggagalkan checkout secara tidak masuk akal.

#### `cancellation_policies`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `code` | ENUM | UNIQUE, NOT NULL | `no_cancellation` \| `immediate_14_days` \| `immediate_7_days` \| `last_minute` |
| `name` | VARCHAR(100) | NOT NULL | |
| `cutoff_hours_before_start` | INT | **NOT NULL** | Tidak lagi nullable — `no_cancellation` memakai **0**, bukan NULL |
| `refund_percentage_before_cutoff` | SMALLINT | NOT NULL | Persentase refund **atas biaya sewa saja**, berlaku sebelum cutoff (REQ-CNL-06) |
| `refund_percentage_after_cutoff` | SMALLINT | NOT NULL DEFAULT 0 | Selalu **0** — tombol Cancel tetap tersedia setelah cutoff, hanya refund-nya nihil |

**Nilai data final:**

| `code` | `cutoff_hours_before_start` | Refund sebelum cutoff | Refund setelah cutoff |
|---|---|---|---|
| `no_cancellation` | **0** *(bukan NULL — menyatu ke sini)* | — | **0%** |
| `immediate_14_days` | 336 (H-14) | **100%** | **0%** |
| `immediate_7_days` | 168 (H-7) | **50%** | **0%** |
| `last_minute` | 24 (H-24 jam) | **25%** | **0%** |

> **Kenapa tetap tabel referensi dan bukan enum + konstanta di kode?** Karena persentase refund adalah **parameter kebijakan bisnis**, dan parameter kebijakan berubah lebih sering daripada kode. Menyimpannya sebagai data membuat perubahan aturan menjadi satu baris `UPDATE`, bukan rilis baru.
>
> **Kenapa `no_cancellation` menjadi kasus `cutoff = 0` alih-alih kasus khusus terpisah?** Karena begitu menetapkan "tombol Cancel selalu ada, refund 0% setelah cutoff" sebagai aturan umum, `no_cancellation` tidak lagi butuh jalur berbeda — ia hanyalah policy yang cutoff-nya sudah lewat sejak detik order dibuat. Satu mekanisme, empat titik cutoff yang berbeda. Ini menghapus kebutuhan tombol/endpoint terpisah yang sempat diusulkan untuk.
>
> **Penting:** nilai ini **dibekukan ke `order_lines.cancellation_policy_snapshot`** saat checkout. Mengubah tabel ini tidak boleh mengubah aturan order yang sudah berjalan.
>
> **Atribusi:** pembatalan setelah cutoff (refund 0%, termasuk seluruh pembatalan pada `no_cancellation`) selalu `cancelled_by = user` — **tidak pernah** membebani `vendor_cancel_count`/`system_cancel_count` (REQ-CNL-10).

#### `item_images`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `item_id` | BIGINT | FK → `items.id` ON DELETE CASCADE | |
| `url` | TEXT | NOT NULL | |
| `sort_order` | SMALLINT | NOT NULL DEFAULT 0 | Menentukan foto utama |

#### `item_rental_prices`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `item_id` | BIGINT | FK → `items.id` ON DELETE CASCADE | |
| `price_cents` | BIGINT | NOT NULL | |
| `duration_from` | INT | NOT NULL | Awal rentang durasi |
| `duration_to` | INT | NULL | Akhir rentang; NULL = tanpa batas atas |
| `unit` | ENUM | NOT NULL | `days` \| `hours` |
| | | EXCLUDE overlapping (`item_id`, `unit`, rentang durasi) | Mencegah dua baris tarif menutupi durasi yang sama — tanpa ini, harga sewa menjadi ambigu |

> **Kenapa tarif berjenjang berada di tabel terpisah?** Karena form Step 2 secara eksplisit mengizinkan menambah dan menghapus baris tarif (REQ-ITEM-04). Jumlah baris tidak terbatas dan ditentukan vendor. Constraint anti-tumpang-tindih dipasang di database karena konsekuensi tumpang tindih bukan sekadar tampilan salah, melainkan **harga yang tidak deterministik** — dan harga itu ikut membeku ke dalam orderline saat checkout, lalu dipakai lagi saat reschedule (REQ-RES-06).

#### `item_delivery_prices`

Formula ongkir in-house (REQ-DLV-12):

```
ongkir = (berat_kg × biaya_berat) + (ukuran_cm × biaya_ukuran) + biaya_zona(jarak)
```

Seluruh komponen ditentukan **vendor** (REQ-DLV-13). Karena `biaya_zona` bergantung range jarak, strukturnya dipecah menjadi dua tabel.

**`store_delivery_settings`** — komponen tarif per toko

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `store_id` | BIGINT | FK → `stores.id`, UNIQUE | Satu setelan per toko |
| `weight_rate_cents_per_kg` | BIGINT | NOT NULL DEFAULT 0 | `biaya_berat` |
| `size_rate_cents_per_cm` | BIGINT | NOT NULL DEFAULT 0 | `biaya_ukuran` |
| `size_metric` | ENUM | NOT NULL | `sum_of_sides` \| `longest_side` \| `volumetric` — menutup ambiguitas; default `sum_of_sides` |
| `is_active` | BOOLEAN | NOT NULL DEFAULT true | |

**`store_delivery_zones`** — tabel `biaya_zona` per range jarak

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `store_id` | BIGINT | FK → `stores.id` ON DELETE CASCADE | |
| `distance_from_km` | DECIMAL(6,2) | NOT NULL | Batas bawah, inklusif |
| `distance_to_km` | DECIMAL(6,2) | NULL | Batas atas, eksklusif; NULL = tanpa batas |
| `zone_fee_cents` | BIGINT | NOT NULL | `biaya_zona` |
| | | EXCLUDE overlapping (`store_id`, rentang jarak) | **Mencegah dua zona menutupi jarak yang sama** — tanpa ini ongkir menjadi tidak deterministik |

> **Kenapa dipisah dari item dan dinaikkan ke tingkat toko?** Karena ketiga komponen tarif adalah karakteristik **armada dan wilayah layanan vendor**, bukan karakteristik barang. Vendor yang punya 200 item tidak masuk akal mengisi tarif zona 200 kali. Yang berasal dari item hanyalah **berat dan ukurannya** — dan itu sudah tersimpan di `items`.
>
> **Kenapa exclusion constraint pada rentang jarak?** Alasan yang sama persis dengan tarif sewa berjenjang: zona yang tumpang tindih menghasilkan **ongkir yang bergantung pada urutan baris**, dan angka itu ikut membeku ke orderline. Kesalahan seperti ini tidak terlihat saat pengujian manual dan baru muncul sebagai selisih uang.
>
>  — cara mengukur jarak. Asumsi kerja: **haversine** antara koordinat alamat item dan alamat tujuan, karena API routing berbayar bertentangan dengan C6. — bila alamat tujuan di luar seluruh zona, opsi in-house **tidak ditampilkan**.

#### `deliveree_fleets`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `fleet_code` | VARCHAR(50) | UNIQUE, NOT NULL | |
| `name` | VARCHAR(100) | NOT NULL | 15 armada Appendix 1 |
| `length_mm` / `width_mm` / `height_mm` | INT | NOT NULL | |
| `max_weight_grams` | BIGINT | NOT NULL | Indikator utama pemilihan armada |
| `volume_m3` | DECIMAL(6,2) | NOT NULL | |
| `synced_at` | TIMESTAMPTZ | NOT NULL | Diperbarui harian oleh job sinkronisasi armada |

> Kurir online masuk **Fase 2**. Data Appendix 1 tetap dipakai sebagai seed agar demo Fase 2 langsung realistis (§7.1).

### 2.2.3 Domain: Cart

#### `carts`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id`, UNIQUE | Satu cart aktif per user |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | `updated_at` dibaca `sendCartNotifs` (REQ-CRN-13) |

#### `cart_items`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `cart_id` | BIGINT | FK → `carts.id` ON DELETE CASCADE | |
| `item_id` | BIGINT | FK → `items.id` | |
| `quantity` | INT | NOT NULL | |
| `rental_start_at` / `rental_end_at` | TIMESTAMPTZ | NOT NULL | Tanggal sewa dibawa sejak Add to Cart (REQ-CART-01) |
| `delivery_method` | ENUM | NOT NULL | `store_pickup` \| `in_house` \| `gosend_instant` \| `gosend_sameday` \| `deliveree` (REQ-CART-01) |
| `delivery_address_id` | BIGINT | FK → `user_addresses.id`, NULL | NULL bila `store_pickup` |
| `combine_delivery_group` | VARCHAR(50) | NULL | Penanda grup Gabung Pengiriman (REQ-CART-04) |

> **Kenapa tanggal sewa disimpan di cart, bukan baru ditanyakan saat checkout?** Karena dokumen menyatakan tanggal sewa adalah bagian dari aksi Add to Cart (REQ-CART-01), dan karena kelima syarat Combine Delivery mensyaratkan pembandingan "waktu rental sama" antar baris cart (REQ-CART-04). Tanpa tanggal di tingkat baris, syarat itu tidak bisa dievaluasi.

> **Catatan penting:** isi cart **tidak** memesan ketersediaan. Barang di cart masih dapat direbut penyewa lain — konsisten dengan pesan notifikasi cart di dokumen, *"Yuk order sekarang selagi barang masih tersedia"* (hal. 56). Penguncian ketersediaan baru terjadi saat order dibuat (§2.5.1).

### 2.2.4 Domain: Order

#### `orders` — header pembayaran

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_number` | VARCHAR(30) | UNIQUE, NOT NULL | Nomor yang dilihat pengguna |
| `user_id` | BIGINT | FK → `users.id` | Penyewa |
| `payment_status` | ENUM | NOT NULL | `pending` \| `paid` \| `failed` \| `expired` |
| `payment_method` | VARCHAR(50) | NULL | Metode dari Xendit sandbox (REQ-INT-14) |
| `psp_transaction_id` | VARCHAR(100) | NULL, UNIQUE | Dinamai netral agar penggantian gateway tidak menyentuh skema |
| `rent_subtotal_cents` | BIGINT | NOT NULL | Jumlah seluruh orderline |
| `service_fee_user_cents` | BIGINT | NOT NULL | 5% |
| `delivery_total_cents` | BIGINT | NOT NULL | |
| `deposit_total_cents` | BIGINT | NOT NULL | |
| `promo_discount_cents` | BIGINT | NOT NULL DEFAULT 0 | Fase 3 |
| **`balance_used_cents`** | **BIGINT** | **NOT NULL DEFAULT 0** | Saldo platform yang dipakai membayar (REQ-FIN-13, 14) |
| **`debt_settled_cents`** | **BIGINT** | **NOT NULL DEFAULT 0** | Nilai mutlak saldo negatif yang dilunasi lewat order ini. Wajib penuh, tidak boleh sebagian (REQ-FIN-17) |
| `amount_payable_cents` | BIGINT | NOT NULL | Yang ditagih ke gateway = `grand_total − balance_used` **+ `debt_settled`** |
| `grand_total_cents` | BIGINT | NOT NULL | = rent + fee + delivery + deposit − promo |
| `promotion_code_id` | BIGINT | FK → `promotion_codes.id`, NULL | Fase 3 |
| `cancellation_counter` | INT | NOT NULL DEFAULT 0 | Jumlah orderline yang sudah dibatalkan |
| `ordered_at` | TIMESTAMPTZ | NOT NULL | *order date* — basis ambang auto-cancel |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |
| | | CHECK | `grand_total = rent + fee + delivery + deposit − promo` |
| | | CHECK | `balance_used >= 0 AND balance_used <= grand_total` |
| | | CHECK | `debt_settled_cents >= 0` |
| | | CHECK | `balance_used_cents = 0 OR debt_settled_cents = 0` — saldo tidak mungkin sekaligus positif (dipakai) dan negatif (dilunasi) |

> **Kenapa `balance_used_cents` dan `amount_payable_cents` disimpan terpisah, bukan dihitung ulang saat dibutuhkan?** Karena keduanya adalah fakta historis tentang **bagaimana order ini dibayar**, dan saldo user berubah terus setelahnya. Menghitung ulang di kemudian hari akan menghasilkan angka yang berbeda dan membuat rekonsiliasi mustahil. Ini penerapan prinsip pembekuan yang sama seperti pada `order_lines`.

> **Kenapa komponen harga tetap dipecah dan bukan hanya total?** Karena dokumen mendefinisikan **dua pandangan** atas transaksi yang sama: sisi user `rent + fee + delivery + deposit` dan sisi vendor `rent − fee_vendor + paid_in_house_delivery` (REQ-PRC-01, 02). Keduanya harus dapat direkonstruksi persis saat audit, berbulan-bulan setelah tarif berubah.

#### `order_lines` — unit transaksi sesungguhnya

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_id` | BIGINT | FK → `orders.id` | |
| `item_id` | BIGINT | FK → `items.id` | |
| `store_id` | BIGINT | FK → `stores.id` | **Didenormalisasi** — otorisasi vendor dan seluruh query "order milik toko saya" bertumpu pada kolom ini |
| `status` | ENUM | NOT NULL | 16 status (§2.3) |
| `quantity` | INT | NOT NULL | |
| `rental_start_at` / `rental_end_at` | TIMESTAMPTZ | NOT NULL | Periode aktif; berubah saat reschedule |
| `original_rental_start_at` / `original_rental_end_at` | TIMESTAMPTZ | NOT NULL | Periode asli, tidak pernah berubah |
| `item_name_snapshot` | VARCHAR(255) | NOT NULL | Item bisa berubah/dihapus |
| `unit_price_cents` | BIGINT | NOT NULL | **Harga beku dari tarif berjenjang saat checkout** — dipakai lagi saat reschedule (REQ-RES-06) |
| `rent_amount_cents` | BIGINT | NOT NULL | |
| `service_fee_vendor_cents` | BIGINT | NOT NULL | 3% atau 10% |
| `service_fee_vendor_rate` | DECIMAL(5,4) | NOT NULL | Rate yang benar-benar dipakai — ikut dibekukan |
| `operator_included_snapshot` | BOOLEAN | NOT NULL | Menentukan rate di atas dan pembuatan polis asuransi |
| **`item_value_snapshot_cents`** | **BIGINT** | **NOT NULL** | Nilai barang saat checkout — dasar deposit & pertanggungan |
| `deposit_cents` | BIGINT | NOT NULL DEFAULT 0 | Hasil rumus, dibekukan |
| `delivery_method` | ENUM | NOT NULL | |
| `delivery_price_cents` | BIGINT | NOT NULL DEFAULT 0 | Hasil formula REQ-DLV-12, dibekukan |
| `delivery_calc_snapshot` | JSONB | NULL | Rincian komponen ongkir (berat, ukuran, zona, jarak) — agar sengketa ongkir dapat ditelusuri tanpa menghitung ulang |
| `delivery_address_id` | BIGINT | FK → `user_addresses.id`, NULL | |
| `booking_type_snapshot` | ENUM | NOT NULL | Menentukan ambang auto-cancel |
| `cancellation_policy_snapshot` | JSONB | NOT NULL | Termasuk `refund_percentage` dan `cutoff_hours` |
| **`free_holiday_days`** | **INT** | **NOT NULL DEFAULT 0** | Hari libur vendor dalam periode sewa → tambahan hari gratis (REQ-ORD-27) |
| **`holiday_warning_ack`** | **BOOLEAN** | **NOT NULL DEFAULT false** | Renter mengakui peringatan hari libur (REQ-ORD-26) |
| **`overdue_negotiation_count`** | **INT** | **NOT NULL DEFAULT 0** | Berapa kali mundur 24 jam disetujui — batas maksimum 2 (REQ-ORD-33) |
| `promo_discount_cents` | BIGINT | NOT NULL DEFAULT 0 | Alokasi promo (Fase 3) |
| `cancelled_by` | ENUM | NULL | `user` \| `vendor` \| `system` \| `admin` — membedakan sumber yang menaikkan cancel counter |
| `cancel_reason` | ENUM | NULL | Termasuk `item_unavailable_due_to_dispute` yang memicu refund 100% (REQ-ORD-30) |
| **`dispute_origin`** | **ENUM** | **NULL** | `damage` \| `forfeit`. Diisi saat masuk `dispute`: `damage` dari `returned`, `forfeit` dari `forfeited` (jalur cron). **Satu-satunya sumber kebenaran asal sengketa** — dipakai guard transisi, subquery ketersediaan (§2.5.1), dan Resolution Center |
| `status_changed_at` | TIMESTAMPTZ | NOT NULL | Basis ambang "24 jam sejak masuk status" |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa banyak kolom `_snapshot`?** Karena order hidup berhari-hari sampai berminggu-minggu, sementara item dan setelannya dapat diubah vendor kapan saja. Bila auto-cancel membaca `items.booking_type` langsung, vendor dapat mengubah item dari Instant ke Standard di tengah jalan dan menggeser tenggat order yang sedang berjalan. Dokumen sendiri menegaskan prinsip ini untuk harga: *"Harga Reschedule mengikuti harga sewa pertama, bukan harga range produk pada saat tersebut"* (REQ-RES-06). Prinsip yang sama diberlakukan konsisten ke **seluruh** setelan yang memengaruhi hasil transaksi.

> **Kenapa `cancel_reason` menjadi ENUM, bukan teks bebas?** Karena REQ-ORD-30 menjadikan salah satu alasan pembatalan — barang bermasalah akibat dispute — sebagai **pemicu refund 100% yang menimpa cancellation policy**. Alasan yang menentukan besaran uang tidak boleh berupa teks bebas yang dicocokkan dengan string. Teks penjelas tetap dapat disimpan terpisah bila diperlukan.

#### `order_status_histories`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | Riwayat melekat pada orderline, bukan order (REQ-ORD-19) |
| `from_status` / `to_status` | ENUM | NOT NULL | |
| `actor_type` | ENUM | NOT NULL | `user` \| `vendor` \| `admin` \| `system` \| `webhook` |
| `actor_id` | BIGINT | NULL | |
| `reason` | TEXT | NULL | |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

> Tabel ini **append-only**. Ia adalah satu-satunya cara menjawab pertanyaan operasional seperti "kenapa order ini dibatalkan" dan "apakah admin melakukan override manual" (REQ-CMS-06). Ia juga sumber kebenaran untuk `status_changed_at` bila kolom cache itu dicurigai basi.

#### `order_period_histories`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | |
| `old_start_at` / `old_end_at` | TIMESTAMPTZ | NOT NULL | |
| `new_start_at` / `new_end_at` | TIMESTAMPTZ | NOT NULL | |
| `reschedule_type` | ENUM | NOT NULL | `extend` \| `shorten` \| `overdue_negotiation` — tipe ketiga membedakan perpanjangan akibat keterlambatan (REQ-ORD-32) dari reschedule sukarela |
| `price_difference_cents` | BIGINT | NOT NULL | Positif = renter membayar (perpanjangan / `overdue_charge`); negatif = refund selisih saat memperpendek, mengikuti aturan refund dan REQ-CNL-06 s/d 09 |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

#### `reschedule_requests`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | |
| `requested_start_at` / `requested_end_at` | TIMESTAMPTZ | NOT NULL | |
| `status` | ENUM | NOT NULL | `awaiting_payment` \| `paid` \| `awaiting_vendor` \| `confirmed` \| `cancelled_by_user` \| `declined` |
| `price_difference_cents` | BIGINT | NOT NULL | Dihitung dari **harga sewa pertama** (REQ-RES-06) |
| `psp_transaction_id` | VARCHAR(100) | NULL | Reschedule punya pembayaran sendiri |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa reschedule punya tabel sendiri dan tidak sekadar mengubah tanggal di `order_lines`?** Karena reschedule adalah proses berumur panjang dengan pembayaran dan persetujuan vendor sendiri, dan **dapat dibatalkan selama pembayaran belum selesai** (REQ-RES-04). Mengubah tanggal di orderline secara langsung akan membuat pembatalan reschedule mustahil dilakukan tanpa kehilangan tanggal asli — dan lebih berbahaya lagi, akan mengubah ketersediaan berdasarkan permintaan yang belum dibayar.

#### `deliveries`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | |
| `method` | ENUM | NOT NULL | |
| `provider` | ENUM | NULL | `gosend` \| `deliveree` |
| `provider_booking_id` | VARCHAR(100) | NULL, UNIQUE | |
| `provider_status_raw` | VARCHAR(100) | NULL | Status **mentah** dari kurir — disimpan apa adanya untuk debugging |
| `driver_name` / `driver_phone` | VARCHAR | NULL | Diisi manual vendor untuk in-house (REQ-ORD-10) |
| `find_driver_enabled` | BOOLEAN | NOT NULL DEFAULT true | **Diaktifkan kembali pada setiap cancel/reject/no-driver-found** (REQ-DLV-05); tetap `false` saat `location_driver_timeout` (REQ-DLV-08) |
| `attempt_count` | INT | NOT NULL DEFAULT 0 | Berapa kali driver dicari |
| `combine_delivery_group` | VARCHAR(50) | NULL | REQ-CART-04 |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa pengiriman dipisah dari `order_lines`?** Karena satu orderline dapat mengalami **beberapa percobaan pencarian driver** — dokumen menegaskan tombol Find Driver harus aktif kembali setiap kali driver batal (REQ-DLV-05). Menyimpan status kurir di orderline akan menimpa jejak percobaan sebelumnya. Kolom `provider_status_raw` sengaja ada agar status mentah kurir tidak pernah masuk ke enum status order.

#### `insurance_policies`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | |
| `provider` | VARCHAR(50) | NOT NULL DEFAULT 'salvus' | |
| `provider_policy_id` | VARCHAR(100) | NULL | |
| `coverage_date` | DATE | NOT NULL | |
| `is_extension` | BOOLEAN | NOT NULL DEFAULT false | Polis harian tambahan untuk barang overdue (REQ-CRN-03) |
| `status` | ENUM | NOT NULL | `pending` \| `active` \| `failed` — status `failed` menggerakkan tombol re-trigger di Dashboard CMS (REQ-CMS-02) |
| | | UNIQUE(`order_line_id`, `coverage_date`) | **Menjamin idempotensi**: cronjob harian yang jalan dua kali tidak membuat polis ganda untuk tanggal yang sama |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

### 2.2.5 Domain: Ketersediaan (Availability)

> **Bagian ini adalah jawaban desain atas constraint anti-double-booking.** Dokumen sumber hanya menyediakan mekanisme counter (`outstanding_quantity` naik saat `renting`, turun saat `completed` — REQ-ORD-14, 18) yang **tidak memadai** untuk mencegah dua penyewa memesan tanggal yang sama sebelum salah satunya masuk `renting`. Analisis dan pertanyaannya tercatat di. Tabel di bawah adalah rancangan yang menyiapkan sistem untuk jawaban berbasis kalender, sekaligus tetap mempertahankan `outstanding_quantity` sesuai dokumen.

#### `item_reservations`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `item_id` | BIGINT | FK → `items.id` | |
| `order_line_id` | BIGINT | FK → `order_lines.id`, UNIQUE | Satu reservasi aktif per orderline |
| `quantity` | INT | NOT NULL | |
| `period` | TSTZRANGE | NOT NULL | Rentang waktu sewa sebagai **satu tipe rentang**, bukan dua kolom terpisah |
| `state` | ENUM | NOT NULL | `held` \| `active` \| `released` |
| `expires_at` | TIMESTAMPTZ | NULL | Untuk `held` yang menunggu pembayaran |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

**Indeks & constraint:**

| Nama | Definisi | Tujuan |
|---|---|---|
| `idx_reservations_item_period` | GiST (`item_id`, `period`) | Membuat query "berapa unit terpakai pada rentang ini" menjadi indeks-scan, bukan seq-scan. Query ini dipanggil pada setiap tampilan halaman item |
| `chk_period_valid` | CHECK (`lower(period) < upper(period)`) | Menolak rentang terbalik atau nol di level database |
| `chk_quantity_positive` | CHECK (`quantity > 0`) | |

> **Kenapa `TSTZRANGE` dan bukan `start_at` + `end_at`?** Karena pertanyaan yang selalu ditanyakan sistem ini adalah pertanyaan **rentang**: "apakah rentang yang diminta bertumpang tindih dengan rentang yang sudah ada". PostgreSQL menjawab pertanyaan itu dengan operator `&&` yang dipercepat indeks GiST. Dengan dua kolom terpisah, setiap pemeriksaan menjadi kondisi majemuk yang tidak terindeks dengan baik, dan kesalahan klasik `>=` versus `>` pada batas rentang menjadi hampir tak terhindarkan.

> **Kenapa reservasi terpisah dari `order_lines`, padahal relasinya satu-ke-satu?** Tiga alasan. Pertama, reservasi punya siklus hidup sendiri (`held` → `active` → `released`) yang tidak sejajar dengan 15 status order. Kedua, memisahkannya berarti tabel yang dikunci saat pemeriksaan ketersediaan berkonkurensi tinggi adalah tabel kecil dan sempit, bukan `order_lines` yang lebar dan sering dibaca. Ketiga, ini memberi satu tempat tunggal untuk menjawab "apakah item ini tersedia" — tanpanya, logika ketersediaan akan tersebar di beberapa query status order dan pasti menyimpang seiring waktu.

> **Kenapa `outstanding_quantity` di `items` tetap dipertahankan?** Karena dokumen menyebutnya sebagai field yang tampil di UI vendor (REQ-ITEM-03, kolom read-only "Outstanding Quantity") dan mendefinisikan perilakunya secara eksplisit (REQ-ORD-14, 18). Ia berfungsi sebagai indikator operasional "berapa unit sedang keluar dari gudang saya sekarang" — pertanyaan yang berbeda dari "berapa unit sudah dipesan untuk minggu depan". Keduanya valid dan tidak saling menggantikan.

### 2.2.6 Domain: Keuangan

#### `ledger_entries`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `account_type` | ENUM | NOT NULL | `user_balance` \| `vendor_balance` \| `platform_revenue` \| `deposit_holding` |
| `account_owner_id` | BIGINT | NOT NULL | `users.id` atau `stores.id` sesuai `account_type` |
| `amount_cents` | BIGINT | NOT NULL | Positif = kredit, negatif = debit |
| `entry_type` | ENUM | NOT NULL | `rent_income` \| `service_fee` \| `deposit_hold` \| `deposit_release_to_user` \| `deposit_split` \| `refund` \| `withdrawal` \| `balance_payment` \| `overdue_charge` \| `promo_adjustment` |
| `order_id` | BIGINT | FK → `orders.id`, NULL | |
| `order_line_id` | BIGINT | FK → `order_lines.id`, NULL | |
| `withdrawal_id` | BIGINT | FK → `withdrawals.id`, NULL | |
| `idempotency_key` | VARCHAR(100) | UNIQUE, NOT NULL | **Kunci anti-duplikasi**, disusun `{entry_type}:{order_line_id}:{seq}` |
| `is_memo` | BOOLEAN | NOT NULL DEFAULT false | **Entri memo** — dicatat untuk pelaporan tetapi **tidak ikut** dalam perhitungan saldo maupun rekonsiliasi (§2.3.4) |
| `description` | TEXT | NULL | |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

**Tiga `entry_type` baru dan alasannya:**

| Tipe | Dipicu oleh | Kenapa perlu tipe sendiri |
|---|---|---|
| `deposit_release_to_user` | Order `completed` **tanpa riwayat dispute** (REQ-FIN-11) | Membedakan pelepasan otomatis dari `deposit_split` yang diputuskan Admin. Keduanya memindahkan uang dari `deposit_holding`, tetapi hanya satu yang boleh terjadi tanpa campur tangan manusia |
| `balance_payment` | Saldo dipakai membayar order (REQ-FIN-13, 14) | Ini **debit saldo user**, bukan pembayaran gateway. Tanpa tipe terpisah, laporan "berapa uang masuk lewat gateway" akan salah menghitung |
| `overdue_charge` | Tambahan hari akibat keterlambatan dan denda `forfeited` (REQ-ORD-34c) | Bukan `rent_income` biasa — lahir dari wanprestasi, dilaporkan terpisah. Sisi kredit kini terdefinisi: **`vendor_balance` dikurangi service fee vendor** (rate dari `order_lines.service_fee_vendor_rate` yang dibekukan), potongannya ke **`platform_revenue`** |
| `balance_offset` | Set-off manual saldo toko → saldo renter atas kehendak user | Debit `vendor_balance`, kredit `user_balance`. **Tidak pernah otomatis** — hanya lewat `POST /me/balance/offset` (REQ-FIN-19) |
| `deposit_forfeit_to_vendor` | Deposit dialokasikan ke vendor pada jalur `forfeited` (b) dan (c) | Debit `deposit_holding`, kredit `vendor_balance` **penuh tanpa potongan service fee** — ini ganti rugi, bukan pendapatan sewa (§2.3.4) |
| `uncovered_loss` | Selisih kerugian di atas nilai deposit pada jalur `forfeited` (b) & (c) | **Entri memo** (`is_memo = true`) — hanya pelaporan, **tidak** memindahkan uang dan **tidak** ikut rekonsiliasi. Tidak ada mekanisme penagihan (§2.3.4) |
| `debt_settlement` | Pelunasan saldo negatif lewat order berikutnya | Kredit `user_balance` sebesar `orders.debt_settled_cents` saat pembayaran sukses (REQ-FIN-17) |

> **Kenapa ledger append-only dan bukan kolom saldo yang di-`UPDATE`?** Karena sistem ini memindahkan uang ke banyak arah: fee ke platform, deposit ditahan lalu dilepas atau dibagi, refund ke saldo, saldo dipakai membayar order berikutnya. Dengan kolom saldo tunggal, pertanyaan "kenapa saldo saya segini" tidak dapat dijawab, dan satu bug penambahan ganda tidak dapat dilacak apalagi diperbaiki. Dengan ledger, saldo adalah **hasil penjumlahan** dan setiap rupiah punya asal-usul. `users.balance_cents` tetap ada sebagai cache tampilan, dengan rekonsiliasi terjadwal (§5.5).

> **Kenapa `deposit_holding` menjadi jenis akun tersendiri?** Karena deposit **bukan milik siapa pun** selama sewa berlangsung. Ia dibayar renter, tetapi baru ditentukan pemiliknya saat order selesai (ke renter, REQ-FIN-11) atau saat Admin membaginya karena komplain (REQ-FIN-06). Mencatatnya sebagai saldo renter atau saldo vendor sejak awal akan salah pada separuh kasus.

> **Kenapa alokasi pro-rata dan bukan evaluasi ulang syarat promo?** Karena pro-rata membuat refund **tidak pernah negatif secara matematis** — alokasi promo per orderline selalu lebih kecil dari nilai orderline itu sendiri. Dengan begitu seluruh kelas masalah saldo minus akibat promo lenyap, bukan sekadar dicegah oleh validasi yang bisa lupa dipasang. Harganya: platform menanggung kebocoran kecil bila renter berakhir memegang barang di bawah nilai minimum promo — dapat ditekan lewat parameter promo, bukan lewat logika refund.
>
> **Interaksi dengan `overdue_charge` sudah terjawab (B):** kaskade penagihan rutin (deposit → saldo) **tidak** melewati nol; bila tidak cukup, order masuk `forfeited` alih-alih memaksa saldo negatif di luar konteks itu.

#### `withdrawals`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `requester_type` | ENUM | NOT NULL | `user` \| `vendor` — dua modul CMS terpisah (REQ-FIN-04, 05) |
| `user_id` | BIGINT | FK → `users.id` | |
| `store_id` | BIGINT | FK → `stores.id`, NULL | Diisi bila `requester_type = vendor` |
| `bank_info_id` | BIGINT | FK → `user_bank_infos.id` | Wajib ada (REQ-FIN-09) |
| `amount_cents` | BIGINT | NOT NULL | |
| `status` | ENUM | NOT NULL | `requested` \| `approved` \| `paid` \| `rejected` |
| `approved_by_admin_id` | BIGINT | FK → `admin_users.id`, NULL | Persetujuan mutlak di tangan Admin |
| `paid_at` | TIMESTAMPTZ | NULL | Memicu notifikasi "maks. 2×24 jam" (REQ-FIN-08) |
| `auto_released` | BOOLEAN | NOT NULL DEFAULT false | Ditandai bila berasal dari `autoReleaseVendorWithdrawal` (REQ-FIN-07) |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

#### `deposit_splits`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | |
| `dispute_id` | BIGINT | FK → `disputes.id`, NULL | |
| `to_user_cents` | BIGINT | NOT NULL | |
| `to_vendor_cents` | BIGINT | NOT NULL | |
| `decided_by_admin_id` | BIGINT | FK → `admin_users.id` | Hanya Admin yang memutuskan (REQ-FIN-06) |
| `notes` | TEXT | NULL | |
| | | CHECK (`to_user_cents + to_vendor_cents` = deposit orderline) | Menjamin pembagian tidak menciptakan atau menghilangkan uang |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

### 2.2.7 Domain: Promo *(Fase 3)*

#### `promotion_codes`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL | REQ-PRM-01 |
| `transaction_type` | ENUM | NOT NULL | `total_transaction` \| `delivery_only` \| `item_only` (REQ-PRM-02) |
| `min_transaction_cents` | BIGINT | NOT NULL DEFAULT 0 | |
| `discount_type` | ENUM | NOT NULL | `percentage` \| `fixed` |
| `discount_value` | BIGINT | NOT NULL | |
| `max_usage_per_account` | INT | NOT NULL DEFAULT 1 | "dipakai 1× per 1 account dalam rentang waktu xx hari" |
| `max_usage_period_days` | INT | NOT NULL DEFAULT 0 | |
| `start_date` / `end_date` | TIMESTAMPTZ | NOT NULL | |
| `status` | ENUM | NOT NULL | `scheduled` \| `active` \| `expired` (REQ-PRM-04) |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

#### `promotion_code_categories` dan `promotion_code_stores`

| Tabel | Kolom | Key | Catatan |
|---|---|---|---|
| `promotion_code_categories` | `promotion_code_id` FK, `category_id` FK | UNIQUE(keduanya) | **Tidak ada baris = berlaku untuk semua kategori** (REQ-PRM-03) |
| `promotion_code_stores` | `promotion_code_id` FK, `store_id` FK | UNIQUE(keduanya) | **Tidak ada baris = berlaku untuk semua toko** (REQ-PRM-03) |

> **Kenapa "tidak ada baris berarti berlaku semua"?** Karena persis itu yang tertulis di form CMS: *"No categories selected, means this promo code is valid for all transaction"* (hal. 46). Alternatifnya — menyisipkan baris untuk setiap kategori yang ada — akan membuat promo lama otomatis tidak berlaku untuk kategori yang ditambahkan kemudian, yang bukan perilaku yang diminta.

#### `promotion_code_usages`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `promotion_code_id` | BIGINT | FK → `promotion_codes.id` | |
| `user_id` | BIGINT | FK → `users.id` | |
| `order_id` | BIGINT | FK → `orders.id` | |
| `discount_cents` | BIGINT | NOT NULL | |
| `used_at` | TIMESTAMPTZ | NOT NULL | Basis penegakan `max_usage_per_account` dalam `max_usage_period_days` (REQ-PRM-10 `dailyLimitUsage_notif`) |

### 2.2.8 Domain: Komunikasi

#### `disputes`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | Dispute melekat pada item bermasalah (REQ-COM-04) |
| `raised_by_type` | ENUM | NOT NULL | `user` \| `vendor` \| **`system`** — **menentukan tab mana yang menampilkannya** (REQ-COM-05). Nilai `system` dipakai untuk dispute **otomatis** saat order masuk `forfeited`; dibuat langsung `escalated_to_raggam`, dan **auto-close** saat order mencapai `completed` dari `forfeited` |
| `raised_by_user_id` | BIGINT | FK → `users.id` | Penentu siapa yang boleh mengedit (REQ-COM-06, 08) |
| `topic` | VARCHAR(255) | NOT NULL | |
| `message` | TEXT | NOT NULL | |
| `status` | ENUM | NOT NULL | `open` \| `escalated_to_raggam` \| `closed` (REQ-COM-07) |
| `closed_by_user_id` | BIGINT | FK → `users.id`, NULL | |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |

#### `dispute_images`, `dispute_messages`, `dispute_status_histories`

| Tabel | Kolom inti | Catatan |
|---|---|---|
| `dispute_images` | `dispute_id` FK, `url` TEXT | Gambar opsional (REQ-COM-04) |
| `dispute_messages` | `dispute_id` FK, `sender_user_id` FK, `body` TEXT, `created_at` | Balasan dalam dispute |
| `dispute_status_histories` | `dispute_id` FK, `from_status`, `to_status`, `actor_id`, `created_at` | Padanan `disputestatus_history` di ERD legacy |

#### `conversations`, `messages` *(Fase 2)*

| Tabel | Kolom inti | Catatan |
|---|---|---|
| `conversations` | `id` PK, `user_id` FK, `store_id` FK NULL, `admin_user_id` FK NULL, `last_message_at` | Admin dapat memulai percakapan (REQ-CMS-07) |
| `messages` | `id` PK, `conversation_id` FK, `sender_type` ENUM, `sender_id`, `body` TEXT, `read_at` TIMESTAMPTZ NULL | `read_at` menggerakkan indikator pesan baru (REQ-COM-01) |

> Padanan legacy: `message` + `messageline`, dengan relasi `sender` dan `receiver` terpisah di ERD.

#### `notifications`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `user_id` | BIGINT | FK → `users.id` | |
| `title` / `body` | TEXT | NOT NULL | Judul & pesan baku dari matriks REQ-NTF-04, 05 |
| `deeplink` | TEXT | NULL | |
| `read_at` | TIMESTAMPTZ | NULL | |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

> Tabel ini hanya diisi untuk notifikasi yang ditandai *Create Notif Page Entry* pada matriks dokumen (REQ-NTF-06) — tidak semua push notification membuat entry halaman notifikasi.

#### `notification_deliveries`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `channel` | ENUM | NOT NULL | `email` \| `whatsapp` \| `push` |
| `template_ref` | VARCHAR(100) | NOT NULL | Identitas template milik sendiri; Template ID Raggam tidak dipakai (§0.1) |
| `recipient_user_id` | BIGINT | FK → `users.id` | |
| `related_order_line_id` | BIGINT | FK → `order_lines.id`, NULL | |
| `idempotency_key` | VARCHAR(150) | UNIQUE, NOT NULL | **Mencegah cronjob harian mengirim pengingat ganda** |
| `status` | ENUM | NOT NULL | `queued` \| `sent` \| `failed` |
| `provider_response` | JSONB | NULL | |
| `created_at` | TIMESTAMPTZ | NOT NULL | |

> **Kenapa pengiriman notifikasi perlu dicatat dengan idempotency key?** Karena beberapa cronjob berjalan setiap jam atau setiap hari atas kriteria yang tetap benar sampai kondisinya berubah. `reminderDueDate` (REQ-CRN-05) akan menemukan orderline yang sama besok bila barang belum kembali. Tanpa jejak kirim, penyewa menerima pesan WhatsApp berulang — yang di WhatsApp Business API berarti biaya per pesan dan risiko pemblokiran nomor.
>
> **S2b landed `notification_deliveries` only**, scoped to the two flows that exist so far — `auth.email_verification` and `auth.password_reset` — via a real Resend adapter (falling back to a console/in-memory outbox adapter when no API key is configured) and a mock, logged-only WhatsApp adapter. `related_order_line_id` and the `notifications` (in-app entry) table above are **not yet built**: both depend on `order_lines`, which doesn't exist until S6, and REQ-NTF-04/05/06 (the *Create Notif Page Entry* matrix this table serves) are marked "keluar dari roadmap" (§1.5) at time of writing. Idempotency is enforced two ways, not one: `idempotency_key` UNIQUE at the DB layer (`findOrCreateDelivery`'s create-then-catch-`P2002` pattern) gates whether a send is enqueued at all, and — because BullMQ's delivery guarantee is at-least-once, not exactly-once, so a stalled/redelivered job can reach the worker a second time after the first already completed — the worker itself also checks `status = 'sent'` before calling the adapter again. A dev-only `GET /notifications/dev/outbox?to=` endpoint (excluded from the OpenAPI contract, 404s when `NODE_ENV=production` or when a real adapter is bound) replaces the S1 stopgap of returning verification/reset tokens directly in API responses — see the S2b Format Summary in `09-sprint-execution.md` for why.

#### `webhook_events`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `provider` | ENUM | NOT NULL | `xendit` \| `gosend` \| `deliveree` |
| `event_id` | VARCHAR(150) | NOT NULL | Identitas unik dari provider |
| `signature_valid` | BOOLEAN | NOT NULL | |
| `payload` | JSONB | NOT NULL | Disimpan **utuh** dan mentah |
| `processed_at` | TIMESTAMPTZ | NULL | |
| `processing_error` | TEXT | NULL | |
| | | UNIQUE(`provider`, `event_id`) | **Gerbang idempotensi seluruh webhook** (§2.5.4) |
| `received_at` | TIMESTAMPTZ | NOT NULL | |

### 2.2.9 Domain: Review

Dirancang mengikuti ** Opsi B (dua arah)** karena itu rekomendasinya. Bila Anda memilih Opsi A atau C, struktur ini **dipersempit tanpa migrasi** — cukup membatasi nilai `subject_type` yang diizinkan.

#### `reviews`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `id` | BIGSERIAL | PK | |
| `order_line_id` | BIGINT | FK → `order_lines.id` | **Sumber kebenaran bahwa transaksi benar-benar terjadi** |
| `author_user_id` | BIGINT | FK → `users.id` | Penulis |
| `author_role` | ENUM | NOT NULL | `renter` \| `vendor` — peran penulis **pada order ini** |
| `subject_type` | ENUM | NOT NULL | `item` \| `store` (**publik**) \| `user` (**visibilitas terbatas**, REQ-RVW-06). Review `subject_type = user` **tidak pernah ditulis** untuk order yang pernah `forfeited` — lihat REQ-RVW-03 |
| `subject_id` | BIGINT | NOT NULL | Id sesuai `subject_type` |
| `rating` | SMALLINT | NOT NULL | CHECK 1–5 |
| `comment` | TEXT | NULL | |
| `is_visible` | BOOLEAN | NOT NULL DEFAULT false | **Double-blind** — baru `true` saat kedua pihak menulis atau jendela berakhir |
| `revealed_at` | TIMESTAMPTZ | NULL | |
| `is_hidden_by_admin` | BOOLEAN | NOT NULL DEFAULT false | Moderasi (REQ-CMS-01) |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL | |
| | | UNIQUE(`order_line_id`, `author_user_id`, `subject_type`) | **Satu review per subjek per orderline** — mencegah spam rating |
| | | INDEX(`subject_type`, `subject_id`) WHERE `is_visible` AND NOT `is_hidden_by_admin` | Jalur baca halaman item & toko |

> **Kenapa `subject_type` + `subject_id` (polimorfik) dan bukan tiga tabel terpisah?** Karena ketiga jenis review punya bentuk data yang **identik** (rating, komentar, aturan visibilitas, moderasi) dan hanya berbeda pada apa yang ditunjuk. Tiga tabel berarti tiga kali logika double-blind, tiga kali logika moderasi, dan tiga jalur agregasi yang harus dijaga tetap sinkron. Konsekuensi yang diterima: relasi tidak dapat ditegakkan foreign key, sehingga integritasnya dijaga di lapisan aplikasi dan diuji eksplisit (TC-RVW).

> **Kenapa `order_line_id` dan bukan `order_id`?** Karena satu order dapat memuat barang dari beberapa toko. Review harus melekat pada **transaksi dengan satu vendor atas satu barang**, bukan pada keranjang belanja.

> **Kenapa order `forfeited` dikecualikan dari review, bukan sekadar diizinkan seperti biasa?** Karena sinyalnya sudah tercatat lewat `users.forfeit_count` (§2.2.1) — mencampurnya dengan penilaian subjektif lewat review akan menghukum dua kali untuk fakta yang sama, dan `forfeit_count` sudah cukup sebagai sinyal objektif tanpa unsur subjektivitas.

> **Kenapa `is_visible` default `false`?** Ini yang membuat double-blind bekerja. Tanpanya, pihak yang menulis belakangan akan membaca penilaian lawan lebih dulu dan membalas nadanya. Rating pun berubah dari informasi menjadi alat tawar-menawar — persoalan yang sudah lama diketahui pada platform dua sisi, dan alasan Airbnb menerapkan mekanisme serupa.

#### `review_reveal_jobs`

| Kolom | Tipe | Key | Catatan |
|---|---|---|---|
| `order_line_id` | BIGINT | PK, FK → `order_lines.id` | |
| `window_closes_at` | TIMESTAMPTZ | NOT NULL | Jendela double-blind (usul: 14 hari sejak `completed`) |
| `revealed` | BOOLEAN | NOT NULL DEFAULT false | |

> Job terjadwal membuka review yang jendelanya berakhir meski hanya satu pihak menulis. Tanpa ini, review dari pihak yang kooperatif tidak akan pernah tampil hanya karena pihak lain diam.

**Agregasi:** `items.rating_avg` / `rating_count`, padanannya di `stores`, dan **`users.rating_avg` / `rating_count`** (khusus untuk `subject_type = user`) diperbarui saat review menjadi `is_visible`. Keduanya **cache**, dengan rekonsiliasi terjadwal seperti `balance_cents` (§5.5). Nilai ini dipakai `AggregateRating` JSON-LD (§6.3) — salah satu penguat SEO paling nyata untuk halaman item.

### 2.2.10 Domain: Wishlist *(Fase 2)*

| Tabel | Kolom inti | Catatan |
|---|---|---|
| `wishlist_groups` | `id` PK, `user_id` FK, `name` | REQ-SRC-05 |
| `wishlists` | `id` PK, `wishlist_group_id` FK, `item_id` FK, UNIQUE(grup, item) | |

### 2.2.11 Ringkasan Pemetaan ERD Legacy → Skema Baru

| Tabel legacy (Appendix 6) | Tabel baru | Perubahan |
|---|---|---|
| `user` | `users` | + `identity_status`, `balance_cents`, `is_banned` |
| `identifiication` | `identifications` + `identification_documents` | Dipecah; typo diperbaiki |
| `dukcapil_request` | `dukcapil_requests` | + `trigger_source`; **adapter mock**, Fase 2 |
| `useraddress` | `user_addresses` | + partial unique index untuk primary |
| `user_bankinfo` | `user_bank_infos` | — |
| `devicetoken` | `device_tokens` | **Fase 2** — mobile keluar roadmap |
| `admin_user` | `admin_users` + `admin_module_permissions` | Izin dinormalisasi; on/off |
| `user_store` | `store_users` | + `role`; **basis otorisasi vendor** |
| `store` | `stores` | + counter pembatalan, `closed_reason` |
| `storehour` | `store_hours` | **+ `is_open_24h`** |
| — | **`store_holidays`** | **BARU** — hari libur bertanggal |
| — | **`store_delivery_settings`** | **BARU** — komponen tarif ongkir |
| — | **`store_delivery_zones`** | **BARU** — `biaya_zona` per range jarak |
| `city`, `district` | `cities`, `districts` | — |
| `category`, `subcategory` | `categories`, `subcategories` | Status active/inactive |
| `item`, `item_image` | `items`, `item_images` | **+ `item_value_cents`, `slug`, rating cache**; dimensi NOT NULL |
| `item_rentalprice` | `item_rental_prices` | + exclusion constraint anti-tumpang-tindih |
| `item_deliveryprice` | *(digantikan)* | Diganti dua tabel tingkat toko di atas |
| `unit` | *(dihapus)* | Digantikan penyimpanan satuan baku (gram, mm) |
| `cancellation_policy` | `cancellation_policies` | **+ nilai refund konkret** |
| `cart` | `carts` + `cart_items` | Dipecah header/detail |
| `order`, `orderline` | `orders`, `order_lines` | **+ `balance_used_cents`, deposit, hari libur, overdue** |
| `orderstatus_history` | `order_status_histories` | + `actor_type` |
| `orderperiod_history` | `order_period_histories` | + `reschedule_type` termasuk `overdue_negotiation` |
| — | `reschedule_requests` | **BARU** — memisahkan proses reschedule |
| — | `deliveries` | **BARU** — mendukung percobaan driver berulang |
| — | `insurance_policies` | **BARU** — idempotensi polis; **adapter mock** |
| — | **`item_reservations`** | **BARU** — inti anti-double-booking |
| `vendorwithdrawal`, `userwithdrawal` | `withdrawals` | Digabung, dibedakan `requester_type` |
| `*withdrawal_history` | `ledger_entries` | Digabung menjadi ledger tunggal |
| — | `deposit_splits` | **BARU** — REQ-FIN-06 |
| `promotion_code` dkk | `promotion_codes` dkk | Fase 3 |
| `dispute`, `disputestatus_history` | `disputes` + 3 tabel turunan | Dipecah |
| `message`, `messageline` | `conversations`, `messages` | Fase 2 |
| **`review`, `user_review`** | **`reviews` + `review_reveal_jobs`** | **Disatukan polimorfik + double-blind** |
| `wishlist`, `wishlistgroup` | `wishlists`, `wishlist_groups` | Fase 2 |
| `deliveree_fleet` | `deliveree_fleets` | Fase 2 |
| — | `webhook_events`, `notification_deliveries` | **BARU** — idempotensi |

## 2.3 Order State Machine

### 2.3.1 Daftar status

| Status | Arti | Sumber |
|---|---|---|
| `awaitingPayment` | Order dibuat, pembayaran belum tuntas | hal. 21 |
| `pendingVerification` | Sudah dibayar, renter belum lolos ID Verification | hal. 21 |
| `awaitingConfirmation` | Menunggu vendor mengonfirmasi. **Dilewati semua booking type** (REQ-ORD-24) | hal. 21, |
| `awaitingReschedulePayment` | Renter mengajukan reschedule, menunggu pembayaran selisih | hal. 55 |
| `rescheduled` | Reschedule dibayar, menunggu konfirmasi vendor | hal. 20 |
| `waitingForPickup` | Dikonfirmasi, jalur store pickup | hal. 19–20 |
| `waitingForDelivery` | Dikonfirmasi, jalur pengiriman | hal. 19–20 |
| `outForDelivery` | Barang dalam perjalanan | hal. 20 |
| `renting` | Barang di tangan renter | hal. 26 |
| **`overdueNegotiation`** | Lewat tanggal kembali; menunggu keputusan renter atas mundur 24 jam | REQ-ORD-20, 21 |
| `returned` | Renter menyatakan barang dikembalikan; **fase inspeksi vendor** | hal. 26, |
| `dispute` | Vendor melaporkan kerusakan | hal. 26 |
| `completed` | Selesai | hal. 26 |
| `cancelled` | Dibatalkan sebelum barang berpindah tangan | hal. 27 |
| `declined` | Ditolak vendor | hal. 22 |
| **`forfeited`** | Renter menolak negosiasi, melebihi 2× percobaan, atau dana tidak cukup menutup `overdue_charge` — wanprestasi. **Bertransisi ke `dispute`**, lalu Admin menutup ke `completed` | ✅ |

> **Kenapa `forfeited` menjadi status tersendiri, bukan memakai `cancelled`?** Karena di seluruh bagian sistem, `cancelled` berarti **tidak ada barang yang berpindah tangan** — reservasi dilepas, deposit kembali penuh, `outstanding_quantity` tidak tersentuh. Menempatkan kasus "renter memegang barang dan menolak mengembalikan" ke dalam `cancelled` akan memicu seluruh efek samping itu secara keliru: deposit dikembalikan kepada pihak yang sedang menahan barang, dan stok dicatat seolah sudah kembali ke gudang.
>
> **Mekanismenya kini final dan direkonsiliasi penuh di ** — kaskade penagihan, dispute otomatis, **tanpa** logika stok khusus, dan tiga jalur keluar ke `completed`.

### 2.3.2 Diagram transisi

```mermaid
stateDiagram-v2
 [*] --> awaitingPayment

 awaitingPayment --> pendingVerification: bayar sukses, ID belum terverifikasi
 awaitingPayment --> awaitingConfirmation: bayar sukses, ID terverifikasi
 awaitingPayment --> cancelled: > 2 jam (sistem)

 pendingVerification --> awaitingConfirmation: admin verifikasi ID
 pendingVerification --> cancelled: > 24 jam (sistem)

 awaitingConfirmation --> waitingForPickup: vendor konfirmasi (store pickup)
 awaitingConfirmation --> waitingForDelivery: vendor konfirmasi (delivery)
 awaitingConfirmation --> declined: vendor tolak
 awaitingConfirmation --> cancelled: renter batal (sebelum/setelah cutoff) / sistem timeout
 awaitingConfirmation --> awaitingReschedulePayment: renter ajukan reschedule

 awaitingReschedulePayment --> rescheduled: bayar selisih sukses
 awaitingReschedulePayment --> awaitingConfirmation: renter batalkan reschedule
 rescheduled --> awaitingConfirmation: vendor konfirmasi reschedule

 waitingForPickup --> renting: vendor Start Rental + renter konfirmasi ambil
 waitingForPickup --> cancelled: timeout per booking type (sistem)

 waitingForDelivery --> outForDelivery: vendor Out For Delivery / webhook kurir
 waitingForDelivery --> cancelled: timeout per booking type (sistem)

 outForDelivery --> renting: renter konfirmasi terima
 outForDelivery --> renting: > 24 jam tanpa update (sistem)

 renting --> awaitingReschedulePayment: renter perpanjang/perpendek
 renting --> returned: renter tekan Return
 renting --> overdueNegotiation: lewat tanggal kembali, Return belum ditekan (sistem)

 overdueNegotiation --> renting: renter setuju + penagihan cukup (deposit/saldo)
 overdueNegotiation --> forfeited: renter menolak / 2x negosiasi habis / dana tidak cukup

 returned --> dispute: vendor laporkan kerusakan
 returned --> completed: vendor Inspect & Finish
 returned --> completed: > 48 jam tanpa Inspect & Finish (sistem)
 dispute --> returned: masalah selesai (hanya dispute_origin=damage)

 forfeited --> completed: (a) vendor tandai selesai - kekeluargaan
 forfeited --> completed: (b) renter bayar denda
 forfeited --> dispute: (c) cron 2 hari - dispute_origin=forfeit
 dispute --> completed: deposit otomatis ke vendor

 completed --> [*]
 cancelled --> [*]
 declined --> [*]
```

> **Ambang 48 jam warisan legacy (REQ-ORD-16) dipindahkan, bukan dihapus** — kini melekat pada `returned → completed` (kelalaian vendor menginspeksi), bukan pada `renting → completed` langsung. `renting` yang lewat tanggal **tanpa** renter menekan Return **selalu** menuju `overdueNegotiation`, tidak pernah langsung `completed`. Ini menutup (Opsi C) — memisahkan kelalaian vendor dari kelalaian/wanprestasi renter, dua situasi yang kini ditangani status berbeda dengan konsekuensi yang tepat untuk masing-masing.
>
> Ketiga pemicu keluar `forfeited` **bercabang menurut siapa yang bertindak**: jalur **(a)** vendor berdamai dan **(b)** renter membayar denda menuju **`completed` langsung** — ada pihak yang bertindak, tidak ada yang perlu disengketakan. Jalur **(c)** cron menuju **`dispute` dengan `dispute_origin = 'forfeit'`** — tidak ada yang bertindak, sehingga perlu jejak sengketa.
>
> `dispute` berasal-`forfeit` **ditutup otomatis**: deposit dialokasikan penuh ke vendor (`deposit_forfeit_to_vendor`) lalu order → `completed`, tanpa menunggu Admin. Rekamannya tetap ada di Resolution Center sebagai jejak audit dan titik koreksi (Fase 2). Dengan begitu alur `forfeited` **tidak lagi bergantung pada modul Deposit Split**.
>
> **`dispute → returned` hanya sah untuk `dispute_origin = 'damage'`**. Pada asal `forfeit`, transisi itu ditolak guard — mencegah rantai pengurangan stok ganda yang temukan.
>
>

### 2.3.3 Efek samping per transisi

Setiap transisi memicu efek yang **wajib berada dalam satu transaksi database** dengan perubahan status itu sendiri.

| Transisi | Efek samping wajib |
|---|---|
| `→ awaitingPayment` | Buat `item_reservations` state `held`, `expires_at` = +2 jam. Bila saldo dipakai, catat `balance_payment` |
| `awaitingPayment → cancelled` | Reservasi → `released`; naikkan `system_cancel_count`; kembalikan saldo yang sempat terpakai |
| `awaitingPayment → pendingVerification/awaitingConfirmation` | Reservasi tetap `held`, `expires_at` dikosongkan; catat ledger pembayaran + `deposit_hold` |
| `pendingVerification → cancelled` | Reservasi → `released`; naikkan `system_cancel_count`; refund penuh |
| `awaitingConfirmation → declined` | Reservasi → `released`; **naikkan `vendor_cancel_count`**; refund **100%** ke saldo renter. Tidak ada lagi evaluasi ambang — REQ-FEE-05 dicabut |
| `awaitingConfirmation → cancelled` (renter, sebelum cutoff) | Reservasi → `released`; refund = sewa × `refund_percentage_before_cutoff` + **deposit 100%** + **ongkir 100%**, service fee **tidak** dikembalikan (REQ-CNL-06/07/08/09); naikkan `orders.cancellation_counter`; `cancelled_by = user` |
| **`awaitingConfirmation → cancelled` (renter, setelah cutoff / `no_cancellation`)** | Reservasi → `released`; refund sewa **0%**, deposit & ongkir tetap 100%; `cancelled_by = user`, **tidak** membebani cancel counter vendor/sistem (REQ-CNL-10) |
| `awaitingConfirmation → cancelled` (sistem) | Idem jalur sebelum-cutoff, tetapi menaikkan `system_cancel_count` |
| `awaitingConfirmation → waitingFor*` | Reservasi tetap `held`; kirim notifikasi konfirmasi |
| `waitingFor* → cancelled` | Reservasi → `released`; naikkan `system_cancel_count` |
| `→ renting` | Reservasi → `active`; **`outstanding_quantity += quantity`**; panggil `InsuranceProvider` bila `operator_included = false` — **adapter MVP mencatat `insurance_policies` status `skipped`** (port aktif sejak S8); jadwalkan rilis dana vendor +24 jam |
| `renting → overdueNegotiation` | Kirim email + WA (REQ-ORD-20); **notifikasi antrean tingkat PERINGATAN** ke renter berikutnya bila ada (titik kirim pertama); reservasi tetap `active`; **`outstanding_quantity` tidak berubah** |
| **`overdueNegotiation → renting`** | Kaskade penagihan `overdue_charge`: (1) debit `deposit_holding` sampai maksimal tersedia, (2) sisa debit dari `balance_cents` **sampai lantai Rp 0** (tidak melewati nol pada jalur ini). Bila cukup: perluas `period` reservasi +24 jam, catat `order_period_histories` tipe `overdue_negotiation`, naikkan `overdue_negotiation_count` (maks 2). Bila **tidak cukup** → transisi batal, order langsung ke `forfeited` (baris berikut) |
| **`overdueNegotiation → forfeited`** | Dipicu oleh: renter menolak, 2× negosiasi habis, atau dana tidak cukup. **Reservasi → `released`** — sejak titik ini `lost_quantity` yang menahan unit, bukan reservasi. **`outstanding_quantity -= quantity`** dan **`items.lost_quantity += quantity`**; `items.quantity` tidak disentuh. Naikkan `users.forfeit_count`. Kirim **notifikasi antrean tingkat FINAL** (titik kirim kedua dan terakhir) |
| **`forfeited → completed`** (a) | Vendor menandai selesai secara kekeluargaan — tanpa denda tambahan. **Deposit → renter** (`deposit_release_to_user`). Reservasi, `outstanding_quantity`, dan `lost_quantity` sudah ditangani saat masuk `forfeited` |
| **`forfeited → completed`** (b) | Renter membayar denda tertunggak; denda masuk `vendor_balance` dikurangi service fee, potongan ke `platform_revenue`. **Deposit → vendor** (`deposit_forfeit_to_vendor`) — barang tetap tidak kembali, sehingga melunasi denda tidak mengembalikan jaminan. Catat `uncovered_loss` bila `item_value` > deposit |
| **`forfeited → dispute`** (c) | Cron 2 hari (REQ-CRN-15) tanpa penyelesaian (a)/(b). Set **`dispute_origin = 'forfeit'`**. Denda = tertunggak + tarif 2 hari, dibebankan ke `balance_cents` (**boleh negatif**). **TIDAK** mengirim notifikasi antrean — sudah dikirim pada titik final saat masuk `forfeited` |
| **`dispute → completed`** (`dispute_origin = 'forfeit'`) | **Otomatis, tanpa menunggu Admin.Deposit → vendor** penuh (`deposit_forfeit_to_vendor`, tanpa potongan service fee — ini ganti rugi, bukan pendapatan sewa). Catat `uncovered_loss` bila `item_value` > deposit. **Efek samping baku `* → completed` tidak berlaku**: reservasi, `outstanding_quantity`, dan `lost_quantity` sudah ditangani saat masuk `forfeited`. Rekaman dispute tersimpan untuk audit & koreksi Admin (Fase 2) |
| **`* → completed`** — efek samping baku | Reservasi → `released`; **`outstanding_quantity -= quantity`**; buka jendela review (§2.2.9). **Disposisi deposit ditentukan aturan eksplisit per jalur** (§2.3.4), bukan diturunkan dari riwayat status. Baku ini berlaku pada jalur `returned → completed`; jalur berasal-`forfeited` sudah menangani reservasi dan stoknya saat masuk `forfeited` |
| **`returned → completed`** (manual atau auto 48 jam) | Efek samping baku `* → completed` di atas. Jalur otomatis dipicu bila vendor tidak menekan Inspect & Finish dalam 48 jam sejak `returned` (REQ-ORD-16 dipindahkan) |
| `returned → dispute` | Set **`dispute_origin = 'damage'`**. **Tahan** penyelesaian deposit; notifikasi renter berikutnya yang mengantre (REQ-ORD-29) |
| `dispute → returned` | Guard: **hanya sah bila `dispute_origin = 'damage'`**. Deposit tetap tertahan sampai Admin memutuskan pembagian |
| `* → *` (admin override) | Catat di `order_status_histories` dengan `actor_type = admin` dan alasan wajib |

### 2.3.4 Disposisi deposit — aturan eksplisit per jalur

Deposit **tidak** ditentukan dengan menurunkan predikat dari riwayat status. Ia adalah **aturan eksplisit di `OrderStateMachine`**, karena setiap jalur penutupan punya alasan berbeda dan menyimpulkannya dari riwayat menghasilkan hasil yang keliru pada separuh kasus.

| Jalur penutupan | Deposit ke | Alasan |
|---|---|---|
| `returned → completed` (normal, tanpa dispute) | **Renter** | Barang kembali utuh; jaminan tidak lagi diperlukan |
| `dispute(origin=damage) → completed` | **Dibagi Admin** | Ada kerusakan yang perlu dinilai (REQ-FIN-06) |
| `forfeited → completed` **(a)** vendor berdamai | **Renter** | Vendor menyatakan tidak ada tuntutan |
| `forfeited → completed` **(b)** renter bayar denda | **Vendor** | Barang **tetap tidak kembali** — melunasi denda keterlambatan bukan mengembalikan barang |
| `dispute(origin=forfeit) → completed` **(c)** cron | **Vendor** | Wanprestasi tanpa penyelesaian dari pihak mana pun |
| `* → cancelled` sebelum serah-terima | **Renter**, 100% | Barang belum pernah berpindah tangan (REQ-CNL-07) |

> **Kenapa jalur (b) memberi deposit ke vendor, bukan renter?** Karena tanpa aturan ini, membayar denda keterlambatan yang kecil menjadi cara termurah bagi renter untuk menyelamatkan deposit yang jauh lebih besar — sementara barangnya sendiri tidak pernah kembali. Denda menutup keterlambatan; deposit menutup kehilangan. Keduanya kewajiban berbeda dan tidak saling menggantikan.

**Pencatatan kerugian yang tidak tertutup.** Pada jalur (b) dan (c), deposit umumnya **lebih kecil** dari kerugian sesungguhnya — deposit adalah 20% dari `item_value` (§1.2.21 F), sementara barang yang hilang bernilai penuh. Selisihnya dicatat sebagai entri memo:

```
uncovered_loss = item_value_snapshot_cents − deposit_cents
```

Dicatat di `ledger_entries` dengan `entry_type = 'uncovered_loss'` dan `account_type = 'vendor_balance'`, **ditandai sebagai entri memo** (`is_memo = true`). Entri memo **tidak ikut dalam perhitungan saldo maupun rekonsiliasi** — ia hanya memberi vendor angka kerugian yang dapat dilaporkan dan dipakai di luar platform. **Tidak ada mekanisme penagihan** terhadap renter atas selisih ini.

> **Kenapa memo dan bukan entri ledger biasa?** Karena ledger menganut pencatatan berpasangan: setiap kredit menuntut debit yang sepadan. `uncovered_loss` tidak memindahkan uang mana pun — tidak ada yang membayarnya. Mencatatnya sebagai entri biasa akan mengkredit vendor dengan uang yang tidak ada dan merusak rekonsiliasi harian (§5.5). Penanda `is_memo` menjaga fungsi pelaporannya tanpa menyentuh kebenaran saldo.

> **Kenapa efek samping harus satu transaksi dengan perubahan status?** Karena bila status berubah menjadi `renting` tetapi penambahan `outstanding_quantity` gagal, vendor melihat barang seolah masih di gudang padahal sudah keluar. Dan bila reservasi gagal dilepas saat pembatalan, item terkunci untuk tanggal itu tanpa order yang menjelaskan kenapa.
>
> **Efek samping yang menyentuh sistem luar** — kirim email/WA, buat polis asuransi, panggil kurir — **tidak boleh** ikut dalam transaksi. Keduanya dijadwalkan sebagai **BullMQ job setelah commit**, dengan idempotency key. Alasannya: transaksi database yang menunggu HTTP call pihak ketiga akan menahan kunci baris selama itu, dan pada jalur checkout yang mengunci `items` (§2.5.1) hal itu langsung menjadi antrean panjang.

## 2.4 API Endpoints

**Konvensi:**
- REST di `/api/v1/*`, NestJS + Fastify, JWT Bearer. Dokumentasi OpenAPI otomatis (`@nestjs/swagger`).
- Error mengikuti standar HTTP sesuai konteks (REQ-ERR-01), dengan bentuk konsisten: `{ "statusCode": 409, "error": "AVAILABILITY_CONFLICT", "message": "...", "details": {...} }`.
- Seluruh endpoint mutasi menerima header `Idempotency-Key`.
- Endpoint yang berubah ditandai tebal.

### 2.4.1 Autentikasi & Akun

| Metode | Path | Input | Output |
|---|---|---|---|
| POST | `/auth/register` | `email`, `password`, `full_name`, `phone_number` | `user_id` |
| POST | `/auth/otp/request` | `phone_number` | `expires_at` (+ `demo_code` pada mode demo) |
| POST | `/auth/otp/verify` | `phone_number`, `otp_code` | `verified` |
| POST | `/auth/login` | `email`, `password` | `access_token`, `refresh_token` |
| POST | `/auth/refresh` | `refresh_token` | Token baru |
| POST | `/auth/email/verify` | `token` | `verified` |
| POST | `/auth/password/forgot` · `/reset` | `email` · `token`+`new_password` | — |
| POST | `/auth/logout` | `refresh_token` | — (mencabut seluruh family) |
| GET | `/me` | — | Profil + `identity_status` + `balance_cents` |
| **PATCH** | **`/me`** | `full_name` | Profil terbaru |

> **`PATCH /me` ditambahkan S1.** Tidak ada di daftar awal, tetapi `renter/profile.html` punya tombol "Simpan Perubahan" dan §9.5 menuntut Toast "Profil disimpan" — keduanya butuh endpoint. Cakupannya sengaja **hanya `full_name`**: email dan telepon adalah kontak terverifikasi yang mengubahnya memicu verifikasi ulang (REQ-AUTH-02), sehingga keduanya punya alurnya sendiri dan ditolak di sini.
>
> **`POST /auth/logout` ditambahkan S1** — sidebar punya tautan "Keluar", dan tanpa endpoint ini keluar hanya melupakan token di peramban sementara refresh token-nya tetap sah 30 hari.

### 2.4.2 Identitas, Alamat & Bank

| Metode | Path | Catatan |
|---|---|---|
| POST/GET | `/me/identifications` | Kirim/lihat pengajuan. **Divalidasi sebagai satu himpunan utuh** — 3 dokumen adalah unit yang ditinjau admin, dan pengajuan separuh akan tampak siap ditinjau padahal buktinya kurang. `GET` sengaja **tidak** mengembalikan URL dokumen (lihat §2.4.11) |
| **POST** | **`/me/identifications/documents`** | **Ditambahkan S2** — unggah **satu** berkas, mengembalikan kunci objeknya. Terpisah dari `POST /me/identifications` karena peramban tidak dapat mengirim tiga berkas + isian form sebagai satu permintaan atomik. Kunci yang dikirim balik saat submit **diperiksa berada di bawah prefiks milik pemanggil sendiri** — kunci hanyalah string, dan tanpa pemeriksaan itu seseorang dapat melampirkan dokumen identitas milik orang lain ke pengajuannya |
| GET/POST/PATCH/DELETE | `/me/addresses` | Partial-unique menjamin satu primary |
| GET/POST | `/me/bank-infos` | Wajib sebelum withdraw |
| GET | `/regions/cities` · `/regions/districts?cityId=` | **Ditambahkan S1** — data referensi untuk kaskade kota → kecamatan pada form alamat (REQ-ADDR-07). Publik: guest pun mengisi alamat (REQ-CART-05) |

### 2.4.3 Katalog, Ketersediaan & Harga

| Metode | Path | Input | Output |
|---|---|---|---|
| GET | `/items` | `q`, `city_id`, `district_id`, `category_id`, `start_at`, `end_at`, `page` | Daftar + harga terendah + rating |
| GET | `/items/{slug}` | — | Detail + tarif berjenjang + policy + opsi kirim + review |
| GET | `/items/{id}/availability` | `start_at`, `end_at`, `quantity` | `available`, `available_quantity`, `conflicting_periods[]` |
| GET | `/items/{id}/calendar` | `from`, `to` | Ketersediaan per tanggal + **hari libur vendor** (REQ-ORD-26) |
| POST | `/items/{id}/price-quote` | `start_at`, `end_at`, `quantity`, `delivery_method`, `address_id` | Rincian: `rent`, `service_fee`, `delivery` (+ `delivery_breakdown`), `deposit`, `free_holiday_days`, `total` |
| GET | `/items/{id}/reviews` | `page` | Review `is_visible` |

> **Kenapa `price-quote` menjadi POST, bukan GET?** Karena inputnya kini majemuk dan mencakup alamat tujuan untuk formula ongkir (REQ-DLV-12). Memaksanya menjadi query string membuat URL panjang dan sulit di-cache dengan benar. Ia juga bukan operasi yang boleh di-cache CDN — hasilnya bergantung pada ketersediaan saat itu.

> **Kenapa `/calendar` terpisah dari `/availability`?** Keduanya menjawab pertanyaan berbeda. `/availability` menjawab "boleh tidak saya pesan rentang ini" — satu jawaban ya/tidak untuk checkout. `/calendar` menjawab "tanggal mana saja yang bisa saya pilih" — data untuk menggambar date picker, termasuk hari libur vendor yang perlu diberi peringatan.

### 2.4.4 Cart & Checkout

| Metode | Path | Input | Output |
|---|---|---|---|
| GET | `/cart` | — | Isi cart dikelompokkan per toko |
| POST | `/cart/items` | `item_id`, `quantity`, `rental_start_at`, `rental_end_at`, `delivery_method`, `delivery_address_id` | `cart_item_id` + peringatan hari libur |
| PATCH/DELETE | `/cart/items/{id}` | — | — |
| POST | `/checkout` | `payment_method`, `use_balance_cents`, `holiday_warning_ack` | `order_number`, `payment_url`/`payment_token`, `amount_payable` |
| GET | `/payment-methods` | — | Semua metode aktif di Xendit sandbox (REQ-INT-14) |

> `POST /checkout` adalah **operasi paling kritis di sistem**. Ia memvalidasi ketersediaan, membekukan seluruh snapshot, membuat reservasi, menghitung harga & ongkir, mendebit saldo, dan membuat transaksi Xendit — dalam satu transaksi database dengan penguncian §2.5.1.

### 2.4.5 Order — sisi Renter

| Metode | Path | Catatan |
|---|---|---|
| GET | `/orders` · `/orders/{orderNumber}` | Daftar & detail + riwayat status |
| POST | `/orders/{orderNumber}/pay` | Lanjutkan pembayaran tertunda |
| POST | `/order-lines/{id}/cancel` | Tunduk cancellation policy |
| POST | `/order-lines/{id}/confirm-received` | → `renting` |
| POST | `/order-lines/{id}/return` | → `returned` |
| POST | `/order-lines/{id}/reschedule` | Harga dari sewa pertama (REQ-RES-06) |
| DELETE | `/reschedules/{id}` | Batalkan selama belum bayar |
| **POST** | **`/order-lines/{id}/overdue-response`** | `accept: boolean` — REQ-ORD-21. Menolak → `forfeited`; menyetujui → jalankan kaskade penagihan (REQ-ORD-32); dana tidak cukup → `forfeited` juga (REQ-ORD-31) |
| **POST** | **`/order-lines/{id}/pay-forfeit-fine`** | Renter membayar denda tertunggak — jalur (b). → **`forfeited → completed` langsung**|
| **POST** | **`/order-lines/{id}/queue-response`** | `wait` \| `cancel` — REQ-ORD-29/30 |
| **POST** | **`/order-lines/{id}/reviews`** | `subject_type`, `rating`, `comment`. Ditolak bila order pernah `forfeited` (REQ-RVW-03) |

### 2.4.6 Order — sisi Vendor

| Metode | Path | Catatan |
|---|---|---|
| GET | `/vendor/orders` | Order masuk per toko |
| POST | `/vendor/order-lines/{id}/confirm` | Body menerima `risk_acknowledged: boolean`. Wajib `true` bila `forfeit_rate` renter > 0 (REQ-RVW-07); pilihan dicatat di `order_status_histories`. Berlaku semua booking type (REQ-ORD-24) |
| **GET** | **`/vendor/order-lines/{id}/renter-risk`** | `forfeit_rate`, `rating_avg`, `is_new_renter`, `warning_threshold` — hanya untuk vendor dengan order aktif/tertunda dari renter tsb (REQ-RVW-06). Ambang dibaca dari `platform_settings` |
| POST | `/vendor/order-lines/{id}/decline` | Menaikkan cancel counter |
| POST | `/vendor/order-lines/{id}/start-rental` | Store pickup |
| POST | `/vendor/order-lines/{id}/out-for-delivery` | `driver_name`, `driver_phone` |
| POST | `/vendor/order-lines/{id}/inspect-finish` | → `completed` |
| **POST** | **`/vendor/order-lines/{id}/mark-forfeit-resolved`** | Vendor menandai selesai secara kekeluargaan — jalur (a), tanpa denda. → **`forfeited → completed` langsung** |
| POST | `/vendor/reschedules/{id}/confirm` | — |
| **POST** | **`/vendor/order-lines/{id}/reviews`** | Review renter, **hanya bila order tidak pernah `forfeited`** |

### 2.4.7 Vendor — Toko & Item

| Metode | Path | Catatan |
|---|---|---|
| POST/PATCH | `/vendor/stores` · `/{id}` | Buka toko wajib terverifikasi |
| PUT | `/vendor/stores/{id}/hours` | Termasuk `is_open_24h` per hari |
| GET/POST/DELETE | `/vendor/stores/{id}/holidays` | Kalender hari libur (REQ-ADDR-09) |
| PUT | `/vendor/stores/{id}/delivery-settings` | `weight_rate`, `size_rate`, `size_metric` |
| PUT | `/vendor/stores/{id}/delivery-zones` | Zona per range jarak |
| POST/PATCH | `/vendor/items` · `/{id}` | Payload wizard Step 1–4 |
| POST | `/vendor/items/{id}/publish` | Gagal dengan alasan spesifik per kondisi REQ-ITEM-15 |
| PUT | `/vendor/items/{id}/rental-prices` | Tarif berjenjang |
| **PATCH** | **`/vendor/items/{id}/lost-quantity`** | Vendor mengakui unit hilang permanen: menurunkan `lost_quantity` **dan** `quantity` bersamaan (REQ-ORD-39) |
| GET | `/vendor/items/{id}/calendar` | Kalender ketersediaan |

### 2.4.8 Keuangan

| Metode | Path | Catatan |
|---|---|---|
| GET | `/me/balance` | `balance_cents`, `can_withdraw` (**false bila `balance_cents <= 0`**, REQ-FIN-18), `usable_for_checkout` (**0 bila negatif**), `debt_cents`, dan daftar saldo toko yang dimiliki untuk keperluan set-off |
| **POST** | **`/me/balance/offset`** | `store_id`, `amount_cents` → set-off manual saldo toko ke utang renter. Divalidasi: toko milik sendiri, ≤ saldo toko, ≤ nilai utang (REQ-FIN-19) |
| GET | `/me/transactions` | Ledger renter |
| POST | `/me/withdrawals` | Wajib bank info |
| GET | `/vendor/stores/{id}/transactions` · `/withdrawals` | Sisi vendor |

### 2.4.9 Dispute

| Metode | Path | Catatan |
|---|---|---|
| POST/GET/PATCH | `/disputes` · `/{id}` | Hanya pembuat yang boleh mengedit |
| POST | `/disputes/{id}/messages` · `/close` · `/escalate` | REQ-COM-07 |

### 2.4.10 Webhook

| Metode | Path | Catatan |
|---|---|---|
| POST | `/webhooks/xendit` | Verifikasi token callback |
| POST | `/webhooks/courier/{provider}` | Fase 2 |

> Pola identik untuk semua: verifikasi signature → simpan mentah ke `webhook_events` → balas **200 segera** → proses asinkron lewat BullMQ. Membalas 200 sebelum memproses adalah keharusan: provider melakukan retry bila respons lambat, dan retry yang menumpuk pada proses yang belum selesai adalah sumber klasik pembayaran tercatat ganda.

### 2.4.11 CMS

Seluruh route `/admin/*` wajib membawa `@RequireModule(...)`. Guard menolak route yang tidak membawanya — **default deny**, sehingga lupa mendeklarasikan modul mengunci route, bukan membukanya — dan test arsitektur TC-SEC-14 menggagalkan build bila ada yang terlewat.

| Metode | Path | Modul |
|---|---|---|
| **POST** | **`/admin/auth/login` · `/refresh` · `/logout`** · **GET `/admin/auth/me`** | **Ditambahkan S2** — permukaan autentikasi admin; satu-satunya route `/admin/*` tanpa `@RequireModule`, karena admin belum memegang izin apa pun sebelum ia masuk |
| **GET** | **`/admin/dashboard`** | Dashboard — **ditambahkan S2** |
| **GET** | **`/admin/identifications`** | ID Verification — **ditambahkan S2**; antrean tinjauan, default `status=pending` |
| GET/PATCH | `/admin/identifications/{id}` | ID Verification. **Satu-satunya endpoint di seluruh sistem yang mengembalikan URL dokumen KYC** — signed, berumur 5 menit, dibuat ulang tiap permintaan |
| GET/PATCH | `/admin/orders/{id}` | Order Management — override |
| CRUD | `/admin/categories` | Item Category (active/inactive) |
| GET/PATCH | `/admin/withdrawals/{id}` | Approve, mark paid |
| CRUD | `/admin/admin-users` | Access Control |
| PATCH | `/admin/reviews/{id}/hide` | Moderasi review |
| ~~POST~~ | ~~`/admin/stores/{id}/reopen`~~ | **DIHAPUS** — tidak ada lagi toko yang ditutup otomatis |
| POST | `/admin/jobs/{jobName}/retry` | Re-trigger job gagal (REQ-CMS-02) |
| **PATCH** | **`/admin/items/{id}/approve-value`** | `item_value_status: pending_admin_review → approved` |
| **GET/PATCH** | **`/admin/platform-settings`** | Menyunting ambang kebijakan, mis. `forfeit_rate_warning_threshold`; tercatat `updated_by_admin_id` |
| **GET/PATCH** | **`/admin/disputes/{id}`** | Termasuk dispute `raised_by_type = system` dari `forfeited`, ditampilkan di Resolution Center walau auto-close |

### 2.4.12 Pemetaan Error

43 error Appendix 5 tetap dipakai sebagai **katalog kasus kegagalan**, tetapi kode HTTP dinormalisasi ke semantik yang benar:

| Kasus | Legacy | **Baru** | Alasan |
|---|---|---|---|
| Email sudah terdaftar | 404 | **409 Conflict** | Konflik sumber daya, bukan tidak ditemukan |
| Nomor telepon sudah dipakai | 400 | **409 Conflict** | Idem |
| SKU duplikat dalam toko | 400 | **409 Conflict** | Idem |
| Nama toko sudah dipakai | 400 | **409 Conflict** | Idem |
| **Ketersediaan bentrok** | — | **409 Conflict** | Kasus baru dari; wajib dibedakan dari validasi biasa agar frontend dapat menampilkan alternatif tanggal |
| Menyewa barang sendiri | 400 | **422 Unprocessable** | Input valid, aturan bisnis menolak |
| Total cart di bawah minimum promo | 400 | **422 Unprocessable** | Idem |
| Toko belum terverifikasi | 400 | **403 Forbidden** | Otorisasi, bukan validasi |
| Token reset tidak valid/kedaluwarsa | 400 | **401 Unauthorized** | — |
| Sesi berakhir | 401 | **401** | Tetap |
| `user_id` tidak cocok | 403 | **403** | Tetap |
| Kegagalan pihak ketiga | 400 | **502 Bad Gateway** | Kegagalan hulu, bukan kesalahan klien — penting agar retry otomatis tahu ini layak diulang |
| Kegagalan server internal | 400 | **500** | — |

## 2.5 Constraint Teknis yang Wajib Dijaga

### 2.5.1 Anti-double-booking

**Masalahnya.** Dua renter membuka item yang sama, keduanya melihat "tersedia", keduanya menekan checkout dalam selang milidetik. Pemeriksaan `SELECT` lalu `INSERT` akan meloloskan keduanya, karena masing-masing membaca kondisi sebelum lawannya menulis.

**Aturan bisnis:** ketersediaan berbasis kalender. Jika pada suatu tanggal masih ada unit tersisa, renter lain **tetap boleh** menyewa pada tanggal itu.

**Mekanisme:**

1. **Kunci baris item, bukan tabel reservasi.** Dalam transaksi checkout: `SELECT... FROM items WHERE id = $1 FOR UPDATE`. Seluruh pemeriksaan untuk satu item berjalan berurutan, sementara item lain tetap paralel.
2. **Hitung pemakaian puncak dalam rentang, di dalam kunci:**
 ```sql
 SELECT COALESCE(SUM(quantity), 0) AS used
 FROM item_reservations
 WHERE item_id = $1
 AND state IN ('held','active')
 AND period && tstzrange($2, $3, '[)');
 ```
3. **Bandingkan dengan kapasitas efektif** (**Opsi B + Opsi C**), lalu `INSERT` reservasi — semuanya dalam transaksi yang sama:
 ```sql
 kapasitas_efektif =
 items.quantity
 − items.lost_quantity --: unit yang tidak pernah kembali
 − (SELECT COALESCE(SUM(r.quantity), 0) --: unit keluar melewati jadwal
 FROM item_reservations r
 JOIN order_lines ol ON ol.id = r.order_line_id
 WHERE r.item_id = $1
 AND r.state = 'active'
 AND upper(r.period) <= now
 AND ( ol.status IN ('overdueNegotiation', 'forfeited')
 OR (ol.status = 'dispute' AND ol.dispute_origin = 'forfeit') ))
 ```
 > **Kenapa bukan `outstanding_quantity` mentah?** Karena `outstanding_quantity` > 0 selama **setiap** penyewaan berjalan, sehingga menguranginya akan menolak pemesanan maju yang sah — item berkuantitas 1 yang sedang disewa menjadi tidak dapat dipesan untuk tanggal apa pun setelah barang kembali. Yang benar-benar perlu dikurangi hanyalah unit yang **keluar melewati jadwalnya**, dan itulah yang subquery di atas saring lewat `upper(r.period) <= now`.
 >
 > **Ketiga keadaan wajib dicakup.** `dispute` berasal-`forfeit` **tidak boleh terlewat**: sejak Opsi C, sebagian order wanprestasi mengalir ke `dispute` lewat jalur cron. Bila subquery hanya memeriksa `overdueNegotiation` dan `forfeited`, unit yang sedang di `dispute` berasal-`forfeit` akan **kembali terhitung tersedia** — persis celah yang keputusan ini tutup. Inilah alasan `dispute_origin` menjadi **prasyarat rumus ini**, bukan sekadar penjaga transisi.
 >
 > **Serah-terima antar mekanisme — tidak ada penghitungan ganda.** Reservasi **dilepas saat masuk `forfeited`** (§2.3.3), sehingga sejak titik itu unit tidak lagi cocok dengan `r.state = 'active'` dan hanya `lost_quantity` yang menahannya:
 >
 > | Fase | Yang menahan unit |
 > |---|---|
 > | `renting` dalam masa sewa | Reservasi (periode belum lewat) — **tidak** mengurangi kapasitas tanggal lain |
 > | `overdueNegotiation` | **Subquery** — reservasi masih `active`, periode sudah lewat |
 > | `forfeited` dan sesudahnya | **`lost_quantity`** — reservasi sudah dilepas |
 >
 > Klausa `forfeited` dan `dispute(origin=forfeit)` pada subquery dipertahankan sebagai **jaring pengaman**: bila pelepasan reservasi gagal karena sebab apa pun, unit tetap tertahan alih-alih bocor menjadi tersedia. Dalam keadaan normal keduanya tidak pernah cocok.
4. **Urutkan penguncian berdasarkan `item_id` menaik** saat satu checkout menyentuh banyak item. Tanpa urutan deterministik, dua checkout dengan item bersilangan akan **deadlock**.
5. **Isolation `READ COMMITTED`** memadai — penguncian eksplisit sudah menyerialkan bagian kritisnya.

> **Catatan ketelitian pada langkah 2.** `SUM` atas seluruh reservasi yang bersinggungan menghitung **total unit terpakai dalam rentang**, bukan pemakaian puncak per titik waktu. Untuk kasus di mana beberapa reservasi bersinggungan sebagian satu sama lain, keduanya bisa berbeda. Pendekatan `SUM` bersifat **konservatif** — ia bisa menolak booking yang sebenarnya masih muat, tetapi **tidak pernah** menerima yang melebihi kapasitas. Untuk MVP ini pilihan yang tepat: menolak booking yang valid merugikan konversi, sedangkan menerima booking yang bentrok merusak kepercayaan dua sisi. Perhitungan puncak sejati (lewat *sweep* atas titik batas) dapat menggantikannya kemudian tanpa mengubah skema — dan TC-AVL-12/13 di §4.2.1 sengaja menguji batas ini.

**Kenapa `[)` (inklusif awal, eksklusif akhir)?** Agar sewa yang berakhir pukul 10:00 dan sewa yang dimulai pukul 10:00 **tidak** bentrok. menegaskan tidak ada buffer, sehingga semantik ini sesuai. Keputusan ini dibuat sekali dan diberlakukan seragam; membiarkannya implisit berarti setiap query akan menebak sendiri.

**Alternatif yang ditolak:**

| Alternatif | Alasan ditolak |
|---|---|
| Optimistic locking dengan kolom versi | Konflik terdeteksi **setelah** pembayaran dimulai — renter sudah melihat halaman Xendit lalu ditolak |
| Kunci di aplikasi (Redis lock) | Menambah komponen yang bisa gagal sendiri, padahal database sudah memberi jaminannya secara transaksional |
| Andalkan `outstanding_quantity` saja (perilaku legacy) | **Tidak mencegah apa pun** untuk tanggal di masa depan — inti masalah yang selesaikan |

### 2.5.2 Konsistensi stok

| Invarian | Penegakan |
|---|---|
| `outstanding_quantity` tidak pernah melebihi `quantity` | `CHECK (outstanding_quantity BETWEEN 0 AND quantity)`|
| Naik-turun hanya lewat transisi status | Hanya `OrderStateMachine` menulis kolom ini; tidak ada endpoint yang mengeksposnya |
| Perubahan `quantity` oleh vendor tidak membatalkan reservasi | Validasi: `quantity` baru ≥ pemakaian puncak seluruh reservasi mendatang; bila tidak, tolak dengan pesan jelas |
| **Menonaktifkan item tidak membatalkan order berjalan** | `items.status = inactive` hanya menghentikan item muncul di katalog dan menerima pemesanan **baru**. Reservasi dan order yang sudah berjalan **berlanjut sampai selesai** — membatalkan order yang sudah dibayar karena vendor menonaktifkan itemnya akan memindahkan akibat keputusan vendor kepada renter |
| **Satu item muncul lebih dari sekali dalam satu checkout** | Kuantitas **dijumlahkan per item** sebelum pemeriksaan ketersediaan, dan item dikunci **sekali** saja. Memeriksanya sebagai dua permintaan terpisah akan meloloskan total yang melebihi kapasitas |
| Reservasi `held` tidak mengunci selamanya | `expires_at` + pembersihan oleh job auto-cancel |
| Barang `forfeited` mengurangi `outstanding_quantity` **satu kali** dan menaikkan `lost_quantity` | Keduanya terjadi saat **masuk** `forfeited`. Efek samping baku `* → completed` dikecualikan pada jalur ini. `lost_quantity` menahan unit dari kapasitas sampai vendor mengakuinya (REQ-ORD-39) — ** sisi (a) & (b) selesai**|
| `lost_quantity` tidak pernah melebihi `quantity` | `CHECK (lost_quantity BETWEEN 0 AND quantity)`; penurunan oleh vendor selalu menurunkan keduanya bersamaan |

### 2.5.3 Kebenaran uang

| Aturan | Alasan |
|---|---|
| Semua nominal `BIGINT` rupiah | `FLOAT` menghasilkan galat pembulatan yang terakumulasi di ledger |
| Persentase disimpan `DECIMAL`, dibulatkan **sekali** di akhir | 5% dari 333 harus menghasilkan angka yang sama setiap kali dihitung |
| Semua komponen harga dibekukan ke orderline | REQ-RES-06 mensyaratkannya; prinsip sama menjaga audit tetap mungkin |
| `CHECK` kesetaraan total | Menangkap kesalahan saat penulisan, bukan saat rekonsiliasi bulanan |
| Refund selalu dipecah tiga: sewa (×% sebelum cutoff, 0% setelahnya), deposit (100%), ongkir (100%) — **service fee tidak pernah dikembalikan** | REQ-CNL-06/07/08/09 — menggabungkannya menjadi satu persentase akan salah |
| `balance_used` ≤ `grand_total`, dan tidak pernah negatif | `CHECK`; mencegah saldo dipakai melebihi tagihan |

### 2.5.4 Idempotensi webhook

| Aturan | Penegakan |
|---|---|
| Event yang sama tidak diproses dua kali | `UNIQUE(provider, event_id)` pada `webhook_events` |
| Event tidak berurutan tidak memundurkan status | Divalidasi state machine; transisi tidak sah **dicatat sebagai anomali**, bukan dieksekusi |
| Signature diverifikasi sebelum apa pun terjadi | Payload tanpa signature sah tidak pernah menyentuh domain |
| Retry provider tidak menumpuk | Balas `200` lebih dulu, proses lewat BullMQ |

### 2.5.5 Idempotensi cronjob

| Aturan | Penegakan |
|---|---|
| Jalan dua kali tidak menggandakan efek | Kriteria berbasis **state saat ini**, bukan penanda "sudah pernah jalan" |
| Polis asuransi harian tidak ganda | `UNIQUE(order_line_id, coverage_date)` |
| Pengingat tidak berulang | `idempotency_key` pada `notification_deliveries` |
| ~~Reset counter tahunan aman diulang~~ | **Tidak berlaku** — REQ-CRN-04 dicabut; counter permanen |
| Job terlewat akibat instans tidur | Job memproses **berdasarkan kondisi**, bukan "yang terjadi sejak jalan terakhir" — sehingga eksekusi yang terlambat tetap menghasilkan hasil benar. Mitigasi tambahan §5.2.3 |

### 2.5.6 Integritas ledger

| Aturan | Penegakan |
|---|---|
| Tidak ada mutasi uang tanpa jejak | Seluruh perubahan lewat `ledger_entries`; tidak ada `UPDATE users SET balance` di luar rekonsiliasi |
| Tidak ada entri ganda | `idempotency_key` UNIQUE |
| `balance_cents` selalu terverifikasi | Job rekonsiliasi harian; selisih memicu **alert**, bukan koreksi diam-diam |
| Pembagian deposit tidak menciptakan uang | `CHECK (to_user + to_vendor = deposit orderline)` |
| Saldo **boleh negatif hanya** pada denda `forfeited` jalur cron | **Bukan `CHECK` database** — ditegakkan di level aplikasi. Kaskade penagihan rutin tidak pernah melewati nol; hanya denda cron (REQ-ORD-34c) yang diizinkan |
| Saldo negatif **wajib lunas** di order berikutnya | `orders.debt_settled_cents` diisi penuh dan ditambahkan ke `amount_payable`; withdraw ditolak selama `balance_cents <= 0` (REQ-FIN-17, 18) |
| Saldo toko tidak pernah otomatis menutup utang renter | Hanya lewat `balance_offset` atas kehendak user (REQ-FIN-19) |

### 2.5.7 Otorisasi (C1)

| Aturan | Penegakan |
|---|---|
| Setiap transisi divalidasi ulang di server | Tabel §1.4.3 sebagai guard di `OrderStateMachine`, **bukan** sebagai kondisi tampilan tombol |
| Kepemilikan diperiksa per resource | Vendor hanya menyentuh orderline dengan `store_id` yang dimilikinya lewat `store_users` |
| Renter tidak menyewa barang sendiri | Divalidasi saat Add to Cart **dan** saat checkout |
| Izin admin per modul | Guard NestJS membaca `admin_module_permissions` |
| **Default deny** | Setiap route wajib punya guard eksplisit; route tanpa dekorator otorisasi **gagal di test arsitektur**, bukan lolos diam-diam |
| Pesan error tidak membocorkan keberadaan data | 403/404 diseragamkan pada resource milik orang lain |

### 2.5.8 Zona waktu

| Aturan | Alasan |
|---|---|
| Seluruh timestamp `TIMESTAMPTZ`, disimpan UTC | Jadwal beroperasi pada GMT+7 (dan satu job GMT+9) |
| Konversi hanya di lapisan tampilan & penjadwalan | — |
| "Hari terakhir sewa" dievaluasi pada zona toko | Tombol Return muncul pada hari berakhirnya sewa — perbedaan zona dapat menggeser satu hari penuh |
| Hari libur vendor adalah `DATE`, bukan timestamp | Hari libur adalah konsep kalender lokal toko; menyimpannya sebagai instant akan menggeser tanggal bagi pengguna di zona lain |

### 2.5.9 Security by design (C1)

Ancaman yang khas pada marketplace dua sisi, dan kontrol yang dipasang sejak desain:

| Ancaman | Kontrol | Diuji di |
|---|---|---|
| **IDOR** — mengakses order/toko/dokumen milik orang lain | Pemeriksaan kepemilikan per resource; default deny | TC-AUT-01, 08 |
| **Manipulasi harga di klien** | Harga **selalu** dihitung ulang di server saat checkout; nilai dari klien tidak pernah dipercaya | TC-FIN-* |
| **Manipulasi saldo** | `balance_used` divalidasi terhadap saldo nyata di dalam transaksi terkunci. **Ini kini satu-satunya lapisan** — `CHECK(balance_cents >= 0)` dicabut (A), sehingga tidak ada backstop database yang menangkap kelalaian validasi. Bobot review kode pada jalur ini naik | TC-CON-08, TC-DEP-08, TC-SEC-04 |
| **Transisi status ilegal** lewat panggilan API langsung | Guard state machine di server | TC-AUT-02, 03 |
| **Webhook palsu** | Verifikasi signature; tanpa itu payload tidak menyentuh domain | TC-WHK-02 |
| **Kebocoran dokumen KYC** | Object storage privat + **signed URL berumur pendek**; tidak pernah URL publik | Uji akses langsung ditolak |
| **Enumerasi akun** lewat pesan error | Respons registrasi & reset password diseragamkan | Uji manual + review |
| **Brute force** login/OTP | Rate limit per IP dan per akun | TC-SEC-* |
| **Injeksi SQL** | Prisma parameterisasi; `$queryRaw` **wajib** memakai parameter terikat, tidak pernah interpolasi string | Review + SAST |
| **XSS** pada konten pengguna (deskripsi item, review) | Sanitasi saat render; CSP ketat | Playwright |
| **Upload berbahaya** | Validasi MIME & ukuran, nama file diacak, disajikan dari domain terpisah | TC-SEC-* |
| **Secret bocor ke repo** | Secret scanning di CI; tidak ada kredensial di kode | Gate CI |

> **Catatan yang diwariskan dari dokumen sumber:** PDF legacy mencantumkan kredensial dashboard pihak ketiga secara terbuka (Appendix 3). Pada rentme, **tidak ada kredensial apa pun yang masuk repositori atau dokumen**. Seluruhnya lewat environment variable dan secret manager penyedia hosting (§5.6).

### 2.5.10 Performa by design (C2)

| Risiko | Kontrol | Target terukur |
|---|---|---|
| **Query ketersediaan lambat** seiring pertumbuhan reservasi | Indeks **GiST** pada (`item_id`, `period`) | p95 < 50 ms pada 100k reservasi |
| **N+1 query** pada daftar item & order | Pemuatan relasi eksplisit; **test yang menghitung jumlah query** dan gagal bila melebihi ambang | ≤ 5 query per request daftar |
| **Kunci baris menahan antrean** saat checkout | Transaksi checkout **tidak pernah** memuat panggilan HTTP eksternal; efek samping lewat BullMQ pasca-commit | p95 checkout < 500 ms |
| Halaman katalog lambat | SSR + ISR untuk halaman item; cache hasil pencarian | LCP < 2,5 s · Lighthouse ≥ 90 |
| Payload besar | Paginasi wajib pada semua endpoint daftar; batas `limit` ditegakkan server | — |
| Gambar berat | `next/image`, format modern, ukuran responsif | — |
| Cold start free tier | §5.2.3 | — |

> **Kenapa "test yang menghitung jumlah query"?** Karena N+1 tidak pernah muncul sebagai kegagalan — ia muncul sebagai kelambatan yang perlahan memburuk dan baru terasa ketika data bertambah. Satu-satunya cara menangkapnya lebih awal adalah menjadikannya **assertion**, bukan pengamatan. Ini juga yang membuat C2 dapat diverifikasi secara otomatis di setiap sprint, bukan hanya dibicarakan.
