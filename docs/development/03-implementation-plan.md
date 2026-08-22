# 3. IMPLEMENTATION & CODING PLAN

*Bagian dari [Software Development Plan — rentme](README.md).*

## 3.1 Prinsip Pemecahan Sprint

1. **Setiap sprint menghasilkan sesuatu yang dapat diverifikasi sendiri** — ada demo, test hijau, dan kriteria terima objektif. Bukan "50% modul order".
2. **Dependensi mengalir satu arah.** Sprint N tidak pernah menunggu N+1.
3. **Yang paling sulit diubah dikerjakan paling awal** — skema data dan state machine di paruh pertama.
4. **Setiap sprint wajib melewati gerbang C1 (security) dan C2 (performa)** dengan bukti terukur, bukan pernyataan.
5. **Sprint dengan klarifikasi yang memblokir tidak dimulai sebelum terjawab** — ditandai eksplisit.

## 3.2 Peta Dependensi

> Urutan di bawah mencerminkan **dependensi teknis**: modul yang menjadi fondasi modul lain dikerjakan lebih dulu.

```
S0 Fondasi + CI/CD + Design System
   ├─→ S1 Auth & Identitas
   │     ├─→ S2 KYC + CMS Shell
   │     │     └─→ S3 Toko, Jam Buka, Hari Libur, Tarif Ongkir
   │     │           └─→ S4 Item & Tarif Berjenjang
   │     │                 ├─→ S4b Katalog, Pencarian & SEO   (paralel S5–S7)
   │     │                 └─→ S5 Ketersediaan Kalender
   │     │                       └─→ S6 Cart, Harga, Ongkir, Deposit
   │     │                             └─→ S7 Pembayaran Xendit + Webhook
   │     │                                   └─→ S8 State Machine + Overdue/Forfeit
   │     │                                         ├─→ S9  Pembatalan & Policy
   │     │                                         ├─→ S10 Pengiriman Dasar
   │     │                                         ├─→ S11 Job Terjadwal
   │     │                                         └─→ S12 Return, Inspeksi, Dispute
   │     │                                               ├─→ S13  Ledger, Saldo, Withdrawal
   │     │                                               └─→ S13b Review
   │     └─→ S2b Notifikasi Email   (paralel sejak S8)
   └─→ S14 Audit Security & Performa
         └─→ S15 Konten, Seeder, Panduan Interaktif, Rilis
```

## 3.3 Rincian Sprint

Setiap sprint memuat baris **🔒 Security** dan **⚡ Performa** — pemenuhan C1 dan C2.

---

### S0 — Fondasi, CI/CD & Design System

| Aspek | Isi |
|---|---|
| **Lingkup** | Monorepo (`apps/api`, `apps/web`, `packages/contracts`); NestJS+Fastify bootstrap; Next.js bootstrap; Prisma + PostgreSQL lokal via Docker; Redis + BullMQ; **GitHub Actions lengkap** (lint, typecheck, test, build, deploy); filter error global sesuai §2.4.12; logging terstruktur; **design token §6.2 → konfigurasi Tailwind**; komponen dasar |
| **Kenapa pertama** | Filter error dan design token dibuat sekarang karena keduanya dirujuk **setiap** sprint berikutnya. Membuatnya belakangan berarti menyentuh ulang seluruh endpoint dan komponen yang sudah jadi |
| **🔒 Security** | Secret scanning + `npm audit` sebagai **gerbang CI yang memblokir merge**; helmet & CORS terkonfigurasi; `.env.example` tanpa nilai nyata; verifikasi tidak ada secret di git history |
| **⚡ Performa** | Baseline Lighthouse pada halaman kosong; anggaran bundle ditetapkan; harness pengukuran p95 disiapkan |
| **Verifikasi** | CI hijau ujung ke ujung; migrasi jalan dari nol; satu endpoint contoh mengembalikan format error yang benar; satu halaman contoh memakai design token |

### S1 — Autentikasi & Identitas

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-AUTH-01, 03–08, 11 |
| **Lingkup** | `users`, `user_auth_providers`, `user_addresses`, `user_bank_infos`; register; verifikasi email (token 7 hari); reset password (token 2 jam); login + refresh token; OTP telepon **mode stub**; keunikan email & telepon |
| **🔒 Security** | Argon2id untuk password; refresh token disimpan **hashed**; rate limit login/OTP/reset; token sekali pakai; pesan error diseragamkan agar **tidak membocorkan keberadaan akun**; uji brute force |
| **⚡ Performa** | p95 login < 300 ms (hashing sengaja lambat — anggarannya dipisahkan dan diukur) |
| **Verifikasi** | Registrasi → OTP → verifikasi email → login berhasil; token kedaluwarsa ditolak; duplikat menghasilkan **409** |

