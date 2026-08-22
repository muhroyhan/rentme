# 5. DEPLOYMENT & MAINTENANCE STRATEGY

*Bagian dari [Software Development Plan — rentme](README.md).*

## 5.1 Kebutuhan yang Menentukan Pilihan

| Kebutuhan | Berasal dari | Konsekuensi |
|---|---|---|
| Transaksi ACID dengan penguncian baris | Anti-double-booking §2.5.1 | Database relasional dengan `FOR UPDATE`. **Menyingkirkan** penyimpanan dokumen |
| Query rentang waktu berindeks | Ketersediaan kalender | **PostgreSQL** `TSTZRANGE` + GiST — tidak dimiliki MySQL secara native |
| Job terjadwal & job asinkron | 4 job MVP + efek samping pasca-commit | Redis + BullMQ |
| Webhook publik selalu siap | Xendit | Endpoint HTTP yang tidak *cold start* di jalur pembayaran |
| SSR untuk SEO | C3 | Next.js dengan hosting yang mendukung SSR |
| Penyimpanan berkas privat | Dokumen KYC, foto item | Object storage dengan signed URL |
| **Biaya nol** | **C6** | Seluruhnya free tier; **bukan AWS** |
| **Automasi lewat GitHub Actions** | **C6** | Pipeline penuh di GitHub |

## 5.2 Rekomendasi Stack Hosting (C6)

### 5.2.1 Rekomendasi utama — semuanya free tier

| Komponen | Pilihan | Alasan | Batas free tier |
|---|---|---|---|
| **Frontend** (Next.js) | **Vercel Hobby** | Dukungan SSR/ISR terbaik untuk Next.js; deploy dari GitHub; preview per PR; CDN global | Non-komersial; 100 GB bandwidth/bulan |
| **Backend** (NestJS) | **Render** atau **Railway** | Mendukung proses Node yang berjalan terus — dibutuhkan **BullMQ worker**; deploy dari GitHub | Render: sleep setelah 15 menit idle |
| **PostgreSQL** | **Neon** | Free tier paling murah hati untuk Postgres; **mendukung penuh `tstzrange` + GiST**; branching database berguna untuk preview | ~0,5 GB; auto-suspend saat idle |
| **Redis** | **Upstash** | Redis serverless dengan free tier; kompatibel BullMQ | ~10k perintah/hari |
| **Object storage** | **Cloudflare R2** | Free tier lapang; **tanpa biaya egress**; signed URL didukung | 10 GB |
| **Email** | **Resend** | Free tier 3.000 email/bulan; DX baik | — |
| **CI/CD** | **GitHub Actions** | Ditetapkan C6 | 2.000 menit/bulan (gratis untuk repo publik) |
| **Monitoring** | **Sentry** free + **UptimeRobot** | Error tracking + uptime | — |
| **Analytics** | **Umami Cloud** / Vercel Analytics | Ramah privasi — selaras dengan Privacy Policy (C4) | — |

### 5.2.2 Kenapa PostgreSQL, bukan yang lain

| Alternatif | Alasan ditolak |
|---|---|
| **MySQL / PlanetScale** | Tidak punya tipe rentang, GiST, maupun exclusion constraint. Anti-tumpang-tindih harus pindah ke aplikasi — persis lapisan yang paling rentan balapan konkurensi. PlanetScale juga membatasi foreign key, sementara skema ini punya 40+ relasi |
| **MongoDB** | Tidak ada transaksi multi-dokumen yang nyaman untuk pola "kunci item → hitung reservasi → sisipkan order → catat ledger". Ledger keuangan tanpa ACID adalah risiko yang tidak perlu |
| **SQLite / Turso** | Tidak sesuai untuk beban tulis berkonkurensi tinggi pada checkout |
| **Supabase** | Layak, dan Postgres penuh. Neon dipilih karena **database branching** yang memudahkan preview per PR; Supabase tetap alternatif setara |

### 5.2.3 Risiko free tier dan mitigasinya — *jangan diabaikan*

Ini bagian yang paling sering meleset pada proyek portofolio. Free tier punya perilaku yang **berbeda secara fungsional** dari layanan berbayar, dan dua di antaranya menyentuh langsung kebenaran sistem ini.