### S2 — KYC & CMS Shell

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-KYC-01, 02, 03, 05, 06, 09; REQ-CMS-01, 03–05, 08, 09, 10 |
| **Lingkup** | `identifications`, `identification_documents`; upload ke object storage; form individual & company; `admin_users` + `admin_module_permissions`; login admin; guard izin per modul; layout CMS; halaman ID Verification (Verifikasi/Tolak); pembaruan `identity_status` |
| **Kenapa digabung** | Verifikasi ID **dilakukan lewat CMS**, sehingga keduanya tidak dapat didemokan terpisah |
| **🔒 Security** | Dokumen KYC di bucket **privat** dengan signed URL berumur pendek; validasi MIME & ukuran; nama file diacak; guard modul admin dengan **default deny**; uji akses langsung ke URL objek harus ditolak |
| **⚡ Performa** | Upload multipart streaming (tidak buffer penuh di memori); thumbnail dihasilkan asinkron |
| **Verifikasi** | Upload 3 dokumen → admin verifikasi → `identity_status = verified`; admin tanpa izin modul menerima 403; admin ter-block tidak dapat login |

### S2b — Notifikasi Email *(paralel sejak S8)*

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-NTF-01, 06 |
| **Lingkup** | `notification_deliveries`, `notifications`; adapter email nyata; adapter WhatsApp **mock tercatat**; template verifikasi & reset password; idempotency key |
| **🔒 Security** | Tidak ada data sensitif dalam isi email; tautan verifikasi sekali pakai |
| **⚡ Performa** | Seluruh pengiriman lewat BullMQ — **tidak pernah** memblokir request |
| **Verifikasi** | Pengiriman ganda dicegah idempotency key; kegagalan masuk retry lalu dead letter |

### S3 — Toko, Jam Buka, Hari Libur & Tarif Ongkir

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-ADDR-01 s/d 10; REQ-KYC-08; REQ-DLV-12, 13 |
| **Lingkup** | `stores`, `store_users`, `store_addresses`, `store_hours` (+ `is_open_24h`), **`store_holidays`**, **`store_delivery_settings`**, **`store_delivery_zones`**, `cities`, `districts`; buka toko dengan gerbang verifikasi; aturan buka/tutup; **fungsi `businessHoursElapsed`** |
| **Kenapa sebelum item** | Item ber-FK ke store, dan dua dari tiga kondisi larangan publish menyangkut toko. Tarif ongkir juga milik toko, bukan item |
| **🔒 Security** | Otorisasi berbasis `store_users` — **fondasi seluruh pemeriksaan vendor**; uji vendor A tidak dapat menyentuh toko B |
| **⚡ Performa** | Indeks pada `store_holidays(store_id, holiday_date)`; exclusion constraint zona mencegah pemindaian ganda |
| **Verifikasi** | **`businessHoursElapsed` lulus unit test** termasuk kasus lintas hari, toko tutup, dan `is_open_24h`; zona jarak tumpang tindih **ditolak database**; toko featured tidak bisa ditutup |

### S4 — Item & Tarif Berjenjang

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-ITEM-01 s/d 17 |
| **Lingkup** | `items` (+ `item_value_cents`, `slug`), `item_images`, `item_rental_prices`, `categories`, `subcategories`, `cancellation_policies` (dengan nilai refund konkret); wizard 4 langkah; exclusion constraint tarif; validasi Earliest/Latest Time; aturan publish |
| **🔒 Security** | Sanitasi deskripsi item (vektor XSS); vendor hanya mengelola item pada store miliknya |
| **⚡ Performa** | Indeks pencarian; **test penghitung query** pada daftar item (≤ 5) |
| **Verifikasi** | Tarif tumpang tindih **ditolak database**; publish gagal dengan alasan **berbeda** untuk masing-masing dari **4** kondisi REQ-ITEM-15; SKU duplikat → 409 |