| Risiko | Dampak nyata | Mitigasi |
|---|---|---|
| **Backend tidur saat idle** (Render) | **Job terjadwal terlewat.** Order yang seharusnya auto-cancel tetap menahan reservasi | (a) Job dirancang **berbasis kondisi**, bukan "yang terjadi sejak jalan terakhir" — sehingga eksekusi terlambat tetap menghasilkan hasil benar (§2.5.5); (b) **GitHub Actions cron** memanggil endpoint health tiap 10 menit sebagai penjaga; (c) tampilkan status job di Dashboard admin agar keterlambatan terlihat, bukan tersembunyi |
| **Cold start** pada request pertama | Webhook Xendit bisa timeout | Endpoint webhook dibuat **sangat ringan** — simpan mentah, balas 200, proses asinkron. Ini sudah menjadi desain §2.4.10, dan di sini alasannya menjadi dua kali lipat |
| **Database auto-suspend** (Neon) | Query pertama lambat | Connection pooling; warm-up dari penjaga yang sama |
| **Batas perintah Redis** (Upstash) | Job berhenti diam-diam saat kuota habis | Pantau kuota; kurangi frekuensi polling BullMQ; alert saat mendekati batas |
| **Batas bandwidth** | Situs mati di akhir bulan | Optimasi gambar; cache agresif; pantau penggunaan |
| **Vercel Hobby non-komersial** | Pelanggaran ToS bila dikomersialkan | rentme adalah portofolio — sesuai peruntukan. **Bila kelak dikomersialkan, hosting wajib dipindahkan** |

> **Kenapa ini ditulis sebagai bagian dari plan, bukan ditemukan saat deploy?** Karena "job terjadwal terlewat karena instans tidur" adalah kegagalan yang **tidak memunculkan error**. Ia hanya membuat order menggantung dan stok terkunci — persis kelas kegagalan yang §2.5.5 dirancang untuk mencegah. Mengetahuinya sekarang mengubah desain job; mengetahuinya saat demo mengubahnya menjadi bug yang membingungkan.

## 5.3 Pipeline GitHub Actions (C6)

### 5.3.1 Workflow

| Workflow | Pemicu | Isi |
|---|---|---|
| `ci.yml` | Setiap PR | Lint → typecheck → unit → **integration (Testcontainers)** → **uji konkurensi** → build |
| `security.yml` | PR + mingguan | `npm audit` → secret scanning → SAST (CodeQL) → dependency review |
| `e2e.yml` | PR ke `main` | Playwright atas preview deployment |
| `lighthouse.yml` | PR ke `main` | Lighthouse CI — **gagal bila di bawah anggaran** |
| `deploy-staging.yml` | Push ke `main` | Migrasi → deploy backend → deploy frontend → smoke test |
| `deploy-prod.yml` | Tag rilis | Sama, dengan **approval manual** |
| `keepalive.yml` | Cron tiap 10 menit | Penjaga anti-sleep §5.2.3 |
| `db-backup.yml` | Cron harian | Dump ke object storage |

### 5.3.2 Gerbang yang memblokir merge

Merge ke `main` **ditolak** bila salah satu gagal:

- ❌ Lint / typecheck gagal
- ❌ Cakupan cabang `domain/` < 90% **(C7)**
- ❌ **Uji konkurensi gagal** — TC-CON-01 s/d 04 **(gerbang G1)**
- ❌ Kerentanan high/critical pada dependensi **(C1)**
- ❌ Secret terdeteksi **(C1)**
- ❌ Lighthouse SEO < 95 atau performa < 90 **(C2, C3)**
- ❌ Migrasi tidak reversibel **(§5.4)**
- ❌ Ada route tanpa guard otorisasi — TC-SEC-14 **(C1)**

> Menempatkan uji konkurensi sebagai gerbang yang memblokir merge tampak berlebihan untuk proyek portofolio. Justru sebaliknya: inilah **satu-satunya cara** menjaga jaminan anti-double-booking tetap benar seiring kode berubah. Bug konkurensi tidak muncul saat pengujian manual — ia hanya muncul saat dua orang menekan tombol bersamaan, yang tidak akan pernah terjadi saat Anda mendemokan sendiri.

### 5.3.3 Lingkungan

| Lingkungan | Tujuan | Database | Integrasi |
|---|---|---|---|
| **Local** | Pengembangan | Postgres + Redis via Docker Compose | Seluruhnya mock |
| **Preview** | Review per PR | Neon branch (seed) | Sandbox |
| **Staging** | UAT & e2e | Instance terpisah | Xendit sandbox |
| **Production** | Demo publik | Neon + backup harian | Xendit sandbox |

> **Catatan:** produksi rentme tetap memakai **sandbox** pembayaran, karena ini demo portofolio. Halaman panduan interaktif (§7.2) menyatakan hal ini jelas kepada pengunjung agar tidak ada yang mengira sedang bertransaksi sungguhan — ini kewajiban etis, bukan sekadar catatan teknis.

## 5.4 Strategi Migrasi Skema Saat Aplikasi Live

### 5.4.1 Prinsip: expand–migrate–contract

Aturan tunggal yang tidak boleh dilanggar: **setiap migrasi harus kompatibel dengan versi kode sebelum dan sesudahnya.** Selama deployment, kedua versi berjalan bersamaan, dan rollback harus tetap mungkin tanpa kehilangan data.

Setiap perubahan yang merusak dipecah menjadi tiga tahap:

| Tahap | Isi | Sifat |
|---|---|---|
| **1. Expand** | Tambah struktur baru (kolom nullable, tabel, indeks). Kode lama mengabaikannya | Aman, dapat di-rollback |
| **2. Migrate** | Isi data; kode baru menulis ke **keduanya**, membaca dari yang baru | Aman, dapat di-rollback |
| **3. Contract** | Hapus struktur lama setelah terbukti tidak ada pembaca | **Tidak dapat di-rollback** — hanya setelah verifikasi |

**Contoh pada rentme** — mengganti nama `order_lines.rent_amount_cents`:

| Rilis | Tindakan |
|---|---|
| R1 | `ADD COLUMN rent_subtotal_cents BIGINT` (nullable) |
| R2 | Backfill bertahap; kode menulis ke kedua kolom, membaca yang lama |
| R3 | Kode membaca kolom baru; kolom lama masih ditulis |
| R4 | Berhenti menulis kolom lama; pantau satu siklus rilis |
| R5 | `DROP COLUMN rent_amount_cents` |

Lima rilis untuk satu penggantian nama terasa berlebihan, tetapi alternatifnya adalah jendela di mana rollback berarti kehilangan data order — dan order menyangkut uang milik dua pihak.

### 5.4.2 Aturan operasional

| Aturan | Alasan |
|---|---|
| Setiap migrasi punya `up` **dan** `down` yang teruji | Rollback tidak boleh menjadi improvisasi saat insiden |
| Kolom baru selalu nullable atau ber-`DEFAULT` | `NOT NULL` tanpa default mengunci tabel dan menolak tulisan kode lama |
| Indeks dibuat `CONCURRENTLY` | `CREATE INDEX` biasa mengunci tabel; `order_lines` dan `item_reservations` adalah tabel terpanas |
| Backfill bertahap (batch 1.000–10.000, dengan jeda) | `UPDATE` sekali jalan atas jutaan baris memicu penguncian panjang |
| Constraint ditambah `NOT VALID` lalu `VALIDATE` terpisah | Validasi tidak mengunci tabel |
| Perubahan tipe lewat kolom baru + backfill | `ALTER TYPE` menulis ulang seluruh tabel |
| Nilai enum ditambah lebih dulu, dipakai kemudian | Enum tidak dapat dihapus; memakainya sebelum semua instans mengenalinya tidak aman |
| Migrasi produksi didahului snapshot | Jalan keluar terakhir |
| **Migrasi berjalan sebagai langkah terpisah sebelum kode baru menerima trafik** | Menghindari kode baru menyentuh skema lama |

### 5.4.3 Perubahan yang butuh perhatian khusus

| Perubahan | Risiko | Penanganan |
|---|---|---|
| Menyentuh `item_reservations` | Dapat merusak jaminan anti-double-booking | **Uji konkurensi wajib jalan di staging dengan volume data realistis** sebelum rilis |
| Menyentuh `ledger_entries` | Append-only dan menyangkut uang | **Tidak pernah** `UPDATE`/`DELETE` entri lama; koreksi lewat entri penyeimbang baru |
| Menambah status order | Kode lama tidak mengenalinya dan dapat menolak transisi | Deploy pengenal status lebih dulu, aktifkan pemakaiannya di rilis berikutnya |
| Mengubah exclusion constraint (tarif/zona) | Data lama mungkin melanggar | `NOT VALID` → perbaiki data → `VALIDATE` |
| Mengubah `admin_module_permissions` | Admin bisa kehilangan atau memperoleh akses tak semestinya | Backfill eksplisit; audit setelah migrasi |
| **Mengubah rumus deposit atau refund** | Order berjalan memakai aturan lama | Aturan sudah **dibekukan ke orderline** — pastikan perubahan hanya menyentuh order baru |