### S4b — Katalog, Pencarian & SEO *(paralel S5–S7)*

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-SRC-01, 03, 04; **C3** |
| **Lingkup** | Halaman daftar & detail item (SSR); filter lokasi; harga terendah sebagai basis tanggal awal; `generateMetadata` + **JSON-LD** (`Product`, `Offer`, `AggregateRating`); sitemap dinamis; `robots.txt`; canonical URL |
| **🔒 Security** | Sanitasi output; CSP; parameter query divalidasi |
| **⚡ Performa** | **Lighthouse ≥ 90, LCP < 2,5 s**; ISR untuk halaman item; `next/image` |
| **Verifikasi** | Item di luar wilayah tidak muncul; structured data lolos validator; tanggal awal terisi dari tarif terendah |

### S5 — Ketersediaan Kalender ⭐

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-AVL-01, 02, 03; REQ-ORD-14, 18 |
| **Lingkup** | `item_reservations` + **indeks GiST**; migrasi SQL manual untuk `tstzrange`; `AvailabilityPolicy` (domain murni); repository dengan `$queryRaw` terparameterisasi; endpoint `/availability` & `/calendar`; kalender stok vendor |
| **Kenapa sprint tersendiri** | Ini **risiko teknis tertinggi**. Ia harus dibangun dan **dibuktikan benar di bawah konkurensi** sebelum ada kode checkout yang bergantung padanya. Menggabungkannya ke S6 berarti bug konkurensi baru ketahuan saat checkout sudah kompleks dan sulit dipisahkan penyebabnya |
| **🔒 Security** | `$queryRaw` **wajib** parameter terikat — direview khusus dan dipindai SAST |
| **⚡ Performa** | **p95 < 50 ms pada 100k reservasi** — diukur dengan dataset yang dibangkitkan, bukan diperkirakan |
| **Verifikasi** | **TC-CON-01 s/d 04 wajib lulus, diulang 20×**; seluruh TC-AVL; rentang bersinggungan `[)` tidak dianggap bentrok |

### S6 — Cart, Harga, Ongkir & Deposit

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-CART-01, 02, 03, 05; REQ-PRC-01; REQ-FEE-01, 02; REQ-ITEM-17; REQ-DLV-12; REQ-ORD-26, 27 |
| **Lingkup** | `carts`, `cart_items`, `orders`, `order_lines`; `PricingCalculator` (tarif berjenjang → harga, fee 5%, fee vendor 3%/10%, **deposit **, **ongkir formula **); peringatan & kompensasi hari libur; checkout multi-toko; pembekuan snapshot; reservasi `held`; **pemakaian saldo** (REQ-FIN-13, 14) |
| **🔒 Security** | **Harga selalu dihitung ulang di server** — nilai dari klien tidak pernah dipercaya; `balance_used` divalidasi di dalam transaksi terkunci; uji manipulasi payload |
| **⚡ Performa** | **p95 checkout < 500 ms**; transaksi **tidak memuat panggilan HTTP eksternal** |
| **Verifikasi** | Cart 3 item 2 toko → 1 order + 3 orderline; total = rent + fee + delivery + deposit − saldo; fee 3% vs 10% sesuai operator; menyewa barang sendiri ditolak 422; kompensasi hari libur terhitung |

### S7 — Pembayaran Xendit & Webhook

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-INT-13, 14, 15; REQ-ORD-02, 03 |
| **Lingkup** | `webhook_events`; adapter Xendit sandbox di balik port `PaymentGateway`; daftar metode pembayaran; percabangan status awal berdasarkan `identity_status`; Make Payment ulang; verifikasi signature; pemrosesan asinkron idempoten |
| **🔒 Security** | **Verifikasi callback token wajib**; payload tanpa signature sah tidak menyentuh domain; endpoint webhook tidak mengungkap informasi pada respons |
| **⚡ Performa** | Balas **200 < 100 ms**, proses lewat BullMQ |
| **Verifikasi** | Webhook sama dikirim 5× → 1 perubahan status; signature palsu ditolak; renter terverifikasi → `awaitingConfirmation`, belum → `pendingVerification` |

### S8 — State Machine, Reschedule & Overdue

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-ORD-04 s/d 30; REQ-RES-01 s/d 06 |
| **Lingkup** | `order_status_histories`, `order_period_histories`, `reschedule_requests`; **`OrderStateMachine` lengkap** dengan guard aktor (§1.4.3); efek samping per transisi (§2.3.3); alur reschedule; **alur `overdueNegotiation`** (REQ-ORD-20/21/22); UI order renter & vendor |
| **Kenapa digabung** | Reschedule dan overdue keduanya **menyisipkan status ke tengah mesin** dan mengubah periode reservasi. Menambahkannya setelah mesin selesai berarti membongkar dan menguji ulang seluruh mesin |
| **🔒 Security** | Setiap transisi divalidasi guard di server; **test arsitektur menolak route tanpa guard**; uji transisi oleh aktor salah |
| **⚡ Performa** | Efek samping eksternal keluar dari transaksi; test penghitung query pada daftar order |
| **Verifikasi** | Setiap transisi §2.3.3 punya test; transisi aktor salah → 403; harga reschedule memakai harga sewa pertama; pembatalan reschedule mengembalikan periode asli; **semua booking type melewati `awaitingConfirmation`** (REQ-ORD-24) |

### S9 — Pembatalan & Cancellation Policy

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-CNL-01 s/d 09; REQ-FEE-03, 04, 05 |
| **Lingkup** | `CancellationPolicy` (domain); tombol Cancel bersyarat; Decline vendor; counter vendor & sistem (**permanen**, tanpa reset); **`cancel_rate` sebagai persentase**; refund tiga komponen, service fee non-refundable. Konsekuensi ambang 3× (auto-close, verifikasi ulang) **dihapus** — REQ-FEE-05 dicabut |
| **🔒 Security** | Perhitungan refund selalu di server; atribusi `cancelled_by` tidak dapat dimanipulasi klien |
| **⚡ Performa** | — |
| **Verifikasi** | Pembatalan ke-4 setahun menutup toko; auto-cancel sistem **ikut** menaikkan counter (REQ-FEE-04); tombol Cancel muncul sesuai policy; deposit selalu kembali 100% |

### S10 — Pengiriman Dasar

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-ORD-08, 09, 10 |
| **Lingkup** | `deliveries`; store pickup (Start Rental + konfirmasi renter); in-house (input driver + Out For Delivery + konfirmasi renter) |
| **Kenapa hanya dua jalur** | Keduanya tidak butuh integrasi eksternal, sehingga alur serah-terima lengkap tanpa menunggu sandbox kurir. `deliveries` sudah dirancang menampung kurir online (kolom `provider`, `find_driver_enabled`, `attempt_count`), sehingga Fase 2 hanya menambah adapter |
| **🔒 Security** | Nomor telepon driver hanya terlihat oleh pihak yang berkepentingan pada order itu |
| **⚡ Performa** | — |
| **Verifikasi** | Kedua jalur mencapai `renting`; data driver tersimpan dan tampil ke renter |

### S11 — Job Terjadwal

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-CRN-01, 04, 06, 08 + matriks §1.2.16 |
| **Lingkup** | BullMQ repeatable jobs; `autoCancelOrders` dengan **ketiga varian booking type**; `autoUpdateOrderStatus` (24 & 48 jam); `autoCancelPendingVerification`; `resetCancelCounter`; pembersihan reservasi kedaluwarsa; **job deteksi overdue** (REQ-ORD-20); endpoint retry admin |
| **Kenapa MVP** | Tanpa `autoCancelOrders`, order yang ditinggalkan menahan reservasi **selamanya** dan stok tidak pernah kembali. Tanpa `autoUpdateOrderStatus`, order tidak pernah `completed` dan `outstanding_quantity` tidak pernah turun |
| **🔒 Security** | Endpoint retry hanya untuk admin ber-izin; job tidak mengekspos data lewat log |
| **⚡ Performa** | Job memproses dalam batch; query berindeks; durasi job dipantau |
| **Verifikasi** | **Sembilan sel matriks §1.2.16** masing-masing punya test; job dijalankan 2× berturut-turut **tidak** menggandakan efek; jam operasional dihormati untuk Standard dan diabaikan untuk Delay |

### S12 — Return, Inspeksi, Dispute & Antrean

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-ORD-15, 17, 23, 29, 30; REQ-COM-02 s/d 08 |
| **Lingkup** | `disputes` + 3 tabel turunan; tombol Return; Inspect & Finish; dispute dari detail order & Resolution Center; dua tab; aturan edit hanya oleh pembuat; tutup & eskalasi; **notifikasi & pilihan renter berikutnya** (REQ-ORD-29) dengan **refund 100%** (REQ-ORD-30) |
| **Kenapa di sini** | Menutup siklus. Sebelum sprint ini, stok tidak pernah kembali lewat jalur normal `returned → completed` |
| **🔒 Security** | Vendor tidak dapat mengedit laporan renter dan sebaliknya; lampiran dispute di bucket privat |
| **⚡ Performa** | Query "siapa mengantre untuk item ini" memakai indeks GiST |
| **Verifikasi** | Alur `renting → returned → dispute → returned → completed`; `outstanding_quantity` kembali; renter berikutnya menerima notifikasi dan **refund 100%** saat memilih batal |