### 5.4.4 Catatan tentang migrasi data legacy

**Tidak diperlukan**. rentme dibangun dari nol tanpa data client. Yang menggantikannya adalah **seeder** (§7.1), yang justru harus lebih kaya daripada migrasi biasa karena ia menjadi wajah demo.

## 5.5 Pemeliharaan Berkala

| Aktivitas | Frekuensi | Tujuan |
|---|---|---|
| Rekonsiliasi ledger vs `balance_cents` | Harian | Menangkap penyimpangan saldo sedini mungkin |
| Rekonsiliasi agregat rating vs review nyata | Harian | Cache §2.2.9 |
| Audit reservasi yatim (tanpa orderline aktif) | Harian | Mencegah stok terkunci tanpa sebab |
| Audit `outstanding_quantity` vs orderline `renting` | Harian | Menangkap efek samping transisi yang gagal |
| Audit `lost_quantity` vs orderline yang pernah `forfeited` | Harian | Menangkap kenaikan yang gagal atau ganda; `lost_quantity` memengaruhi kapasitas sehingga selisihnya langsung terasa |
| Audit kapasitas efektif negatif | Harian | Deteksi dini gejala; kapasitas < 0 tidak boleh pernah terjadi |
| **Pemeriksaan keberhasilan job terjadwal** | Harian | **Kegagalan diam adalah mode kegagalan paling berbahaya di sistem ini** — diperberat oleh risiko sleep §5.2.3 |
| Pemantauan kuota free tier | Mingguan | Mencegah layanan mati mendadak |
| Verifikasi backup dengan restore nyata | Mingguan | Backup yang belum pernah dipulihkan bukan backup |
| Pembersihan `webhook_events` lama | Bulanan | Simpan 90 hari |
| Pembaruan dependensi & audit kerentanan | Bulanan | C1 |
| Peninjauan indeks & query lambat | Bulanan | Terutama `item_reservations` seiring pertumbuhan |
| Rotasi kredensial | Kuartalan | C1 |

## 5.6 Keamanan Operasional

| Item | Tindakan |
|---|---|
| **Kredensial** | **Tidak ada** kredensial di repositori maupun di dokumen. Seluruhnya lewat environment variable + secret manager penyedia. Secret scanning memblokir merge |
| **Pelajaran dari dokumen sumber** | PDF legacy mencantumkan username & password dashboard pihak ketiga secara terbuka (Appendix 3). Pada rentme hal itu **tidak diulang** — dan kejadian itu dicatat di sini sebagai contoh nyata mengapa aturan di atas ada |
| Dokumen KYC | Bucket privat + signed URL berumur pendek; **tidak pernah** URL publik |
| Data pribadi | Seluruh data demo **sintetis**; tidak ada data pribadi nyata yang pernah masuk sistem |
| Signature webhook | Diverifikasi sebelum pemrosesan apa pun |
| Rate limiting | Login, OTP, reset password, checkout |
| Audit trail | `order_status_histories`, `ledger_entries`, `created_by`/`updated_by` admin |
| Header keamanan | HSTS, CSP, X-Content-Type-Options, Referrer-Policy — diverifikasi otomatis |
| Dependensi | Pemindaian otomatis + review mingguan |

## 5.7 Observability

Legacy mendefinisikan SLA komersial (§1.2.19). Pada proyek portofolio, SLA itu **turun status menjadi acuan desain observability** — bukan komitmen kontraktual, tetapi tetap berguna sebagai penentu apa yang layak dipantau.

| Sinyal | Alasan dipantau |
|---|---|
| Tingkat keberhasilan checkout | Penurunan mendadak berarti transaksi berhenti |
| Kegagalan pemrosesan webhook | Pembayaran tidak tercatat adalah kegagalan yang paling merusak kepercayaan |
| **Keberhasilan & keterlambatan job terjadwal** | 4 job mengubah state bisnis; kegagalannya senyap dan diperberat risiko sleep |
| Selisih rekonsiliasi ledger | Indikator paling awal bug perhitungan uang |
| Latensi query ketersediaan | Naik seiring pertumbuhan reservasi; pertanda indeks perlu ditinjau |
| Kedalaman antrean BullMQ | Notifikasi & panggilan pihak ketiga yang menumpuk |
| Order tertahan melewati ambangnya | **Membuktikan `autoCancelOrders` benar-benar bekerja** |
| Kuota free tier | Mencegah mati mendadak |
| Core Web Vitals | C2, C3 |