### S13 — Ledger, Saldo & Withdrawal

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-FIN-01 s/d 05, 07, 09 s/d 14 |
| **Lingkup** | `ledger_entries`, `withdrawals`, `deposit_splits`; `Ledger` (domain); halaman Transaction Status & My Balance; permintaan withdraw; CMS approve & mark paid; rilis dana vendor; **pelepasan deposit ke saldo renter** (REQ-FIN-11); **saldo sebagai alat bayar** (REQ-FIN-13) |
| **Kenapa terakhir di antara modul inti** | Ledger mencatat konsekuensi dari **seluruh** transisi. Membangunnya sebelum transisi lengkap berarti menambal entri setiap kali transisi baru ditambahkan |
| **🔒 Security** | Withdraw hanya ke bank info milik sendiri; persetujuan **wajib** admin; uji manipulasi jumlah; uji withdraw ganda paralel |
| **⚡ Performa** | Ledger diindeks per akun; saldo dari cache dengan rekonsiliasi terjadwal |
| **Verifikasi** | Order selesai → entri vendor, fee platform, pelepasan deposit sesuai; `SUM(ledger)` = `balance_cents`; withdraw ditolak tanpa bank info; **deposit order ber-riwayat dispute tidak dilepas otomatis** |

### S13b — Review

| Aspek | Isi |
|---|---|
| **Requirement** | REQ-RVW-01, 02 |
| **Lingkup** | `reviews`, `review_reveal_jobs`; penulisan review dari order `completed`; **double-blind reveal**; job pembuka jendela; agregasi ke `items`/`stores`; moderasi admin; tampilan di halaman item & toko; **JSON-LD `AggregateRating`** |
| **🔒 Security** | Review hanya dari orderline `completed` milik penulis; sanitasi konten; batas satu review per subjek per orderline |
| **⚡ Performa** | Indeks parsial pada review yang tampil; agregat dari cache |
| **Verifikasi** | Review tidak tampil sebelum kedua pihak menulis atau jendela berakhir; review tanpa transaksi ditolak; agregat cocok dengan hitungan nyata |

### S14 — Audit Security & Performa

| Aspek | Isi |
|---|---|
| **Lingkup** | Uji beban jalur checkout & ketersediaan; **audit menyeluruh §2.5.9**; uji penetrasi dasar (OWASP Top 10); review dependensi; verifikasi tidak ada secret di repo; profiling query lambat; penetapan anggaran performa final |
| **Kenapa tetap ada sprint tersendiri** | C1 dan C2 sudah ditegakkan tiap sprint, tetapi sebagian kerentanan hanya muncul dari **interaksi antar modul** — misalnya kombinasi saldo, refund, dan withdrawal yang masing-masing benar tetapi bersama membuka celah. Sprint ini mencari kelas masalah itu, bukan mengulang yang sudah diuji |
| **Verifikasi** | Seluruh gerbang §4.7 lulus |

### S15 — Konten, Seeder, Panduan Interaktif & Rilis

| Aspek | Isi |
|---|---|
| **Requirement** | **C4, C9, C10** |
| **Lingkup** | **Terms of Use & Privacy Policy**; blog + artikel awal; footer konten SEO; halaman About; **seeder lengkap §7.1**; **panduan interaktif §7.2**; deployment produksi; monitoring |
| **🔒 Security** | Privacy Policy mencerminkan data yang benar-benar dikumpulkan; header keamanan produksi terverifikasi |
| **⚡ Performa** | Lighthouse ≥ 90 pada seluruh halaman publik; Core Web Vitals terpenuhi |
| **Verifikasi** | `npm run seed` menghasilkan sistem yang langsung dapat dijelajahi; panduan interaktif dapat diselesaikan orang asing **tanpa bertanya**; seluruh gerbang §4.7 lulus |

## 3.4 Urutan & Alasan Blocking

| Sprint | Menunggu | Alasan |
|---|---|---|
| S1 | S0 | Butuh CI, migrasi, kontrak error |
| S2 | S1 | `identifications.user_id`; CMS butuh login |
| S3 | S2 | Buka toko wajib identitas terverifikasi |
| S4 | S3 | `items.store_id`; publish bergantung alamat toko |
| S4b | S4 | Butuh item untuk dicari |
| S5 | S4 | Reservasi merujuk item & kuantitasnya |
| S6 | S5, S3 | Checkout memanggil ketersediaan; ongkir butuh tarif toko |
| S7 | S6 | Pembayaran butuh order |
| S8 | S7 | Transisi bermula dari hasil pembayaran |
| S9, S10 | S8 | Keduanya adalah transisi |
| S11 | S8, S9 | Auto-cancel butuh mesin + aturan counter |
| S12 | S8, S10 | Return mengikuti serah-terima |
| S13 | S8, S12 | Ledger mencatat konsekuensi seluruh transisi |
| S13b | S12 | Review butuh order `completed` |
| S14 | semua modul | Audit interaksi antar modul |
| S15 | S14 | Rilis |

> **Seluruh sprint siap dikerjakan.** Tidak ada keputusan aturan bisnis yang masih ditunggu — urutan pengerjaan sepenuhnya ditentukan dependensi teknis di atas.

> **Estimasi:** dokumen sumber tidak memuat informasi ukuran tim maupun target tanggal. Dengan asumsi sprint 2 minggu, MVP ≈ **17 sprint** (S0–S15 dengan S2b, S4b, S13b paralel). Ini asumsi perencanaan, bukan komitmen.

## 3.5 Backlog Fase Berikutnya

| Fase | Sprint | Isi |
|---|---|---|
| **2** | S16 | Kurir sandbox (Go-Send, Deliveree) + webhook + pemetaan status + reaktivasi Find Driver |
| | S17 | Asuransi & Dukcapil (mock realistis) + job perpanjangan polis + re-trigger Dashboard |
| | S18 | Social login; Inbox/messaging; Wishlist; banned user; deposit split |
| **3** | S19 | Promo Code — **hanya setelah diputuskan** |
| | S20 | Combine Delivery |

## 3.6 Definition of Done

Sprint selesai bila **seluruh** poin terpenuhi:

- [ ] Requirement ID dalam lingkup terimplementasi dan dapat ditelusuri ke kode
- [ ] Unit test seluruh aturan bisnis di `domain/` — **cakupan cabang ≥ 90%**
- [ ] Integration test seluruh endpoint dalam lingkup
- [ ] E2E Playwright untuk alur pengguna yang tersentuh
- [ ] Migrasi maju **dan mundur** terbukti jalan
- [ ] **🔒 C1:** baris Security sprint terpenuhi; gerbang CI keamanan hijau; tidak ada route tanpa guard
- [ ] **⚡ C2:** baris Performa sprint terpenuhi dengan **angka terukur**; tidak ada regresi N+1
- [ ] **C3:** halaman publik baru punya metadata + JSON-LD; Lighthouse SEO ≥ 95
- [ ] **C9:** seeder diperbarui mencakup fitur baru sprint ini
- [ ] Tidak ada aturan bisnis di controller
- [ ] Otorisasi divalidasi di server

## 3.7 Protokol Kerja Eksekutor

Peran Claude Code adalah **eksekutor instruksi**, dengan kewajiban menjaga pekerjaan tetap berada dalam ruang lingkup plan yang disepakati.

| Situasi | Tindakan wajib |
|---|---|
| Instruksi jelas dan **di dalam** plan | Kerjakan. Sebutkan requirement ID dan sprint yang dikerjakan |
| Instruksi menyentuh sesuatu yang **belum diputuskan** (/) | **Berhenti dan tanyakan**, bukan menebak. Sertakan opsi bila membantu |
| Instruksi bertentangan dengan plan | **Sampaikan pertentangannya dan alasannya sebelum mengerjakan.** Bila tetap diminta, kerjakan dan catat sebagai penyimpangan sadar |
| Ditemukan cara lebih baik dari plan | **Ajukan beserta alasan kuat dan trade-off.** Jangan diam-diam menyimpang |
| Ditemukan celah logika baru | Angkat sebagai pertanyaan terbuka beserta opsi dan trade-off, lanjutkan bagian yang tidak terpengaruh |
| Pekerjaan mengubah keputusan arsitektur | Perbarui dokumen ini di bagian yang relevan, jangan hanya di kode |

> **Aturan yang tidak boleh dilanggar:** jangan pernah menyelesaikan ambiguitas dengan menebak lalu melanjutkan diam-diam. Pada sistem yang menyangkut uang dan ketersediaan, tebakan yang salah tidak muncul sebagai error — ia muncul sebagai selisih angka berbulan-bulan kemudian.
