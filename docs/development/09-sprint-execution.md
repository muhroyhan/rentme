# 9. SPRINT EXECUTION RUNBOOK

*Bagian dari [Software Development Plan — rentme](README.md).*

> **Dokumen ini mandiri.** Sesi eksekusi cukup membuka file ini, memilih satu sprint, dan mengerjakannya. Rujukan ke §01–§08 dan ke prototipe ditulis sebagai **ID dan nama berkas**, bukan disalin isinya — supaya tidak ada versi kedua dari aturan bisnis yang bisa menyimpang diam-diam.

## Format Summary Setiap Sprint

1. Persentase kesesuaian detail sprint vs hasil eksekusi
2. Blocking saat eksekusi (jika ada)
3. Perubahan dari plan + alasan (termasuk deviasi prototype, bila ada)
4. Keputusan: selesaikan masalah dulu, atau lanjut sprint berikutnya

> Diisi Claude Code **setelah** tiap sprint selesai, ditulis sebagai blok baru di bawah sprint yang bersangkutan. Bukan sekarang.

---

## 9.1 Cara Memakai Dokumen Ini

| Langkah | Tindakan |
|---|---|
| 1 | Buka sprint yang akan dikerjakan di §9.5. Baca **8 poin**-nya sampai habis sebelum menulis kode |
| 2 | Buka berkas prototipe yang disebut di poin 1 **di browser**, bukan hanya membaca markup-nya |
| 3 | Buka §02 pada bagian yang disebut poin 2 (skema tabel + endpoint), dan §01 pada REQ ID yang disebut poin 4 |
| 4 | Tulis test dari ID TC di poin 5 **lebih dulu** untuk seluruh aturan yang masuk `domain/` |
| 5 | Kerjakan. Selesai bila **seluruh** kotak di poin 6 tercentang — bukan sebagian |
| 6 | Commit sesuai poin 7 |
| 7 | Tulis Format Summary di bawah sprint tersebut |

### Aturan yang tidak boleh dilanggar

Berlaku di seluruh sprint, diambil dari §3.7 dan tidak diulang per sprint:

- Ambiguitas **tidak pernah** diselesaikan dengan menebak lalu lanjut diam-diam. Berhenti, tanyakan, sertakan opsi.
- Menemukan cara yang lebih baik dari plan → **ajukan beserta trade-off**, jangan menyimpang diam-diam.
- Instruksi bertentangan dengan plan → sampaikan pertentangannya sebelum mengerjakan.
- Pekerjaan yang mengubah keputusan arsitektur → **perbarui dokumen**, bukan hanya kode.
- Tidak ada aturan bisnis di controller. Seluruh aturan bisnis ada di `apps/api/src/domain/`.
- Otorisasi divalidasi di server, di titik yang menyentuh data — bukan disimpulkan dari wrapper atau dari komponen UI yang tidak ditampilkan.

### Konvensi ID yang dipakai di dokumen ini

| Prefiks | Arti | Sumber |
|---|---|---|
| `REQ-xxx-NN` | Requirement | §1.2 |
| `TC-xxx-NN` | Skenario uji | §4 |
| `E2E-NN` | Alur Playwright | §4.8 |
| `G1`–`G14` | Gerbang rilis | §4.9 |
| `C1`–`C10` | Constraint lintas-fase | §0.4 |
| **`KLR-A` … `KLR-M`** | **Keputusan bisnis dari klarifikasi** — blok A s/d M di **§1.2.21**. Dokumen §01–§08 tidak memberi ID pada blok-blok ini; pengikatan huruf → blok dilakukan di sini agar dapat dirujuk per sprint | §1.2.21 |
| `LMP-A` | Baris ringkasan keputusan bisnis di Lampiran A | §08 |

**Peta `KLR`:** A ketersediaan berbasis kalender · B booking type hanya mengatur tenggat · C jam buka & hari libur vendor · D keterlambatan & negosiasi · E fase `returned` & dampak dispute pada antrean · F deposit & saldo platform · G cancellation policy · H ongkir in-house · I pembayaran · J integrasi pihak ketiga · K peran & status entitas · L review · M kontrak error.

---

## 9.2 Peta Route Frontend

Rute berikut adalah **turunan dari nama berkas prototipe** (`docs/design/README.md`), bukan dari dokumen requirement — §2.1.4 hanya menetapkan grup folder (`(marketplace)`, `(admin)`, `(legal)`, `blog`, `panduan`). Ditetapkan sekali di sini supaya tiap sprint tidak menciptakan penamaan sendiri.

### Publik — `apps/web/app/(marketplace)` & `(legal)`

| Route | Prototype | Shell |
|---|---|---|
| `/` | `public/homepage.html` | `shell-public` header **penuh** |
| `/items` | `public/item-list.html` | penuh |
| `/items/[slug]` | `public/item-detail.html` | penuh |
| `/kategori/[slug]` | *turunan* `public/item-list.html` | penuh |
| `/toko/[slug]` | `public/store-detail.html` | penuh |
| `/masuk` · `/daftar` · `/verifikasi-telepon` | `public/login.html` · `register.html` · `verify-phone-otp.html` | kartu auth |
| `/verifikasi-email` · `/lupa-password` · `/reset-password` | *turunan* `public/login.html` | kartu auth |
| `/terms` · `/privacy` · `/cookie` | `public/terms.html` (+2 turunan) | ramping |
| `/faq` | `public/faq.html` | ramping |
| `/blog` · `/blog/[slug]` | `public/blog-index.html` · `blog-article.html` | ramping |
| `/panduan` | `public/panduan.html` | ramping |
| `/tentang` | *turunan* `public/blog-article.html` | ramping |

### Renter — `apps/web/app/(app)`

| Route | Prototype |
|---|---|
| `/akun/profil` · `/akun/alamat` · `/akun/identitas` | `renter/profile.html` · `addresses.html` · `identification.html` |
| `/akun/bank` | *turunan* `renter/addresses.html` |
| `/keranjang` | `renter/cart.html` (`shell-app`) |
| `/checkout` | `renter/checkout.html` (**`shell-focus`** + `#exit-guard`) |
| `/pesanan` · `/pesanan/[orderNumber]` | `renter/order-list.html` · `order-detail.html` |
| `/pesanan/[orderNumber]/reschedule` | `renter/reschedule.html` (`shell-app` + `#exit-guard`) |
| `/saldo` · `/penarikan` | `renter/balance.html` · `withdrawal.html` |
| `/dispute` | *turunan* `renter/order-list.html` |
| `/dispute/baru` · `/dispute/[id]` | `renter/dispute-create.html` · `dispute-detail.html` |
| `/review/[orderLineId]` | `renter/review-form.html` |

### Vendor — `apps/web/app/(app)/vendor`

| Route | Prototype |
|---|---|
| `/vendor/toko/baru` | `vendor/store-create.html` (sidebar **renter**) |
| `/vendor/toko/pengaturan` | *turunan* `vendor/store-create.html` |
| `/vendor/toko/jam` · `/libur` · `/ongkir` | `vendor/store-hours.html` · `store-holidays.html` · `delivery-settings.html` |
| `/vendor/item` · `/vendor/item/baru` | `vendor/item-list.html` · `item-wizard.html` |
| `/vendor/item/[id]/stok` · `/kalender` | `vendor/stock-management.html` · `item-calendar.html` |
| `/vendor/pesanan` · `/vendor/pesanan/[id]` | `vendor/order-list.html` · `order-detail.html` |
| `/vendor/dispute` | `vendor/dispute-list.html` |
| `/vendor/dispute/[id]` · `/vendor/dispute/baru` | *turunan* `renter/dispute-detail.html` · `dispute-create.html` |
| `/vendor/review/[orderLineId]` | *turunan* `renter/review-form.html` |
| `/vendor/saldo` · `/vendor/penarikan` | *turunan* `renter/balance.html` · `withdrawal.html` |

### Admin — `apps/web/app/(admin)`

| Route | Prototype |
|---|---|
| `/admin/masuk` | *turunan* `public/login.html` |
| `/admin` | `admin/dashboard.html` |
| `/admin/verifikasi-id` | *turunan* `admin/order-list.html` |
| `/admin/verifikasi-id/[id]` | `admin/id-verification-detail.html` |
| `/admin/order` · `/admin/order/[id]` | `admin/order-list.html` · `order-detail.html` |
| `/admin/withdrawal` | `admin/withdrawal.html` |
| `/admin/pengguna-admin` | `admin/admin-users.html` |
| `/admin/member` · `/admin/kategori` · `/admin/item` · `/admin/resolution-center` · `/admin/review` | *turunan* `admin/order-list.html` |
| `/admin/dispute/[id]` | *turunan* `renter/dispute-detail.html` |
| `/admin/platform-settings` | *turunan* `renter/profile.html` |

> **Arti "*turunan*":** PAGE-LIST.md §C menandainya **skip — pola turunan dari X**, lengkap dengan kolom *Delta* yang menyebut apa saja yang berbeda dari halaman induknya. Itu **bukan gap**: pola visualnya sudah ditetapkan, deltanya sudah ditulis. Buka halaman induk, terapkan delta yang tertulis di PAGE-LIST.md, jangan mendesain ulang bebas.

---

## 9.3 Aturan Pencocokan Prototipe

Berlaku di setiap sprint yang menyentuh FE. Sumbernya `docs/design/README.md`; ditulis ulang di sini hanya sebagai daftar periksa, bukan sebagai versi kedua.

| # | Aturan | Bukti yang dicek saat sprint ditutup |
|---|---|---|
| P1 | Setiap halaman memakai **tepat satu** shell: `shell-public` (varian penuh/ramping), `shell-app`, atau `shell-focus` | Nama komponen shell terlihat di kode halaman |
| P2 | Label status **hanya** dari Kamus Status (5 mesin status di `docs/design/README.md`). Satu status = satu kelas badge, berlaku untuk label netral **dan** label aktor | Tidak ada string status yang ditulis inline di komponen |
| P3 | Judul `Toast` **hanya** dari Peta Aksi → Toast. Setiap toast punya pemicu; halaman tanpa aksi tulis tidak punya toast aksi | Tidak ada judul "Perubahan tersimpan" |
| P4 | Dua keluarga badge terpisah: `.badge-*` **hanya** untuk status order; `.badge-attr*` untuk atribut **dan** 4 mesin status non-order | Booking type / cancellation policy tidak pernah berwarna status |
| P5 | Tone tiap tahap `OrderStepper` adalah **proyeksi** kolom `kelas_badge`, bukan pemetaan sendiri | `renting` primary; `overdueNegotiation`/`forfeited`/`dispute`/`returned` warning |
| P6 | Tata letak dua kolom memakai keluarga `.layout-rail*`; **tidak ada** grid dua kolom yang didefinisikan per halaman | Runtuh ke satu kolom di ≤860px |
| P7 | Nilai visual dari `assets/tokens.css` (§6.2 + blok PELENGKAP). **Tidak ada** hex, `rgba()`, durasi mentah, atau `font-size` di luar skala | Grep bersih pada berkas komponen |
| P8 | Daftar renter/vendor pakai `.list-row`; CMS pakai `.table`; **daftar bernilai numerik selalu `.table` + `.mono`** | Kolom angka sejajar pada ledger dan tabel keuangan |

**Utang implementasi yang diwariskan prototipe.** Empat hal berikut sengaja dibiarkan tidak selesai di HTML statis dan **wajib** dikerjakan saat komponennya pertama kali dibuat — bukan ditunda ke S14:

| Utang | Sprint penyelesai |
|---|---|
| `Modal` / `SearchOverlay` / `#exit-guard` belum punya perangkap fokus, belum menutup dengan `Esc`, belum mengembalikan fokus ke pemicu | **S0** |
| `Drawer` (≤860px) belum menggerakkan state — tombolnya ada, toggle-nya belum | **S0** |
| Perilaku fokus saat `Toast` muncul belum ditentukan | **S0** |
| `#exit-guard` hanya mencegat klik `<a>`; tombol *back* peramban dan navigasi router lolos — butuh pencegat router Next.js | **S6** (checkout), dipakai ulang **S8** (reschedule) |

---

## 9.4 Gap Prototipe — Konsolidasi

Yang **tidak** punya prototipe dan **tidak** punya halaman induk untuk diturunkan. Dicatat di sini supaya tidak ada sprint yang diam-diam mendesain bebas lalu menghasilkan permukaan yang tidak pernah disepakati.

| ID | Gap | Sprint | Status |
|---|---|---|---|
| **GAP-01** | **Pilihan renter berikutnya saat item tertahan dispute** (REQ-ORD-29/30 — "tunggu" vs "batal dengan refund 100%"). Tidak ada tombolnya di `renter/order-detail.html`: 16 panel status di sana tidak memuat state ini, dan tidak ada halaman lain yang memuatnya | **S12** | **Terbuka** — butuh keputusan sebelum S12 dieksekusi |
| **GAP-02** | **Template email** (REQ-NTF-01): verifikasi email, reset password, notifikasi overdue. PAGE-LIST §F.2 menyatakan ini "bukan halaman menurut sifatnya" sehingga memang tidak diprototipekan — tetapi tetap permukaan yang dilihat pengguna dan belum punya acuan visual | **S2b** | **Terbuka** — minimal: satu template dasar dari token §6.2 |
| **GAP-03** | **Halaman error publik 404 / 500 / 403.** PAGE-LIST §F.4 + §G no. 1: tidak ada requirement-nya; asumsi PAGE-LIST adalah **tidak dibuat** di MVP | **S15** | **Terbuka** — bila dibuat: satu berkas tiga state, turunan pola kartu terpusat `public/login.html` |
| **GAP-05** | **Pemilih peta / penangkapan koordinat pada form alamat.** §2.2.1 menetapkan `user_addresses.latitude/longitude` **NOT NULL** sebagai dasar haversine ongkir in-house, tetapi tidak ada prototipe yang memuat peta, dan tidak ada halaman induk untuk diturunkan. S1 mengisinya dari **sentroid `districts`** agar kolom tetap NOT NULL dan angkanya nyata (kasar), bukan palsu | **S1 (sementara) → sprint ongkir** | **Terbuka** — akurasi sentroid kecamatan cukup untuk zona jarak kasar; belum cukup untuk ongkir per-kilometer. Butuh keputusan sebelum tarif ongkir dihitung dari jarak sesungguhnya |
| **GAP-06** | **Toast untuk `/akun/bank`.** Peta Aksi → Toast tidak punya baris untuk halaman ini — ia halaman *turunan* `renter/addresses.html`, dan deltanya (PAGE-LIST §C.2 no. 4) hanya menyebut field bank + spanduk gerbang, bukan Toast. Memakai judul milik halaman induk ("Alamat disimpan") jelas salah; menciptakan judul baru melanggar P3 | **S1** | **Terbuka** — S1 memakai `alert` inline sebagai hasil aksi, bukan Toast. Butuh satu baris di Peta Aksi → Toast bila halaman ini memang harus ber-Toast |
| **GAP-04** | **Aksi `approve-value` admin** (`PATCH /admin/items/{id}/approve-value`, §2.4.11) yang membuka blokir publish REQ-ITEM-15(d). Halamannya `admin/item-management.html` berstatus *turunan* `admin/order-list.html`, tetapi kolom & aksinya tidak ada di halaman induk mana pun | **S4** | Delta tertulis di PAGE-LIST §C.4 no. 9 — cukup untuk dikerjakan, konfirmasi bentuk aksinya saat S4 |

> **Aturan gap:** menemukan gap baru saat eksekusi → **catat di tabel ini**, angkat sebagai pertanyaan, lalu kerjakan bagian yang tidak terpengaruh. Jangan mendesain layar baru tanpa persetujuan; jangan pula memblokir seluruh sprint karena satu layar.

---

## 9.5 Runbook per Sprint

Urutan dan dependensi mengikuti §3.2 dan §3.4. Sprint bertanda *(paralel)* boleh dikerjakan bersamaan dengan sprint yang disebut, tetapi tetap menunggu dependensinya sendiri.

### S0 — Fondasi, CI/CD & Design System

**Dependensi:** — (sprint pertama)

**1. FE — komponen, halaman, route**

Tidak ada halaman fitur. Yang dibangun adalah **kerangka** yang dipakai 42 halaman berikutnya. Rujukan prototipe untuk seluruh poin ini adalah dua berkas aset, bukan halaman:

| Yang dibangun | Prototype rujukan | Catatan |
|---|---|---|
| Preset Tailwind dari design token | `docs/design/prototypes/assets/tokens.css` | 89 custom property: §6.2 apa adanya + blok **PELENGKAP**. §6.2 **dilengkapi, tidak direvisi** — jangan ubah nilai yang sudah ada |
| `<AppShell>` (sidebar kanonik + `app-topbar` ber-`<h1>`) | `assets/components.css` → `.app-shell`/`.app-sidebar`/`.app-topbar`/`.app-content`; contoh terpasang di `renter/order-list.html` | Menu sidebar 3 varian: renter, vendor, admin — daftar tautannya ada di §9.2 |
| `<PublicHeader variant="full \| slim">` + `<SiteFooter>` | `public/homepage.html` (penuh) · `public/faq.html` (ramping) · `.site-header`/`.site-footer`/`.footer-grid` | Varian ramping wajib membawa `SearchOverlay`, bukan menghilangkan search |
| `<FocusHeader>` | `renter/checkout.html` · `.focus-header` | Dua jalan keluar: kontekstual + logo |
| 16 komponen §6.2.4 | `assets/components.css` | `Button` `Input` `Select` `DatePicker` `Card` `Badge` `Table` `Modal` `Toast` `Tabs` `Pagination` `EmptyState` `Skeleton` `PriceBreakdown` `RatingStars` `StepWizard` `Timeline` |
| 5 komponen tambahan hasil audit | `assets/components.css` | `OrderStepper` (`renter/order-detail.html`) · `QtyStepper` (`renter/cart.html`) · `Drawer` (≤860px) · `.sticky-cta` · `SearchOverlay` |
| Keluarga tata letak | `.layout-rail` / `-wide` / `-narrow` / `-fluid` / `.layout-aside-left` / `.rail-sticky` | Aturan P6 — tidak boleh ada grid dua kolom per halaman |
| Satu halaman contoh | `public/homepage.html` (versi kerangka: header + footer + hero) | Bukti token terpakai nyata |

> **Utang prototipe yang jatuh tempo di sprint ini:** perangkap fokus + `Esc` + kembalikan fokus untuk `Modal`/`SearchOverlay`; `Drawer` yang benar-benar toggle; perilaku fokus saat `Toast` muncul (§9.3).

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Monorepo | `apps/api`, `apps/web`, `packages/contracts`, `packages/config` | §2.1.4 |
| API bootstrap | NestJS + Fastify; struktur `modules/`, `domain/`, `infra/`, `jobs/`, `common/` | §2.1.4, C5 |
| Data | Prisma + PostgreSQL via Docker Compose; migrasi maju **dan mundur** jalan dari nol | §2.2 (konvensi: `snake_case`, `BIGSERIAL`, `TIMESTAMPTZ`, uang `BIGINT`) |
| Antrean | Redis + BullMQ; registrasi repeatable job saat bootstrap (belum ada job isinya) | §2.1.5 |
| Kontrak error | Filter error global menghasilkan `{ statusCode, error, message, details }`; pemetaan HTTP §2.4.12 | §2.4.12, REQ-ERR-01, KLR-M |
| Port adapter | Interface kosong untuk 8 port; belum ada implementasi nyata | §2.1.6 |
| Kontrak tipe | `packages/contracts` dihasilkan dari OpenAPI (`@nestjs/swagger`) | §2.1.4 |
| CI/CD | 8 workflow §5.3.1; gerbang blokir merge §5.3.2 | §5.3, C6 |

**3. Titik hubung FE↔BE**

| Endpoint/service baru | Entry point UI |
|---|---|
| Satu endpoint contoh yang mengembalikan format error §2.4.12 | Halaman contoh memanggilnya dan menampilkan hasilnya lewat `Toast` varian `danger` — membuktikan jalur error ujung-ke-ujung, bukan hanya bentuk JSON-nya |
| `packages/contracts` | Halaman contoh mengimpor tipe dari sana, bukan mendeklarasikan ulang — sehingga perubahan kontrak gagal di typecheck FE |

**4. Keputusan bisnis yang berlaku**

C1 · C2 · C3 · C5 · C6 · C7 · C8 · KLR-M · REQ-ERR-01, REQ-ERR-02

**5. Test**

Belum ada TC fitur. Yang wajib hijau: pipeline itu sendiri.

- Unit test contoh + integration test contoh (Testcontainers) berjalan di `ci.yml`
- Uji migrasi maju–mundur dari database kosong
- `security.yml`: `npm audit`, secret scanning, CodeQL — hijau
- Harness pengukuran p95 dan penghitung query **terpasang** (dipakai mulai S1), dibuktikan pada endpoint contoh

**6. Kriteria selesai**

- [x] `ci.yml`, `security.yml`, `e2e.yml`, `lighthouse.yml`, `deploy-staging.yml`, `deploy-prod.yml`, `keepalive.yml`, `db-backup.yml` ada — **belum** "hijau ujung ke ujung": repo belum pernah di-push ke `origin`, jadi GitHub Actions belum pernah benar-benar menjalankannya. Setiap langkah yang setara sudah dijalankan **secara lokal** dan hijau (lihat Format Summary poin 1); yang belum terbukti murni butuh push + akun GitHub Actions berjalan
- [ ] Seluruh gerbang §5.3.2 benar-benar **memblokir** merge — belum dibuktikan dengan PR percobaan (belum ada PR sama sekali)
- [x] `npx prisma migrate reset` → migrasi jalan dari nol; migrasi mundur terbukti
- [x] Endpoint contoh mengembalikan bentuk error §2.4.12 persis
- [x] `tsc` bersih di `apps/api`, `apps/web`, `packages/*`; lint bersih
- [x] **Prototipe:** token diambil dari `assets/tokens.css` tanpa mengubah nilai §6.2; `grep` pada berkas komponen menghasilkan **0** hex, **0** `rgba()`, **0** durasi mentah, **0** `font-size` di luar skala (P7)
- [x] **Prototipe:** tiga shell ada dan masing-masing sesuai `docs/design/README.md`; keluarga `.layout-rail*` ada — CSS diporting verbatim dari `components.css` (sudah teraudit responsif); runtuh di ≤860px diverifikasi langsung hanya untuk drawer mobile (480px, lewat Playwright), bukan seluruh breakpoint 860px
- [x] **Prototipe:** `Modal`, `SearchOverlay`, `Drawer`, `Toast` punya perangkap fokus, `Esc`, dan pengembalian fokus — utang §9.3 lunas (dibuktikan Playwright, bukan hanya ditulis)
- [ ] Baseline Lighthouse halaman contoh tercatat; anggaran bundle ditetapkan sebagai angka di `lighthouse.yml` — `lighthouse.yml` menetapkan ambang skor (SEO ≥0.95, performa ≥0.9, aksesibilitas ≥0.9) tetapi **belum pernah dijalankan sungguhan** (butuh GitHub Actions asli); tidak ada baseline tercatat
- [x] `.env.example` tanpa nilai nyata (kedua app) — git history belum diverifikasi dengan pemindai sungguhan (`security.yml`'s secret-scan job belum pernah jalan; hanya satu commit lokal yang ada, tidak diperiksa manual token-per-token)
- [x] Deviasi prototipe (bila ada) tercatat beserta alasannya di Format Summary

**7. Commit**

**Dipecah per modul** — sprint ini menyentuh empat area yang tidak saling bergantung, dan menggabungkannya membuat bisect tidak berguna saat CI mulai rewel:

1. `chore: monorepo scaffold + config packages`
2. `feat(api): nestjs+fastify bootstrap, prisma, redis/bullmq, error filter`
3. `feat(web): design tokens, shells, komponen dasar`
4. `ci: 8 workflow + gerbang blokir merge`

**8. Model & effort**

**Sonnet.** Scaffolding, konfigurasi, dan penerjemahan token CSS → preset Tailwind. Tidak ada aturan bisnis, tidak ada uang, tidak ada konkurensi. Yang dibutuhkan adalah ketelitian mengikuti daftar, bukan penalaran.

#### Format Summary — S0 (dieksekusi 2026-08-22)

> **Catatan tentang versi sebelumnya blok ini.** Sebuah versi terdahulu dari Format Summary ini (dengan tanggal yang sama) mengklaim S0 telah dieksekusi lengkap, padahal saat sesi ini dimulai direktori kerja **hanya berisi `docs/` dan `CLAUDE.md`** — tidak ada `apps/`, tidak ada `package.json`, tidak satu baris kode pun. Ambiguitas itu diangkat ke pemilik proyek (bukan diselesaikan diam-diam); jawabannya: perlakukan isi direktori sebagai kebenaran, abaikan klaim lama, kerjakan S0 sungguhan. Blok di bawah ini menggantikan versi lama sepenuhnya dan hanya melaporkan apa yang benar-benar dijalankan dan diverifikasi pada eksekusi ini.

**1. Kesesuaian vs eksekusi:** Tinggi untuk semua yang bisa diverifikasi lokal — dijalankan sungguhan, bukan hanya ditulis: `tsc --noEmit` bersih di `apps/api`, `apps/web`, `packages/contracts` (root `npm run typecheck --workspaces`); `eslint` bersih di ketiganya, termasuk pembuktian aturan kustom domain-purity (import `@nestjs/common` disisipkan sementara ke `src/domain/`, `eslint` gagal dengan pesan yang benar, lalu dikembalikan); unit test hijau (5/5, termasuk cakupan cabang `domain/` **100%** — ambang gerbang C7 90% aktif di `jest.config.js` dan lulus, bukan sekadar tercatat); integration test hijau (6/6) lewat Testcontainers Postgres nyata — migrasi maju dari kosong, migrasi mundur via `down.sql` terbukti mengembalikan `information_schema.tables` ke nol baris, dan endpoint contoh membuktikan amplop error §2.4.12 ujung-ke-ujung lewat aplikasi Nest+Fastify sungguhan (bukan unit test filter terisolasi); `next build` dan `nest build` sukses; homepage benar-benar di-*serve* dan header/footer/hero terkonfirmasi lewat `curl`; Playwright 3/3 hijau (focus-trap + `Esc` + pengembalian fokus pada `SearchOverlay`, toggle `Drawer` mobile nyata); grep P7 bersih (nol hex/`rgba()`/durasi mentah di kode aplikasi, diverifikasi ulang secara independen, bukan hanya dipercaya dari laporan). CORS antar-origin (FE `:3000` → BE `:3001`) diverifikasi langsung lewat `curl -i` dengan header `Origin` sungguhan, bukan diasumsikan dari kode.

Rendah untuk bagian yang butuh infrastruktur GitHub/hosting nyata — **dan ini bukan sekadar catatan, melainkan gerbang yang belum lulus:** repo belum pernah di-`push` ke `origin` (remote sudah dikonfigurasi ke `github.com/muhroyhan/rentme`, tapi belum pernah dipakai), sehingga **tidak satu pun dari 8 GitHub Actions workflow pernah benar-benar dijalankan oleh GitHub Actions.** Setiap langkah yang setara sudah dijalankan secara lokal dengan perintah yang identik dengan isi workflow-nya (lihat poin 1 di atas), tetapi "hijau ujung-ke-ujung" untuk `ci.yml`/`security.yml`/`e2e.yml`/`lighthouse.yml` di CI sungguhan, dan gerbang §5.3.2 yang benar-benar memblokir merge (dibuktikan PR percobaan), masih terbuka. `deploy-staging.yml`/`deploy-prod.yml`/`keepalive.yml`/`db-backup.yml` benar bentuknya dan memakai guard eksplisit (`TODO(deploy-infra)`, exit 0 bila secret kosong) karena belum ada akun Vercel/Render/Neon/Upstash. Baseline Lighthouse belum tercatat (belum pernah dijalankan sungguhan).

**2. Blocking saat eksekusi:** Tidak ada yang menghentikan pekerjaan. Bug nyata ditemukan dan diperbaiki selama verifikasi:
- **`apps/api` dibangun oleh satu agent latar belakang, `apps/web` oleh agent kedua secara paralel** (dua area independen persis seperti alasan commit terpecah di poin 7 di bawah). Setelah keduanya selesai, agent `apps/web` menemukan (lewat pemeriksaan langsung di browser, bukan membaca kode) bahwa `apps/api` **tidak memanggil `app.enableCors()`** — setiap `fetch` dari browser di origin lain diblokir sebelum body respons pernah dibaca, walau bentuk JSON-nya benar. Ditandai sebagai defek lintas-tim, bukan ditambal diam-diam oleh agent yang menemukannya (di luar cakupannya). Diperbaiki di sesi ini (`main.ts`, `CORS_ORIGIN` env var default `http://localhost:3000`) dan diverifikasi ulang dengan `curl -i -H "Origin: ..."` — sempat salah verifikasi pertama kali karena proses lama masih menempel di port 3001 (`EADDRINUSE` tersembunyi di background log) sehingga curl awal memukul biner lama tanpa CORS; ketahuan setelah membaca log proses, proses lama di-*kill*, diverifikasi ulang dan benar.
- `packages/contracts/package.json` punya `"types": "dist/index.ts"` (seharusnya `.d.ts`) — tidak menyebabkan kegagalan nyata karena `moduleResolution: "bundler"` tetap menemukan `.d.ts` lewat resolusi berkas, tetapi diperbaiki karena salah secara literal.
- Docker Desktop tidak berjalan di awal sesi agent `apps/api` — dinyalakan, lalu migrasi & integration test dijalankan sungguhan terhadap Postgres nyata.
- Prisma menolak `generate` pada schema tanpa model sama sekali — diselesaikan dengan `SystemHeartbeat` (lihat poin 3).
- Circular import antara `queue.module.ts` dan `heartbeat.processor.ts` membuat `@Processor(SCHEDULED_JOBS_QUEUE)` menerima `undefined` saat boot (BullMQ melempar "Queue name must be provided") — dipindahkan ke `queue.constants.ts`.
- `@fastify/static` hilang, menyebabkan `SwaggerModule.setup` gagal saat boot — ditambahkan sebagai dependency.
- `execFileSync('npx', ...)` gagal di Windows tanpa `shell:true` — ditangani dengan `shell: process.platform === 'win32'`.
- `FlatCompat` (eslint) crash pada bug circular-JSON saat menormalkan plugin `react` di bawah ESLint 9 — `apps/web` memakai preset flat `eslint-config-next` langsung, bukan lewat `FlatCompat`.
- npm's install-scripts guard memblokir postinstall Prisma/`@nestjs` (unduhan query engine) — diselesaikan dengan `npm approve-scripts` per paket lalu `npm rebuild` (tercermin di `package.json` root sebagai blok `allowScripts`).

**3. Perubahan dari plan + alasan:**
- **Ditambahkan `SystemHeartbeat` (`system_heartbeats`)** ke `schema.prisma` — tidak ada di §2.2, dan sengaja bukan tabel bisnis. Prisma CLI menolak `generate` pada schema tanpa model sama sekali, sehingga S0 butuh minimal satu model untuk membuktikan mekanisme migrasi. Dipilih agar sekaligus membuktikan sesuatu yang nyata: job BullMQ repeatable (`heartbeat.processor.ts`, tiap 60 detik) menulis baris lewat Prisma, membuktikan rantai BullMQ → Nest DI → Prisma → Postgres tersambung penuh. Tabel ini murni infrastruktur pembuktian, bukan model bisnis S1+.
- **Keputusan fokus Toast diselesaikan secara eksplisit** (utang §9.3): toast TIDAK mengambil fokus — `role="status"` + `aria-live="polite"` saja, karena pesan status sekilas tidak boleh menyita fokus pengguna keyboard/pembaca layar dari apa pun yang sedang mereka kerjakan. Didokumentasikan di `ToastProvider`, bukan placeholder yang perlu dibuka lagi.
- **Gerbang cakupan cabang `domain/` ≥90% (C7) diaktifkan sungguhan di S0**, bukan ditunda ke S1 — `jest.config.js` punya `coverageThreshold` yang benar-benar menggagalkan build di bawah 90%, dan `ci.yml` memanggilnya lewat job tersendiri (`api-unit-and-domain-coverage`) yang harus lulus sebelum `build`. Wajar dilakukan sekarang karena gerbangnya generik (tidak butuh aturan bisnis nyata untuk diuji), dan menundanya berarti S1 harus mengubah infrastruktur CI, bukan hanya menambah kode domain.
- **`ci.yml` menambahkan job bernama `concurrency-tests`** yang untuk saat ini hanya mencetak alasan tidak ada yang diuji (belum ada `item_reservations`/anti-double-booking sampai S5) — dibuat sebagai job bernama tetap sejak S0 agar *branch protection* dapat menunjuk nama job yang stabil dari awal, alih-alih dikonfigurasi ulang saat S5 tiba.
- **CI workflow untuk deploy/keepalive/backup ditulis benar bentuknya tetapi sengaja belum tersambung ke infrastruktur nyata** — repo belum punya akun Vercel/Render/Neon/Upstash (remote GitHub **sudah** ada, berbeda dari asumsi versi lama blok ini). Setiap langkah yang butuh secret memakai guard eksplisit (`TODO(deploy-infra)`, exit 0 bila secret kosong).
- **`e2e.yml` dan `lighthouse.yml` dijalankan terhadap server lokal (`next dev`/`next start` di CI runner)**, bukan preview deployment Vercel — §5.3.1 menyebut "atas preview deployment", tetapi preview itu butuh akun Vercel yang belum ada. Ditandai `TODO(deploy-infra)` di kedua workflow untuk dialihkan ke URL preview begitu akun tersedia; bentuk pengujiannya (Playwright, Lighthouse CI dengan ambang skor) tidak berubah.

**4. Keputusan:** Lanjut ke S1, dengan satu catatan terbuka yang **bukan blocker kode** melainkan tindakan pemilik proyek: repo perlu benar-benar di-`push` ke `origin` dan akun hosting (Vercel/Render/Neon/Upstash) perlu dibuat agar tiga kriteria selesai yang masih `[ ]` di atas (workflow hijau di GitHub Actions sungguhan, gerbang §5.3.2 terbukti lewat PR percobaan, baseline Lighthouse) dapat dipenuhi. Ini keputusan/tindakan yang butuh akun, bukan kode, dan ditandai jelas sebagai TODO alih-alih diam-diam diasumsikan selesai — sama seperti versi sebelumnya blok ini berniat melakukan, hanya kali ini benar-benar didukung oleh kode yang ada di direktori kerja.

---
### S1 — Autentikasi & Identitas

**Dependensi:** S0 (butuh CI, migrasi, kontrak error)

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/masuk` | Kartu auth, form email+password, tautan lupa password | `public/login.html` — termasuk **Toast sistem `warning` "Sesi berakhir"** yang muncul saat tiba di halaman setelah sesi habis |
| `/daftar` | Form registrasi, Toast `danger` "Email sudah terdaftar" | `public/register.html` |
| `/verifikasi-telepon` | Input OTP, Toast `success` "Kode terkirim" + `danger` "Kode salah" | `public/verify-phone-otp.html` — kode demo tampil di UI (`OtpProvider` stub, §2.1.6) |
| `/verifikasi-email` | Tiga state: berhasil · token kedaluwarsa · kirim ulang | ***turunan*** `public/login.html` (PAGE-LIST §C.1 no. 9) |
| `/lupa-password` | Satu field email + konfirmasi pengiriman | ***turunan*** `public/login.html` (no. 10) |
| `/reset-password` | Dua field password + state token kedaluwarsa (401) | ***turunan*** `public/login.html` (no. 11) |
| `/akun/profil` | PII tersamar + tombol "Ubah" (pola Shopee); bagian Peran akun, Informasi akun, Keamanan | `renter/profile.html` |
| `/akun/alamat` | Daftar alamat, form modal, penanda **Utama** (`badge-attr`), Toast "Alamat disimpan"/"Alamat dihapus" (hapus **tanpa** konfirmasi — terpulihkan) | `renter/addresses.html` |
| `/akun/bank` | Field bank/nomor rekening/nama pemilik + spanduk gerbang "wajib sebelum withdraw" | ***turunan*** `renter/addresses.html` (PAGE-LIST §C.2 no. 4) |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `users`, `user_auth_providers`, `user_addresses`, `user_bank_infos` | §2.2.1 |
| Module | `modules/auth`, `modules/users` | §2.1.4 |
| Endpoint | `POST /auth/register` · `/auth/otp/request` · `/auth/otp/verify` · `/auth/login` · `/auth/refresh` · `/auth/email/verify` · `/auth/password/forgot` · `/auth/password/reset` · `GET /me` | §2.4.1 |
| Endpoint | `GET/POST/PATCH/DELETE /me/addresses` (partial-unique menjamin satu primary) · `GET/POST /me/bank-infos` | §2.4.2 |
| Adapter | `OtpProvider` **stub** — kode dikembalikan sebagai `demo_code` pada mode demo | §2.1.6, KLR-J |
| Error | Email/telepon duplikat → **409** (bukan 404/400) | §2.4.12, KLR-M |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /auth/register` | Tombol "Lanjutkan ke verifikasi" di `/daftar` |
| `POST /auth/otp/request` · `/verify` | "Kirim ulang kode" dan submit OTP di `/verifikasi-telepon` |
| `POST /auth/login` | Tombol Masuk di `/masuk` |
| `POST /auth/refresh` | Interceptor HTTP di `apps/web/lib` — bukan tombol; kegagalan refresh memicu Toast "Sesi berakhir" di `/masuk` |
| `POST /auth/email/verify` | Halaman `/verifikasi-email` saat dibuka dari tautan email |
| `POST /auth/password/forgot` · `/reset` | Form di `/lupa-password` dan `/reset-password` |
| `GET /me` | `<AppShell>` memuatnya untuk nama, `identity_status`, dan `balance_cents` di topbar/sidebar |
| `GET/POST/PATCH/DELETE /me/addresses` | Daftar + form modal + tombol hapus di `/akun/alamat` |
| `GET/POST /me/bank-infos` | Form di `/akun/bank`; **gerbang** yang dirujuk `/penarikan` di S13 |

**4. Keputusan bisnis yang berlaku**

REQ-AUTH-01 (email/password saja), 03, 04, 05, 06, 07, 08, 11 · REQ-ADDR-01, 02, 07 · REQ-FIN-03, 09 (bank info, gerbangnya baru aktif di S13) · REQ-ERR-01 · KLR-K · KLR-M · C1

**5. Test**

| Kelompok | ID |
|---|---|
| Token & sesi | **TC-TOK-01 s/d 09** *(ditambahkan ke §4.3.11 untuk sprint ini)* |
| Security | TC-SEC-09, TC-SEC-10, TC-SEC-11 |
| Otorisasi | TC-AUT-08 (user melihat order milik orang lain — jalur `GET /me` & guard dasar) |
| E2E | **E2E-01** paruh pertama: registrasi → OTP → verifikasi email → login |

**6. Kriteria selesai**

- [ ] Test hijau: TC-TOK-01…09, TC-SEC-09, TC-SEC-10, TC-SEC-11, TC-AUT-08; E2E-01 paruh pertama
- [ ] Cakupan cabang `domain/` ≥ 90% untuk aturan yang masuk domain sprint ini
- [ ] `tsc` + lint bersih di `apps/api`, `apps/web`, `packages/contracts`
- [ ] **Otorisasi terverifikasi langsung**, bukan diasumsikan dari wrapper: `GET /me`, `/me/addresses`, `/me/bank-infos` diuji dengan token milik user lain → **403**; test arsitektur TC-SEC-14 mendeteksi route baru tanpa dekorator otorisasi
- [ ] Argon2id dipakai; refresh token tersimpan **hashed** (TC-TOK-07); token sekali pakai (TC-TOK-03, 05)
- [ ] Pesan error diseragamkan sehingga tidak membocorkan keberadaan akun (TC-SEC-09)
- [ ] Rate limit terpasang di login, OTP, dan reset (TC-SEC-10)
- [ ] ⚡ p95 login < 300 ms, diukur — anggaran hashing dipisahkan dan dicatat tersendiri
- [ ] **N+1 / indeks:** daftar alamat dan `GET /me` diukur penghitung query; indeks unik pada `users.email` dan `users.phone_number` ada
- [ ] **Prototipe dicocokkan:** `public/login.html`, `register.html`, `verify-phone-otp.html`, `renter/profile.html`, `renter/addresses.html`; tiga halaman turunan mengikuti delta PAGE-LIST §C.1 no. 9–11 dan §C.2 no. 4
- [ ] Judul Toast persis dari Peta Aksi → Toast (P3): "Sesi berakhir", "Email sudah terdaftar", "Kode terkirim", "Kode salah", "Alamat disimpan", "Alamat dihapus", "Profil disimpan"
- [ ] C9: seeder diperbarui — akun demo renter dapat login
- [ ] Deviasi prototipe tercatat beserta alasannya

**7. Commit**

**Dipecah dua** — batas modul jelas dan yang kedua tidak mengubah yang pertama:

1. `feat(auth): register, login, refresh, verifikasi email & reset password, OTP stub`
2. `feat(account): profil, alamat, bank info`

**8. Model & effort**

**Opus, effort sedang.** Bukan sprint uang/ketersediaan, tetapi seluruh isinya adalah permukaan serangan: siklus hidup token, penyimpanan hash, rate limit, dan pesan error yang tidak boleh membocorkan keberadaan akun. Kesalahan di sini tidak muncul sebagai bug — ia muncul sebagai kebocoran. Sonnet cukup untuk form-nya; yang tidak cukup adalah untuk memutuskan apa yang boleh dibalas server saat login gagal.

#### Format Summary — S1 (dieksekusi 2026-08-22)

**1. Kesesuaian vs eksekusi:** Tinggi. Seluruh gerbang poin 6 dijalankan sungguhan, bukan dinyatakan:

| Gerbang | Bukti terukur |
|---|---|
| TC-TOK-01…09, TC-SEC-09/10/11, TC-AUT-08 | **48 test integrasi hijau** terhadap PostgreSQL nyata (Testcontainers) + Nest/Fastify nyata dengan pipe, filter, dan guard yang sama seperti `main.ts` |
| Cakupan cabang `domain/` | **100%** (gerbang 90%) — 44 unit test, ambang kini aktif di `jest.unit.config.js` |
| `tsc` + lint | Bersih di `apps/api`, `apps/web`, `packages/contracts` |
| Otorisasi diuji langsung | Token **milik user lain** pada `/me/addresses` & `/me/bank-infos` → **403 `NO_DATA_FOUND`**, identik dengan respons untuk id yang tidak ada; baris korban terbukti tidak berubah |
| TC-SEC-14 | Test arsitektur menelusuri **seluruh** handler terdaftar. **Dibuktikan benar-benar gagal**: satu `@Public()` liar disisipkan ke `GET /me/addresses` → 2 test merah menyebut route-nya; lalu dikembalikan |
| Argon2id + refresh hashed | `password_hash` cocok `^\$argon2id\$`; seluruh `token_hash` cocok `^[0-9a-f]{64}$` dan ≠ token mentah |
| Token sekali pakai | Pemakaian kedua token email & reset → 401; replay refresh → seluruh family dicabut, termasuk token hasil rotasi yang sah |
| Pesan tidak membocorkan akun | Respons login untuk email tak dikenal vs. password salah dibandingkan dengan `toEqual` — **byte-identik** |
| Rate limit | Suite tersendiri dengan throttler **menyala**: ≤10 dari 20 percobaan login mencapai pemeriksaan password, sisanya 429 |
| ⚡ p95 login | **16,1 ms** (n=60, gerbang <300 ms). Anggaran hashing dipisahkan: Argon2id verify p95 **11,1 ms** dari 16,1 ms |
| N+1 / indeks | Daftar 5 alamat = **≤3 query** lewat header `x-query-count`; unik `users.email` (CITEXT) & `users.phone_number` ada |
| Prototipe | 6 halaman auth + 3 halaman akun; grep pada kode aplikasi: **0** hex, **0** `rgba()`, **0** durasi mentah, **0** `font-size` di luar skala (P7) |
| Judul Toast (P3) | Persis dari Peta Aksi → Toast: "Sesi berakhir", "Email sudah terdaftar", "Kode terkirim", "Kode salah", "Alamat disimpan", "Alamat dihapus", "Profil disimpan" |
| C9 seeder | `npm run seed` → 20 kecamatan + 4 akun demo; `renter@rentme.demo` **benar-benar login** (dibuktikan lewat `curl`, bukan asumsi) |
| E2E-01 paruh pertama | Hijau di Playwright, bersama kaskade kota→kecamatan dan uji `Esc` + pengembalian fokus pada modal alamat |

**2. Blocking saat eksekusi:** Tidak ada yang menghentikan pekerjaan. Empat bug nyata ditemukan **karena** verifikasi dijalankan, bukan lewat pembacaan kode:

- **`JwtModule.register` membaca secret saat modul di-*import*, bukan saat diinstansiasi.** Akibatnya penanda tangan dan pemverifikasi bisa memakai secret berbeda, dan setiap token yang baru diterbitkan ditolak sebagai tidak sah. Diperbaiki lewat `registerAsync` + `auth.config.ts` yang membaca saat pemanggilan, sekaligus **gagal cepat** bila secret kosong di produksi (sebelumnya diam-diam memakai nilai default yang tertulis di repositori ini).
- **`components/ui/Field` (warisan S0) merender `<label>` tanpa `htmlFor`.** Setiap input di aplikasi tidak punya nama aksesibel dan klik pada label tidak melakukan apa-apa. Tertangkap karena `getByLabel` Playwright tidak menemukan satu pun field — persis yang dialami pembaca layar. Diperbaiki dengan id ter-generate + `aria-describedby`/`aria-invalid` lewat context.
- **`nest build` ikut mengompilasi `test/`**, sehingga entry point pindah ke `dist/src/main.js` dan `npm start` serta `node dist/main.js` di `e2e.yml` rusak diam-diam. Diperbaiki dengan `tsconfig.build.json`.
- **`overrideGuard(ThrottlerGuard)` tidak berpengaruh pada guard yang diikat lewat `APP_GUARD`**, sehingga suite integrasi kehabisan kuota registrasi. Diganti dengan `skipIf` milik ThrottlerModule yang **mensyaratkan `NODE_ENV=test`**, agar jalan pintasnya tidak mungkin dibuka di lingkungan ter-deploy.

**3. Perubahan dari plan + alasan.** Tiga pertentangan diangkat **sebelum** kode ditulis dan diputuskan pemilik proyek; sisanya adalah konsekuensi yang mengikutinya. Seluruhnya sudah dituliskan balik ke dokumen, bukan hanya ke kode.

- **TC-SEC-09 dipersempit ke login & lupa-password (dokumen §4.6 diperbarui).** Bunyi aslinya — registrasi tidak boleh mengungkap email sudah ada — bertabrakan langsung dengan §2.4.12, KLR-M, REQ-AUTH-07, TC-TOK-09 ("pasangan TC-SEC-09 untuk email"), dan Toast "Email sudah terdaftar" di `register.html`. **Registrasi tetap 409 eksplisit** (dilindungi rate limit 5/menit); non-enumerasi ditegakkan keras di login (satu pesan, satu status, **dan waktu respons sama** lewat hash palsu untuk akun yang tidak ada) dan di lupa-password (selalu 202).
- **`cities`/`districts` ditarik maju dari S3 ke S1** (§2.2.1 diberi catatan). `user_addresses.district_id` adalah FK NOT NULL dan REQ-ADDR-07 menuntut kaskade yang sudah tampil di form S1. Dibangun sebagai data referensi saja; S3 tetap memiliki seluruh tabel sisi toko.
- **`latitude`/`longitude` diisi dari sentroid kecamatan** — dicatat sebagai **GAP-05** di §9.4. Tidak ada prototipe berpemilih peta dan tidak ada halaman induk untuk diturunkan, sehingga membuatnya sendiri akan melanggar aturan gap. Sentroid menjaga kolom tetap NOT NULL dengan angka yang nyata (kasar), bukan nilai palsu yang diam-diam merusak haversine.
- **`postal_code` ditambahkan ke `user_addresses`** (nullable) — ada di prototipe, tidak ada di §2.2.1. **`recipient_name`/`recipient_phone` ditambahkan ke form** — ada di §2.2.1, tidak ada di prototipe. Keduanya dihormati; prototipe dianggap kurang lengkap, bukan salah.
- **Form alamat dibuat `Modal`, bukan kartu inline.** `renter/addresses.html` merender form sebagai kartu di bawah daftar, tetapi **PAGE-LIST §C.2 no. 2 dan §9.5 S1 sama-sama menyebut "form modal"**. Dua sumber lawan satu; markup prototipe yang menyimpang dari deskripsinya sendiri. Memakai `Modal` juga memakai ulang perangkap fokus/`Esc` yang sudah lunas di S0.
- **Empat tabel token ditambahkan ke §2.2.1** — §2.2 tidak mendefinisikannya sama sekali, sementara §3.3 menuntut refresh hashed, token sekali pakai, dan rotasi. Tidak mungkin memenuhi gerbangnya tanpa tabel.
- **`PATCH /me` dan `POST /auth/logout` ditambahkan ke §2.4.1** — keduanya tidak terdaftar tetapi dituntut permukaan yang ada: tombol "Simpan Perubahan" + Toast "Profil disimpan", dan tautan "Keluar" di sidebar. `PATCH /me` sengaja **hanya** menerima `full_name`; email/telepon punya alur verifikasi sendiri (REQ-AUTH-02) dan ditolak di sini.
- **Sidebar `AppShell` dilengkapi** menjadi 3 kelompok `<details>` sesuai prototipe + §9.2 (S0 hanya menaruh 4 tautan datar sebagai kerangka).
- **`styles/patterns.css` baru.** Pola auth-card/OTP/profil/alamat ditulis prototipe di blok `<style>` per halaman. Dipromosikan ke lapisan bersama sesuai kriteria components.css sendiri ("muncul di ≥3 halaman"), **tanpa menyentuh `components.css`** yang harus tetap salinan persis prototipe.

**4. Catatan yang diteruskan ke sprint berikutnya** (bukan blocker S1):

- **Penamaan `pending` vs `pendingReview`.** §2.2.1 memakai `pending` pada enum `identity_status`; Kamus Status di `docs/design/README.md` memakai `pendingReview`. S1 mengikuti enum (§2.2.1 adalah otoritas skema) dan memetakan labelnya dari kamus. **S2 memiliki transisi ini** dan sebaiknya menyeragamkan ejaannya.
- **Token disimpan di `localStorage`, bukan cookie httpOnly.** Pilihan sadar dan sementara: frontend (Vercel) dan backend (Render) belum berbagi domain induk, sehingga cookie lintas-situs belum bisa dipakai (§5.2.1). Risikonya diperkecil — bukan diabaikan — oleh rotasi tiap pakai + pencabutan family saat replay. Migrasi ke cookie adalah tindak lanjut yang diketahui, bukan jalan pintas yang terlupa.
- **`emailVerificationToken` dan `resetToken` dikembalikan di body respons** selama S2b (adapter email) belum ada, ditampilkan sebagai afordans demo yang jujur — sama pola dengan `demo_code` OTP. **Wajib dicabut saat S2b mendarat.**
- **OTP publik + `demo_code`.** §2.4.1 mendefinisikan endpoint OTP berdasarkan `phone_number` tanpa login, dan stub mengembalikan kodenya; artinya kepemilikan telepon belum benar-benar dibuktikan. Dapat diterima hanya karena setiap lingkungan proyek ini adalah demo dan UI menyatakannya terang-terangan (§7.2.4). Mengganti adapter dengan provider nyata membuat `demo_code` kosong dan faktornya nyata, tanpa perubahan di atas adapter.

**5. Keputusan:** Lanjut ke S2. Tidak ada isu terbuka di dalam lingkup S1; GAP-05 sudah tercatat dan tidak menghalangi sprint mana pun sebelum tarif ongkir berbasis jarak dihitung.

---
### S2 — KYC & CMS Shell

**Dependensi:** S1 (`identifications.user_id`; CMS butuh login)
**Kenapa digabung:** verifikasi ID dilakukan lewat CMS, sehingga keduanya tidak dapat didemokan terpisah.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/akun/identitas` | Pemilih tipe identifikasi (individual/company), nomor identitas, 3 slot unggah (`.upload-slot`), badge `badge-attr` mesin **Verifikasi**, Toast `success` "Dokumen terkirim" + `danger` "Berkas ditolak sistem" | `renter/identification.html` — termasuk tombol `.demo-fail` "Lihat contoh gagal" (**afordans prototipe, tidak ikut ke produksi**) |
| `/admin/masuk` | Kartu auth identitas visual CMS, **tanpa** tautan registrasi | ***turunan*** `public/login.html` (PAGE-LIST §C.4 no. 1) |
| `/admin` | Shell CMS: sidebar admin 11 tautan, KPI grid, panel **Job Terjadwal** + Aktivitas Terbaru | `admin/dashboard.html` — panel job baru berisi data nyata di S11; di S2 cukup kerangkanya |
| `/admin/verifikasi-id` | Tabel padat (`.table`), kolom tipe + tanggal ajuan + `identity_status`, filter default "menunggu tinjauan", `EmptyState` | ***turunan*** `admin/order-list.html` (PAGE-LIST §C.4 no. 5) |
| `/admin/verifikasi-id/[id]` | `.doc-viewer` 3 dokumen, `.layout-rail`, tombol ✓ Verifikasi / ✕ Tolak, Toast "Identitas disetujui"/"Identitas ditolak" | `admin/id-verification-detail.html` |
| `/admin/pengguna-admin` | Matriks izin per modul, `EmptyState`, Toast "Admin ditambahkan" + `danger` "Email sudah dipakai" | `admin/admin-users.html` |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `identifications`, `identification_documents`, `admin_users`, `admin_module_permissions` | §2.2.1 |
| Module | `modules/identifications`, `modules/admin` (+ guard izin modul) | §2.1.4 |
| Endpoint | `POST/GET /me/identifications` (3 dokumen sesuai `type`) | §2.4.2 |
| Endpoint | `GET/PATCH /admin/identifications/{id}` · `CRUD /admin/admin-users` | §2.4.11 |
| Adapter | `ObjectStorage` **nyata** (R2/Supabase), bucket **privat** + signed URL berumur pendek | §2.1.6 |
| Adapter | `IdentityVerifier` (Dukcapil) mock — port aktif, jalur Fase 2 | §2.1.6, KLR-J |
| Guard | Izin per modul CMS dengan **default deny** | §1.4.4, §2.5.7 |
| Domain | Transisi `identity_status`: `unverified → pendingReview → verified \| rejected` | §2.2.1, KLR-K |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /me/identifications` | Tombol "Kirim untuk verifikasi" di `/akun/identitas` |
| `GET /me/identifications` | Panel status di `/akun/identitas`; badge `identity_status` di `<AppShell>` dan di gerbang buka toko (S3) & checkout (S7) |
| `GET /admin/identifications` (daftar) | Tabel di `/admin/verifikasi-id` |
| `GET/PATCH /admin/identifications/{id}` | Tombol ✓ Verifikasi dan ✕ Tolak di `/admin/verifikasi-id/[id]` |
| `CRUD /admin/admin-users` | Form tambah admin + matriks izin di `/admin/pengguna-admin` |
| Signed URL dokumen | `.doc-viewer` di `/admin/verifikasi-id/[id]` — satu-satunya permukaan yang boleh menampilkan dokumen KYC |

**4. Keputusan bisnis yang berlaku**

REQ-KYC-01, 02, 03, 05, 06, 09 · REQ-CMS-01, 03, 04, 05, 08, 09, 10 · REQ-AUTH-11 · KLR-K · C1
*Tidak berlaku di sprint ini:* REQ-KYC-04 (OCR, `[DISABLED]`) · REQ-KYC-07 (Dukcapil, Fase 2) · REQ-AUTH-09 (ban user, Fase 2)

**5. Test**

| Kelompok | ID |
|---|---|
| Security | TC-SEC-07, TC-SEC-08, TC-SEC-13 |
| Otorisasi | TC-AUT-05, TC-AUT-06 |
| Cron (jadwal 24 jam `pendingVerification`, jalur admin) | TC-CRN-10 — jobnya sendiri baru dipasang di S11; di S2 diuji sebagai aturan domain |
| E2E | **E2E-01** paruh kedua: upload KYC → admin verifikasi → siap menyewa |

**6. Kriteria selesai**

- [ ] Test hijau: TC-SEC-07, 08, 13; TC-AUT-05, 06; TC-CRN-10 (aturan domain); E2E-01 utuh
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi terverifikasi langsung:** admin tanpa izin modul → **403** pada endpoint modul itu (TC-AUT-05, bukan disimpulkan dari sidebar yang tidak menampilkan menu); admin ter-block tidak dapat login (TC-AUT-06); renter A tidak dapat membaca `identifications` milik renter B
- [ ] Guard izin modul **default deny** — modul yang belum didaftarkan ditolak, bukan diizinkan
- [ ] Dokumen KYC di bucket privat; akses langsung URL objek ditolak (TC-SEC-07); signed URL kedaluwarsa ditolak (TC-SEC-08); nama file diacak; MIME & ukuran divalidasi (TC-SEC-13)
- [ ] ⚡ Upload multipart **streaming** — dibuktikan tidak buffer penuh di memori; thumbnail dihasilkan asinkron lewat BullMQ
- [ ] **N+1 / indeks:** daftar `/admin/verifikasi-id` diukur penghitung query; indeks pada `identifications(identity_status, created_at)` ada
- [ ] Upload 3 dokumen → admin verifikasi → `identity_status = verified` terbukti ujung ke ujung
- [ ] **Prototipe dicocokkan:** `renter/identification.html`, `admin/id-verification-detail.html`, `admin/dashboard.html`, `admin/admin-users.html`; dua halaman turunan mengikuti delta PAGE-LIST §C.4 no. 1 & 5
- [ ] Badge memakai mesin **Verifikasi** (`badge-attr`, `-ok`, `-alert`) — bukan warna status order (P2, P4); label `pendingReview` **hanya** "Menunggu Tinjauan Admin", satu varian
- [ ] `.demo-fail` **tidak** ikut ke produksi
- [ ] C9: seeder diperbarui — akun demo admin + satu pengajuan KYC menunggu tinjauan
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah tiga** — KYC dan CMS adalah dua modul, dan storage adalah infrastruktur yang dipakai lagi oleh dispute (S12):

1. `feat(infra): object storage adapter + signed URL + validasi upload`
2. `feat(kyc): identifications, dokumen, status identitas`
3. `feat(admin): CMS shell, guard izin modul, ID verification, access control`

**8. Model & effort**

**Opus, effort sedang.** Guard izin modul **default deny** dan bucket privat ber-signed-URL adalah dua keputusan yang salahnya tidak terlihat dari layar: sistem tetap tampak berfungsi ketika izinnya terlalu longgar. Sisanya (form, tabel, matriks) memang pekerjaan Sonnet, tetapi memisahkan sprint ini menjadi dua model membuat batasnya kabur dan justru menambah risiko.

#### Format Summary — S2 (dieksekusi 2026-08-22)

**1. Kesesuaian vs eksekusi:** Tinggi. Seluruh gerbang poin 6 dijalankan, bukan dinyatakan:

| Gerbang | Bukti terukur |
|---|---|
| TC-SEC-07, 08, 13 | Hijau di dua lapis: kontrak storage (`storage.integration.spec.ts`) **dan** lewat route yang benar-benar melayani berkas — tanpa tanda tangan → 403, tanda tangan palsu → 403, tanda tangan sah tapi kedaluwarsa → 403, berkas sah → 200 |
| TC-AUT-05 | Admin tanpa izin modul → **403**, dan pesannya **tidak menyebut modul yang kurang**. Diuji juga: admin tanpa izin apa pun ditolak di seluruh modul, dan pencabutan izin langsung berlaku pada **token yang sama** tanpa menunggu kedaluwarsa |
| TC-AUT-06 | Admin ter-block ditolak login dengan error **identik** dengan kredensial salah; token yang sudah terbit berhenti berlaku pada permintaan berikutnya |
| TC-CRN-10 | Diuji sebagai aturan domain murni: verifikasi jam ke-23 → `awaitingConfirmation`, **dan** job yang baru jalan jam ke-30 tetap menghasilkan jawaban yang sama (idempoten berbasis state, §2.1.5) |
| E2E-01 utuh | 11 test Playwright hijau: registrasi → OTP → login → unggah 3 dokumen → admin verifikasi → **Terverifikasi**; plus penolakan beralasan, sidebar admin berizin terbatas, dan TC-SEC-13 lewat peramban |
| `tsc` + lint | Bersih di tiga workspace |
| Guard default deny | Route `/admin/*` tanpa `@RequireModule` **ditolak**, bukan diizinkan; ditegakkan runtime oleh guard **dan** build-time oleh TC-SEC-14 yang kini juga memeriksa seluruh route admin |
| Bucket privat | Objek ditulis ke direktori yang tidak pernah di-`@fastify/static`; kunci yang mencoba keluar dari root ditolak; nama berkas unggahan dibuang seluruhnya (kunci = `kyc/{user_id}/{uuid}.{ext}`) |
| MIME & ukuran | Keputusan diambil dari **byte hasil sniffing**, header klien hanya dipakai untuk menolak ketidakcocokan. Diuji dengan PE header ber-nama `.jpg`, PDF, berkas kosong, dan JPEG asli >5 MB |
| ⚡ Upload streaming | Dibuktikan **deterministik**, bukan lewat sampling heap: adapter perekam mencatat apa yang benar-benar diterimanya — banyak potongan terbatas, **tidak pernah** satu buffer sebesar berkas |
| Thumbnail asinkron | Job BullMQ ber-`jobId` idempoten per dokumen; kegagalannya membiarkan `thumbnail_url` NULL dan penampil admin jatuh ke dokumen penuh — thumbnail tidak pernah memblokir tinjauan |
| N+1 / indeks | Daftar `/admin/verifikasi-id` = **≤3 query** lewat `x-query-count`; indeks `identifications(status, created_at)` ada |
| Cakupan `domain/` | **100%** cabang (gerbang 90%), 105 unit test |
| Badge | Memakai mesin **Verifikasi** (`badge-attr`/`-ok`/`-alert`), bukan warna status order (P2, P4); label `pendingReview` hanya satu varian |
| `.demo-fail` | Tidak ikut ke produksi — tombol "Lihat contoh gagal" tidak dibuat; jalur gagalnya diuji dengan berkas yang benar-benar ditolak |
| C9 seeder | 2 admin demo (11 modul vs. **2 modul**) + 1 pengajuan KYC menunggu tinjauan; kedua admin benar-benar login di E2E |

**2. Blocking saat eksekusi:** Tidak ada yang menghentikan pekerjaan. Enam masalah nyata ditemukan **karena** dijalankan:

- **`for await` + `break` menghancurkan stream sumber.** Membaca "head" untuk sniffing lalu keluar dari loop memanggil `stream.return()`, dan sisa berkasnya kemudian gagal dengan `ERR_STREAM_PREMATURE_CLOSE`. Diganti dengan `.read()` di atas `PassThrough`.
- **Head tidak terbatas.** Akumulasi per-potongan berarti satu potongan besar dari sumber membuat "head" = seluruh berkas — diam-diam menghidupkan lagi buffering yang justru ingin dihindari. Kelebihannya kini di-`unshift` kembali; ketahuan **karena** test chunking, bukan lewat pembacaan kode.
- **Test app dan `main.ts` mengonfigurasi diri sendiri-sendiri.** Test berjalan pada aplikasi tanpa multipart: unggahan menghasilkan 500 dan test yang menuntut 401 sebenarnya tidak mengukur apa pun. Dijadikan satu di `configure-app.ts`.
- **Dua salinan `fastify`** (root vs. yang dipin `@nestjs/platform-fastify`) membuat tipe plugin multipart tak terdamaikan; versi dipin agar dedupe. Augmentasi `declare module 'fastify'` milik `@fastify/multipart` tetap tidak sampai karena npm menaruh plugin di root sementara `fastify` di `apps/api/node_modules` — dideklarasikan satu metode secara lokal, memakai ulang `MultipartFile` aslinya, alih-alih `any`.
- **`prisma/seed` tidak pernah di-typecheck** (`include` hanya `src` dan `test`), sehingga nilai enum `pending` yang basi lolos typecheck bersih dan baru gagal saat seeder dijalankan. Kini ikut di-typecheck.
- **Rate limit asli menggagalkan E2E.** Suite mendaftarkan satu user per perjalanan dan wajar menabrak batas 5/menit. Dipakai jalan keluar yang sudah ada dan sudah dijaga (`RENTME_DISABLE_RATE_LIMIT` + `NODE_ENV=test`), bukan mekanisme kedua; batas aslinya tetap dibuktikan di `rate-limit.integration.spec.ts`.

**3. Perubahan dari plan + alasan.** Dua pertentangan diangkat **sebelum** kode ditulis dan diputuskan pemilik proyek; sisanya konsekuensi yang mengikuti. Semua sudah ditulis balik ke dokumen.

- **`pending` → `pendingReview` (§2.2.1 diperbarui).** Carry-forward S1 diselesaikan sesuai keputusan: Kamus Status adalah otoritas penamaan. Migrasinya **ditulis tangan** menimpa keluaran `prisma migrate diff` — Prisma memancarkan pola buat-tipe-baru-lalu-tukar dengan cast `::text::`, yang **gagal pada setiap baris yang masih bernilai `pending`**, dan seeder membuat satu. `ALTER TYPE ... RENAME VALUE` mengganti label di tempat; diperiksa dengan membaca isi tabel setelahnya. `identifications.status` tetap `pending` — itu enum berbeda untuk catatan per-pengajuan, tanpa state `unverified`, sehingga tidak ambigu.
- **ObjectStorage: adapter S3 nyata + fallback lokal**, dipilih dari ada-tidaknya kredensial, bukan dari `NODE_ENV`. Belum ada akun R2/Supabase yang disediakan, sehingga "nyata" dipenuhi sebagai **kode yang benar dan siap pakai** dan bukan sebagai bucket yang berjalan. Adapter lokal **bukan mock**: ia menegakkan kontrak yang sama (privat, hanya terbaca lewat signed URL berumur pendek), sehingga TC-SEC-07/08 menguji perilaku sungguhan. Catatan C6: `@aws-sdk/client-s3` dipakai murni sebagai klien protokol S3 terhadap endpoint non-AWS — C6 melarang AWS sebagai infrastruktur, bukan format kawat yang setiap object store free-tier terapkan; menulis sendiri SigV4 juga akan melanggar C5.
- **`POST /me/identifications/documents` ditambahkan** (§2.4.2 diperbarui) — peramban tidak bisa mengirim tiga berkas + form sebagai satu permintaan atomik. Kunci yang dikirim balik diperiksa berada di bawah prefiks pemanggil sendiri.
- **`admin_refresh_tokens` ditambahkan** (§2.2.1 diperbarui) — bukan kolom di `refresh_tokens`, karena satu tabel berarti satu jalur pencarian yang bisa mengembalikan principal jenis yang salah.
- **`identification_documents.thumbnail_url` ditambahkan** untuk penampil admin.
- **Enum modul memakai 11 modul MVP**, bukan "14" seperti tertulis di §2.2.1. §1.4.4 sebenarnya mendaftar 15 baris (11 MVP + 4 Fase 2–3); 11 itu juga persis jumlah kolom matriks di prototipe. Catatan koreksi ditulis di §2.2.1.
- **Aturan tambahan yang tidak diminta plan tetapi tersirat:** admin tidak boleh memblokir dirinya sendiri maupun mencabut izin Access Control miliknya sendiri — keduanya mengunci pemegang terakhir dari satu-satunya layar yang bisa membatalkannya, dan pemulihannya berarti menyunting basis data langsung.
- **KPI dashboard yang modulnya belum ada dikembalikan `null`, bukan `0`**, dan ditampilkan sebagai `—`. Panel Job Terjadwal menyatakan "belum aktif — dipasang di S11" alih-alih menampilkan "✓ Sukses" untuk job yang belum ada. Dashboard yang berbohong lebih buruk daripada dashboard yang kosong, terlebih ketika §5.2.3 justru ingin keterlambatan job terlihat.
- **Deviasi prototipe:** tombol `.demo-fail` ("Lihat contoh gagal") di `renter/identification.html` dan `admin/admin-users.html` **tidak** dibuat — §9.5 menyatakannya afordans prototipe. Jalur gagalnya tetap diuji, dengan berkas yang benar-benar ditolak. Sidebar admin memakai **satu** entri *Withdrawal* untuk dua modul (PAGE-LIST §C.4 no. 7), sehingga 11 modul izin tampil sebagai 10 tautan.

**4. Catatan yang diteruskan** (bukan blocker S2):

- **Bucket nyata belum disediakan.** Adapter S3 ada dan benar, tetapi belum pernah dijalankan terhadap R2/Supabase sungguhan. Menyalakannya hanya perlu mengisi empat variabel `OBJECT_STORAGE_*`; sampai itu terjadi, klaim "sudah teruji terhadap penyedia nyata" **belum** boleh dibuat.
- **Dukcapil (`IdentityVerifier`) masih mock dan belum dipanggil dari alur mana pun.** Port-nya aktif dan mock-nya sengaja bisa gagal (§2.1.6), tetapi REQ-KYC-07 tetap Fase 2 dan tabel `dukcapil_requests` belum dibangun.
- **Order yang tertahan `pendingVerification` belum benar-benar dilepas** saat admin menyetujui — `orders` baru ada di S6. Aturannya sudah ditulis dan diuji (`domain/identity/pending-verification-deadline.ts`); S6/S11 tinggal memanggilnya, **bukan** menurunkan ulang tenggatnya.
- **REQ-AUTH-09 (ban user renter) tetap di luar lingkup**, sesuai poin 4 sprint ini.

**5. Keputusan:** Lanjut ke S3. Tidak ada isu terbuka di dalam lingkup S2.

---
### S2b — Notifikasi Email *(paralel; wajib siap sebelum S8)*

**Dependensi:** S1. Boleh dikerjakan kapan saja setelah S1, tetapi **harus selesai sebelum S8** karena transisi status mulai memicu notifikasi di sana.

**1. FE — komponen, halaman, route**

**Tidak ada halaman.** PAGE-LIST §F.2 menyatakan notifikasi email adalah **template email, bukan halaman**. Yang tersentuh hanya dua hal yang sudah ada:

| Permukaan | Yang berubah | Prototype rujukan |
|---|---|---|
| Tautan di email verifikasi & reset password | Mendarat di `/verifikasi-email` dan `/reset-password` yang dibuat S1 | ***turunan*** `public/login.html` |
| Ikon lonceng di header publik | Tetap Toast `warning` "Notifikasi *(Fase 2)*" — **jangan** diaktifkan; halaman Notification in-app keluar roadmap (PAGE-LIST §F.1) | `public/homepage.html` |

> **GAP-02 berlaku di sprint ini.** Template email tidak punya acuan visual. Yang dikerjakan: satu template dasar (header, isi, tombol, footer) yang mengambil warna dan tipografi dari `assets/tokens.css`, dengan fallback tabel-HTML agar tetap terbaca di klien email lawas. Bila bentuknya perlu disepakati lebih dulu — angkat sebagai pertanyaan, jangan mendesain bebas lalu mengirimkannya ke pengguna nyata.

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `notifications`, `notification_deliveries` (idempotency key) | §2.2.8 |
| Module | `modules/notifications` + processor BullMQ | §2.1.4, §2.1.5 |
| Adapter | `EmailSender` **nyata** (Resend/SendGrid free tier) — email benar-benar terkirim | §2.1.6 |
| Adapter | `WhatsAppSender` **mock tercatat** — tidak mengirim, tetapi mencatat dan tampil di panduan (§7.2.2 bagian 6) | §2.1.6, KLR-J |
| Template | Verifikasi email (token 7 hari), reset password (token 2 jam) | REQ-AUTH-04, 05 |
| Kegagalan | Retry exponential backoff → dead letter → alert | §2.1.5 |

**3. Titik hubung FE↔BE**

| Service baru | Entry point UI |
|---|---|
| `NotificationService.send()` | **Tidak dipanggil dari UI.** Dipicu dari `modules/auth` (S1) dan dari efek samping transisi §2.3.3 (S8 dst.) — selalu **setelah commit**, sebagai job BullMQ (§2.3.4 catatan penutup) |
| `WhatsAppSender` mock | Tabel kejujuran simulasi di `public/panduan.html` (badge `badge-attr` "Mock tercatat") — permukaan UI satu-satunya, dibangun di S15 |

**4. Keputusan bisnis yang berlaku**

REQ-NTF-01, 06 · REQ-AUTH-04, 05 · KLR-J · C1 · C2
*Tidak berlaku:* REQ-NTF-03 (WA nyata, Fase 2) · REQ-NTF-04, 05 (push & in-app, keluar roadmap)

**5. Test**

| Kelompok | ID |
|---|---|
| Notifikasi | **TC-NTF-01 s/d 04** *(ditambahkan ke §4.3.12 untuk sprint ini)* |
| Token | TC-TOK-01, 02, 03 (tautan verifikasi sekali pakai) |

**6. Kriteria selesai**

- [ ] Test hijau: TC-NTF-01, 02, 03, 04; TC-TOK-01, 02, 03
- [ ] `tsc` + lint bersih
- [ ] Pengiriman ganda dengan idempotency key sama menghasilkan **satu** `notification_deliveries` dan **satu** email (TC-NTF-01)
- [ ] Kegagalan masuk retry lalu **dead letter** + alert, bukan hilang diam-diam (TC-NTF-02)
- [ ] ⚡ Seluruh pengiriman lewat BullMQ — dibuktikan dengan spy pada adapter bahwa request HTTP masuk **tidak pernah** menunggu adapter email (TC-NTF-03)
- [ ] Isi email tidak memuat data sensitif; tautan verifikasi sekali pakai (TC-NTF-04)
- [ ] **Otorisasi:** tidak ada endpoint publik yang dapat memicu pengiriman ke alamat sembarang — pemicu hanya dari service internal
- [ ] **N+1 / indeks:** indeks pada `notification_deliveries(idempotency_key)` **unik**, dan pada `(status, created_at)` untuk pemindaian retry
- [ ] **Prototipe:** GAP-02 ditutup atau tetap terbuka dengan catatan — jangan diam-diam dianggap selesai
- [ ] C9: seeder diperbarui — beberapa `notification_deliveries` contoh, termasuk satu yang gagal

**7. Commit**

**Satu commit.** Modul kecil, satu batas, dan template email tidak berguna tanpa antrean pengirimnya:
`feat(notifications): adapter email + WA mock, antrean BullMQ, template verifikasi & reset`

**8. Model & effort**

**Sonnet.** Adapter di balik port yang sudah ditetapkan §2.1.6, satu tabel, satu processor antrean, dan idempotency key yang polanya sudah dipakai di tempat lain. Tidak ada uang, tidak ada state machine.

---

#### Format Summary — S2b (dieksekusi 2026-08-22)

**1. Kesesuaian vs eksekusi:** Tinggi, dengan satu penyempitan lingkup yang disengaja (`notifications` in-app tidak dibangun — lihat poin 3). Gerbang poin 6 dijalankan, bukan dinyatakan:

| Gerbang | Bukti terukur |
|---|---|
| TC-NTF-01 | Dua permintaan HTTP dengan token berbeda **bukan** duplikat (setiap register/forgot-password sungguhan mencetak token baru); skenario duplikat sungguhan — dua panggilan `NotificationsService` langsung dengan `tokenId` yang sama — menghasilkan **satu** baris `notification_deliveries` dan **tidak** ada pengiriman tambahan, diuji lewat unique constraint DB **dan** `jobId` BullMQ |
| TC-NTF-02 | Adapter spy dipaksa gagal 3× berturut-turut (`attempts: 3`, backoff eksponensial 200ms); baris mencapai status `failed` dan job tetap ada di *dead letter* BullMQ (`removeOnFail: false`) untuk diperiksa, bukan hilang |
| TC-NTF-03 | Respons `register` diukur **selesai** sebelum adapter email pernah dipanggil (`calls` kosong pada saat respons kembali), lalu worker memprosesnya terpisah — dibuktikan dengan spy, bukan dibaca dari kode |
| TC-NTF-04 | Isi email diperiksa **tidak** memuat password, "rekening", atau "nomor identitas" |
| TC-TOK-01..09 | Tetap hijau (regresi S1) setelah token dicabut dari body respons |
| `tsc` + lint | Bersih di tiga workspace, termasuk `apps/web` setelah `next build` |
| Otorisasi | Tidak ada endpoint publik yang memicu pengiriman ke alamat sembarang (`POST /notifications/send` → 404); satu-satunya endpoint modul ini adalah `GET /notifications/dev/outbox`, dikecualikan dari kontrak OpenAPI (`@ApiExcludeController`) dan 404 saat `NODE_ENV=production` |
| N+1 / indeks | `idempotency_key` UNIQUE ada; indeks `(status, created_at)` ada untuk pemindaian retry |
| C9 seeder | 3 baris `notification_deliveries` (2 `sent`, 1 `failed`) untuk akun `renter@rentme.demo`; idempoten pada run kedua |
| Suite integrasi penuh | 99/99 lulus, dijalankan **dua kali berturut-turut** untuk membuktikan stabil, bukan kebetulan lulus sekali |

**2. Blocking saat eksekusi:** Tidak ada yang menghentikan pekerjaan secara permanen, tetapi satu keputusan arsitektur diangkat ke pemilik proyek sebelum lanjut (lihat poin 3, butir pertama). Empat bug nyata ditemukan **karena dijalankan**, bukan dibaca dari kode:

- **`job.attemptsMade` tidak dimulai dari 1.** `EmailNotificationProcessor` membandingkan `attemptsMade >= maxAttempts` untuk menandai percobaan terakhir, dengan asumsi BullMQ menaikkannya **sebelum** memanggil `process()`. Salah — nilainya adalah jumlah percobaan yang **sudah selesai sebelum** panggilan ini (0, 1, 2 untuk `attempts: 3`), sehingga perbandingan itu **tidak pernah** benar dan baris `notification_deliveries` tidak pernah mencapai `failed`. Ketahuan karena TC-NTF-02 timeout menunggu status `failed` yang tidak pernah datang. Diperbaiki: `attemptsMade + 1 >= maxAttempts`.
- **Satu nama antrean BullMQ dipakai lebih dari satu `@Processor`.** `HeartbeatProcessor`, `ThumbnailProcessor` (dari S2), dan `EmailNotificationProcessor` yang baru semuanya terdaftar di `SCHEDULED_JOBS_QUEUE` — setiap `@Processor` membuat `Worker` sendiri yang **bersaing** mengambil job dari antrean yang sama, dan `return` dini pada job milik processor lain (pengecekan `job.name`) dihitung BullMQ sebagai **sukses**, menghilangkan job itu diam-diam. **Ini berarti job thumbnail S2 berpotensi gagal diam-diam sejak S2 mendarat** — temuan retroaktif, bukan bug baru S2b. Diperbaiki: satu nama antrean per jenis job (`THUMBNAIL_QUEUE`, `EMAIL_NOTIFICATIONS_QUEUE`, `SCHEDULED_JOBS_QUEUE` khusus heartbeat/cron).
- **Dua instance DI terpisah untuk `ConsoleEmailSender`.** Mendaftarkannya baik sebagai provider `EMAIL_SENDER` maupun sebagai provider kelas telanjang menciptakan dua instance berbeda; endpoint dev outbox membaca instance yang **tidak pernah ditulisi**. Ketahuan lewat smoke test manual (curl register → curl outbox → kosong), bukan test otomatis — dicatat eksplisit karena skenario ini butuh path DI sungguhan, spy di test tidak akan menangkapnya. Diperbaiki: controller meng-inject token `EMAIL_SENDER`, bukan kelas konkret; provider kelas telanjang dihapus.
- **BullMQ *at-least-once*, bukan *exactly-once*.** Di bawah beban berat (banyak Testcontainers Postgres berjalan bersamaan di satu suite), sebuah job bisa diproses dua kali — lock renewal pekerja meleset dari intervalnya, BullMQ menganggap pekerja itu mati dan mengirim ulang job yang **sudah selesai**. Idempotency key di sisi enqueue (unique constraint + `jobId`) mencegah job **kedua** ditambahkan, tetapi tidak mencegah pengiriman **ulang** job yang sama oleh BullMQ sendiri. Ketahuan karena penghitung `calls` pada adapter spy naik lebih banyak dari jumlah baris `notification_deliveries` yang benar-benar dibuat, hanya saat suite penuh dijalankan (bukan saat file ini dijalankan sendirian) — beban sistem adalah prasyarat munculnya race ini. Diperbaiki di `EmailNotificationProcessor.process()`: cek `status = 'sent'` di DB sebelum memanggil adapter, bukan hanya mengandalkan gerbang di sisi enqueue.

**3. Perubahan dari plan + alasan:**

- **Token verifikasi/reset dicabut dari body respons `register`/`forgot-password`, diganti endpoint dev-only `GET /notifications/dev/outbox`.** S1 menaruhnya di respons sebagai *stopgap* dengan catatan eksplisit "wajib dicabut saat S2b mendarat" — begitu `EmailSender` nyata ada, mengembalikannya di JSON adalah lubang keamanan yang sudah diperingatkan sejak awal. Diangkat sebagai pertanyaan ke pemilik proyek (bukan ditebak): opsi yang dipilih adalah mencabutnya sepenuhnya dari respons dan membangun adapter `ConsoleEmailSender` (fallback ketika `EMAIL_SENDER_API_KEY` tidak diset) dengan outbox in-memory, dibaca lewat `GET /notifications/dev/outbox?to=` yang 404 di produksi (`NODE_ENV`) **dan** begitu adapter Resend nyata terpasang (`instanceof` gagal) — dua alasan independen, bukan satu pemeriksaan izin. Playwright/integration test dan halaman `lupa-password` di FE membaca token lewat rute ini, persis seperti developer nyata tanpa inbox sungguhan akan melakukannya.
- **Tabel `notifications` (entri in-app) tidak dibangun.** REQ-NTF-04/05/06 tertulis "keluar dari roadmap" di §1.5, dan `related_order_line_id` pada `notification_deliveries` butuh `order_lines` yang baru ada di S6. Hanya `notification_deliveries` yang dibangun, dibatasi ke dua template yang benar-benar ada sekarang (`auth.email_verification`, `auth.password_reset`). §2.2.8 diperbarui dengan catatan ini.
- **`app.module.ts`: `BullModule.forRoot({...})` → `forRootAsync({ useFactory })`.** Bukan perubahan perilaku produksi (variabel lingkungan yang sama, dibaca sekali saat boot tetap menghasilkan konfigurasi yang sama) — ini perbaikan agar test integrasi bisa memberi setiap instance aplikasi Testcontainers-nya sendiri prefiks Redis unik (`BULLMQ_PREFIX`) sebelum modul dikompilasi, karena objek literal `forRoot({...})` dievaluasi sekali saat class di-decorate, bukan per instance.

**4. Catatan yang diteruskan** (bukan blocker S2b):

- **Belum ada akun Resend nyata.** `ResendEmailSender` ada dan `isConfigured()` benar secara struktural, tetapi belum pernah dijalankan terhadap API Resend sungguhan — sampai `EMAIL_SENDER_API_KEY` diisi, sistem berjalan di jalur `ConsoleEmailSender` di setiap lingkungan, termasuk staging bila variabelnya belum diisi di sana juga.
- **Job thumbnail S2 kemungkinan pernah gagal diam-diam** akibat race antar-`@Processor` yang baru ditemukan (poin 2). Tidak ada cara memverifikasi retroaktif apakah ini pernah terjadi di luar suite test lokal — dicatat di sini sebagai risiko yang sudah ditutup ke depan, bukan insiden yang dikonfirmasi.
- **`WhatsAppSender` mock belum punya permukaan UI.** Port aktif dan mencatat, tetapi tabel kejujuran simulasi di `public/panduan.html` (§7.2.2 bagian 6) baru dibangun di S15, sesuai rencana asli.

**5. Keputusan:** Lanjut ke sprint berikutnya. Tidak ada isu terbuka di dalam lingkup S2b — GAP-02 (template email tanpa acuan visual) ditutup dengan satu template dasar yang mengambil warna/tipografi dari `assets/tokens.css` (heksadesimal literal di `email-templates.ts`, satu-satunya pengecualian tersanksi terhadap aturan "tanpa hex mentah" P7, karena email HTML tidak bisa memakai custom property CSS).

---
### S3 — Toko, Jam Buka, Hari Libur & Tarif Ongkir

**Dependensi:** S2 (buka toko wajib identitas terverifikasi)
**Kenapa sebelum item:** item ber-FK ke store, dan dua dari tiga kondisi larangan publish menyangkut toko. Tarif ongkir juga milik toko, bukan item.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/vendor/toko/baru` | Form buka toko + **gerbang KYC**; Toast `danger` "Belum dapat membuka toko" bila `identity_status ≠ verified`. Memakai sidebar **renter** — vendor belum punya toko | `vendor/store-create.html` |
| `/vendor/toko/pengaturan` | State edit: nilai terisi, tombol tutup/buka toko, **tanpa** gerbang KYC | ***turunan*** `vendor/store-create.html` (PAGE-LIST §C.3 no. 2) |
| `/vendor/toko/jam` | Tabel 7 hari, toggle `is_open_24h` dan `is_closed` per hari, Toast "Jam operasional disimpan" | `vendor/store-hours.html` |
| `/vendor/toko/libur` | Kalender + daftar hari libur, `.layout-rail`, **3 modal konfirmasi hapus** (hapus tak-terpulihkan), Toast "Hari libur ditambahkan" (**peringatan, bukan blokir**) & "Hari libur dihapus" | `vendor/store-holidays.html` |
| `/vendor/toko/ongkir` | Bagian **Tarif dasar** (`weight_rate`, `size_rate`, `size_metric`) + **Zona jarak**, tombol "+ Tambah zona", **3 modal konfirmasi hapus**, Toast "Pengaturan pengiriman disimpan" & "Zona ongkir dihapus" | `vendor/delivery-settings.html` |
| `/toko/[slug]` | Kartu profil toko, **tabel jam buka 7 hari**, kalender hari libur, `cancel_rate` sebagai persentase, grid item toko, JSON-LD `LocalBusiness` | `public/store-detail.html` — grid item terisi setelah S4; `AggregateRating` menyusul S13b |
| `<AppShell>` varian vendor | Sidebar vendor 10 tautan aktif | `vendor/order-list.html` |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `stores`, `store_users`, `store_addresses`, `store_hours` (+ `is_open_24h`), **`store_holidays`**, **`store_delivery_settings`**, **`store_delivery_zones`**, `cities`, `districts` | §2.2.2 |
| Module | `modules/stores` | §2.1.4 |
| Domain | **`domain/schedule/businessHoursElapsed`** — dipakai auto-cancel Standard Booking (S11) | §2.1.4, KLR-B, KLR-C |
| Endpoint | `POST/PATCH /vendor/stores` · `/{id}` (buka toko wajib terverifikasi) | §2.4.7 |
| Endpoint | `PUT /vendor/stores/{id}/hours` · `GET/POST/DELETE /vendor/stores/{id}/holidays` | §2.4.7 |
| Endpoint | `PUT /vendor/stores/{id}/delivery-settings` · `PUT /vendor/stores/{id}/delivery-zones` | §2.4.7 |
| Otorisasi | **`store_users` sebagai fondasi seluruh pemeriksaan vendor** — dipakai ulang S4, S8, S10, S12, S13 | §2.5.7 |
| Constraint | **Exclusion constraint** pada zona jarak — tumpang tindih ditolak database | §2.2.2 |
| Error | Toko belum terverifikasi → **403** (otorisasi, bukan validasi); nama toko duplikat → **409** | §2.4.12 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /vendor/stores` | Tombol "Buka Toko" di `/vendor/toko/baru` |
| `PATCH /vendor/stores/{id}` | Form + tombol tutup/buka toko di `/vendor/toko/pengaturan` |
| `PUT /vendor/stores/{id}/hours` | Tombol "Simpan Jam Operasional" di `/vendor/toko/jam` |
| `GET/POST/DELETE /vendor/stores/{id}/holidays` | Tombol "+ Tambah" dan "Ya, Hapus" (modal) di `/vendor/toko/libur` |
| `PUT /vendor/stores/{id}/delivery-settings` | Tombol "Simpan Pengaturan" di `/vendor/toko/ongkir` |
| `PUT /vendor/stores/{id}/delivery-zones` | Tombol "+ Tambah zona" dan "Ya, Hapus" (modal) di `/vendor/toko/ongkir` |
| `GET /stores/{slug}` (publik) | Halaman `/toko/[slug]` — SSR |
| `businessHoursElapsed` | **Tidak punya entry point UI.** Fungsi domain; konsumennya adalah job S11. Permukaan tidak-langsungnya adalah tabel jam buka di `/toko/[slug]` yang menjelaskan kenapa tenggat bergeser |

**4. Keputusan bisnis yang berlaku**

REQ-ADDR-01 s/d 10 · REQ-KYC-08 · REQ-DLV-12, 13 · REQ-FEE-03, 04 (`cancel_rate` **hanya ditampilkan**; counter-nya baru dinaikkan di S9) · KLR-C · KLR-H · KLR-K · LMP-A (Pembatalan: `cancel_rate` sebagai persentase) · C1
*Dicabut, jangan diterapkan:* REQ-FEE-05 (sanksi ambang 3×) · REQ-CRN-04 (reset counter tahunan)

**5. Test**

| Kelompok | ID |
|---|---|
| Hari libur & jam buka | TC-HOL-05, TC-HOL-06, TC-HOL-07, TC-HOL-08, TC-HOL-10 |
| Ongkir (zona & tarif) | TC-SHP-02, TC-SHP-03, TC-SHP-04, TC-SHP-06 |
| Publikasi (prasyarat toko) | TC-PUB-03, TC-PUB-05 |
| Otorisasi | **TC-AUT-10** *(ditambahkan ke §4.3.9 untuk sprint ini — vendor A mengelola toko B)* |
| Auto-cancel (pasangan pembeda `businessHoursElapsed`) | TC-CRN-02a, TC-CRN-03a — diuji di sini sebagai **unit test fungsi**; jobnya dipasang S11 |
| E2E | **E2E-02** paruh pertama: buka toko → jam buka & hari libur → tarif ongkir |

**6. Kriteria selesai**

- [ ] Test hijau: TC-HOL-05, 06, 07, 08, 10; TC-SHP-02, 03, 04, 06; TC-PUB-03, 05; TC-AUT-10; TC-CRN-02a & 03a sebagai unit test
- [ ] **`businessHoursElapsed` lulus unit test** termasuk lintas hari, toko tutup, dan `is_open_24h`; cakupan cabang ≥ 90%
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi terverifikasi langsung:** setiap endpoint `/vendor/stores/*` diuji dengan akun vendor lain → **403** (TC-AUT-10). Pemeriksaan dilakukan terhadap `store_users`, **bukan** disimpulkan dari route prefix atau dari guard peran
- [ ] Zona jarak tumpang tindih **ditolak database** (exclusion constraint), bukan hanya ditolak validasi aplikasi (TC-SHP-04)
- [ ] Toko `featured` tidak bisa ditutup; toko `closed` tanpa primary address tidak bisa dibuka (TC-PUB-05)
- [ ] **N+1 / indeks:** indeks pada `store_holidays(store_id, holiday_date)` ada dan terpakai (`EXPLAIN`); halaman `/toko/[slug]` diukur penghitung query
- [ ] C3: `/toko/[slug]` punya `generateMetadata` + JSON-LD `LocalBusiness`; Lighthouse SEO ≥ 95
- [ ] **Prototipe dicocokkan:** `vendor/store-create.html`, `store-hours.html`, `store-holidays.html`, `delivery-settings.html`, `public/store-detail.html`; halaman turunan mengikuti delta PAGE-LIST §C.3 no. 2
- [ ] Enam modal konfirmasi hapus tak-terpulihkan ada (3 hari libur + 3 zona), memakai atribut `hidden` (P3, AUD-27)
- [ ] C9: seeder diperbarui — toko demo dengan jam buka, 2 hari libur, dan 3 zona ongkir
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah tiga** — ongkir dan jadwal adalah dua domain berbeda yang kebetulan sama-sama milik toko:

1. `feat(stores): store, store_users, alamat toko, gerbang verifikasi`
2. `feat(schedule): store_hours, store_holidays, businessHoursElapsed`
3. `feat(delivery): tarif dasar & zona jarak + exclusion constraint`

**8. Model & effort**

**Opus, effort sedang.** `businessHoursElapsed` adalah fungsi yang salahnya baru terlihat delapan sprint kemudian sebagai order yang dibatalkan pada jam yang keliru — dan TC-CRN-02a/03a adalah pasangan yang **dirancang** untuk menangkapnya. Ditambah `store_users` yang menjadi fondasi seluruh otorisasi vendor sesudahnya: longgar di sini berarti longgar di S4, S8, S10, S12, dan S13 sekaligus.

---
### S4 — Item & Tarif Berjenjang

**Dependensi:** S3 (`items.store_id`; publish bergantung alamat toko)

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/vendor/item/baru` | **`StepWizard` 4 langkah** dengan `wizard-steps` + `wizard-nav`. Step 1 *Fill Your Product* (nama, kategori, sub kategori, SKU, berat, dimensi P×L×T) · Step 2 *Rates* (kuantitas, min. rent quantity, outstanding quantity, rental unit, min. rent duration, baris tarif durasi awal–akhir–harga, Earliest/Latest Time To Rent) · Step 3 *Add Photo* · Step 4 *Rental Policy* (booking type, cancellation policy, inspection, other policies, delivery options, Location — Same As Store?). Toast "Draf item tersimpan" per langkah + "Item tayang" saat terbit | `vendor/item-wizard.html` |
| `/vendor/item` | Daftar `.list-row`, badge **mesin Publikasi item** (`draft`/`pendingReview`/`published`/`blocked`), `cancel_rate` toko, `EmptyState`. **Tanpa toast aksi** — halaman daftar | `vendor/item-list.html` |
| `/vendor/item/[id]/stok` | Bagian **Ubah Kuantitas** + **Akui Unit Hilang Permanen**; Toast "Stok diperbarui" + `danger` "Stok tidak dapat dikurangi" | `vendor/stock-management.html` — aksi "Akui Unit Hilang" memanggil endpoint yang baru berarti setelah S8/S12; di S4 yang aktif hanya Ubah Kuantitas |
| `/admin/kategori` | Dua tingkat kategori → subkategori, toggle **hanya dua state** `active`/`inactive` | ***turunan*** `admin/order-list.html` + form modal `renter/addresses.html` (PAGE-LIST §C.4 no. 10) |
| `/admin/item` | Kolom `item_value_status`, aksi **approve-value**, unpublish/hapus (akses **R,U,D** — Admin tidak membuat item) | ***turunan*** `admin/order-list.html` (PAGE-LIST §C.4 no. 9) — **GAP-04**: kolom & aksinya tidak ada di halaman induk; ikuti delta yang tertulis, konfirmasi bentuk aksinya |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `items` (+ `item_value_cents`, `item_value_status`, `slug`), `item_images`, `item_rental_prices`, `item_delivery_prices`, `categories`, `subcategories`, `cancellation_policies`, `deposit_policies`, `platform_settings` | §2.2.2 |
| Module | `modules/items`, `modules/categories` | §2.1.4 |
| Domain | Aturan publish REQ-ITEM-15 — **4 kondisi, 4 alasan berbeda** | §2.2.2, KLR-K |
| Endpoint | `POST/PATCH /vendor/items` · `/{id}` (payload wizard Step 1–4) · `POST /vendor/items/{id}/publish` · `PUT /vendor/items/{id}/rental-prices` | §2.4.7 |
| Endpoint | `PATCH /vendor/items/{id}/lost-quantity` (REQ-ORD-39) — **dibuat sekarang, baru dipakai penuh setelah S12** | §2.4.7 |
| Endpoint | `CRUD /admin/categories` · **`PATCH /admin/items/{id}/approve-value`** | §2.4.11 |
| Constraint | **Exclusion constraint** tarif berjenjang — jenjang tumpang tindih ditolak database; SKU unik per toko | §2.2.2 |
| Validasi | Earliest/Latest Time To Rent; sanitasi deskripsi item (vektor XSS) | §2.5.9 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /vendor/items` | Tombol "Lanjut →" Step 1 di `/vendor/item/baru` (menyimpan draf) |
| `PATCH /vendor/items/{id}` | Tombol "Lanjut →" Step 2–4 di wizard |
| `PUT /vendor/items/{id}/rental-prices` | Baris tarif berjenjang di Step 2 wizard |
| `POST /vendor/items/{id}/publish` | Tombol "Terbitkan Item" di Step 4 wizard; alasan gagal tampil sebagai `Alert` di `/vendor/item` |
| `PATCH /vendor/items/{id}/lost-quantity` | Tombol "Akui Unit Hilang" di `/vendor/item/[id]/stok` |
| `PATCH /vendor/items/{id}` (kuantitas) | Tombol "Simpan" bagian Ubah Kuantitas di `/vendor/item/[id]/stok` |
| `CRUD /admin/categories` | Form modal + toggle active/inactive di `/admin/kategori` |
| `PATCH /admin/items/{id}/approve-value` | Aksi **approve-value** di `/admin/item` — satu-satunya jalur yang membuka blokir publish REQ-ITEM-15(d) |

**4. Keputusan bisnis yang berlaku**

REQ-ITEM-01 s/d 17 · REQ-CMS-01, 09 · REQ-ORD-39 · REQ-FIN-11, 12 (parameter deposit disimpan sebagai data; kalkulatornya S6) · KLR-F (parameter `deposit_policies`) · KLR-G (`cancellation_policies` dengan nilai refund konkret) · KLR-K · C1

**5. Test**

| Kelompok | ID |
|---|---|
| Publikasi item | TC-PUB-01, 02, 04, 06, 07 |
| Deposit (parameter, bukan kalkulasi) | TC-DEP-04, 11, 12, 13, 16, 17 — nilai deposit dihitung di S6, tetapi **tabel parameternya** ditetapkan di sini |
| Security | TC-SEC-12 (deskripsi item berisi `<script>`) |
| Performa | TC-PRF-03 (daftar item ≤ 5 query) |
| Otorisasi | TC-AUT-10 (vendor hanya mengelola item pada store miliknya) |
| E2E | **E2E-02** paruh kedua: tambah item 4 langkah → publish |

**6. Kriteria selesai**

- [ ] Test hijau: TC-PUB-01, 02, 04, 06, 07; TC-DEP-04, 11, 12, 13, 16, 17; TC-SEC-12; TC-PRF-03; TC-AUT-10; E2E-02 utuh
- [ ] Publish gagal dengan alasan **berbeda** untuk masing-masing dari **4** kondisi REQ-ITEM-15 — bukan satu pesan generik
- [ ] Tarif berjenjang tumpang tindih **ditolak database** (TC-PUB-07); SKU duplikat dalam toko → **409** (TC-PUB-06)
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi terverifikasi langsung:** seluruh `/vendor/items/*` diuji dengan vendor lain → 403, diperiksa lewat `store_users` → `items.store_id`; `/admin/items/*` dan `/admin/categories` diuji dengan admin tanpa izin modul → 403
- [ ] Deskripsi item disanitasi; `<script>` tidak pernah dieksekusi di `/items/[slug]` (TC-SEC-12)
- [ ] **N+1 / indeks:** daftar item ≤ **5 query** dengan penghitung query (TC-PRF-03); indeks pencarian pada `items(store_id, publish_status)`, `items(slug)` unik, dan indeks kategori ada
- [ ] **Prototipe dicocokkan:** `vendor/item-wizard.html`, `vendor/item-list.html`, `vendor/stock-management.html`; dua halaman turunan mengikuti delta PAGE-LIST §C.4 no. 9 & 10
- [ ] Badge publikasi memakai mesin **Publikasi item** (`badge-attr`), bukan warna status order (P2, P4); booking type & cancellation policy tampil sebagai **atribut** `badge-attr`, bukan status
- [ ] **GAP-04** ditutup atau dicatat masih terbuka
- [ ] C9: seeder diperbarui — kategori, subkategori, dan item demo dengan tarif berjenjang di beberapa jenjang
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah tiga:**

1. `feat(catalog): categories, subcategories, cancellation & deposit policies, platform_settings`
2. `feat(items): item, gambar, tarif berjenjang + exclusion constraint, aturan publish`
3. `feat(admin): item management, approve-value, item category`

**8. Model & effort**

**Sonnet.** Mayoritas sprint ini adalah CRUD dan form wizard yang bentuknya sudah ditetapkan prototipe. Dua bagian yang bukan CRUD — exclusion constraint tarif dan empat kondisi publish — sudah punya TC yang menentukan hasilnya persis (TC-PUB-04, TC-PUB-07), jadi ruang salahnya sempit. **Kerjakan kedua bagian itu lebih dulu, dari test.**

---
### S4b — Katalog, Pencarian & SEO *(paralel S5–S7)*

**Dependensi:** S4 (butuh item untuk dicari). Boleh berjalan bersamaan dengan S5–S7.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/` | Hero (`--display-1`), **search bar dominan + filter lokasi**, "Jelajahi kategori", "Item populer di …", "Punya barang menganggur?"; Toast "Wilayah diperbarui". JSON-LD `WebSite` + `Organization` + `SearchAction` | `public/homepage.html` (header **penuh**) |
| `/items` | `.layout-aside-left` (panel filter 260px), kartu item, `Pagination`, `EmptyState`, `Skeleton`; Toast "Filter diperbarui". JSON-LD `ItemList` + `BreadcrumbList`; kombinasi filter → **`noindex`** | `public/item-list.html` (header **penuh**) |
| `/items/[slug]` | `.layout-rail-fluid` (rail proporsional), galeri, **`DatePicker` berpenanda hari libur vendor**, **`PriceBreakdown`**, tarif berjenjang, kebijakan sewa, ketersediaan tanggal terpilih, blok Ulasan, blokir "sewa barang sendiri". Toast "Ditambahkan ke keranjang" + `danger` "Tanggal tidak lagi tersedia". JSON-LD `Product` + `Offer` + `AggregateRating` | `public/item-detail.html` (halaman terpadat sisi publik) |
| `/kategori/[slug]` | Filter kategori terkunci di URL, salinan pengantar kategori, `BreadcrumbList` bertingkat. Template yang sama dipakai landing lokasi di footer | ***turunan*** `public/item-list.html` (PAGE-LIST §C.1 no. 5) |
| `SearchOverlay` | Aktif di 5 halaman header ramping | `public/faq.html` dkk. |
| `sitemap.ts` · `robots.ts` | Sitemap dinamis dari database (item & toko aktif); `robots.txt` memblokir `/admin` dan `/api` | §6.3.1 |

> `DatePicker` dan `PriceBreakdown` di `/items/[slug]` bergantung pada endpoint yang lahir di **S5** (`/calendar`) dan **S6** (`/price-quote`). Bila S4b dikerjakan lebih dulu, render keduanya dari data statis item lalu sambungkan saat sprint itu selesai — **jangan** menunda halamannya.

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Module | `modules/catalog` (query publik, terpisah dari `modules/items` sisi vendor) | §2.1.4 |
| Endpoint | `GET /items` — `q`, `city_id`, `district_id`, `category_id`, `start_at`, `end_at`, `page`; keluaran memuat **harga terendah** + rating | §2.4.3 |
| Endpoint | `GET /items/{slug}` — detail + tarif berjenjang + policy + opsi kirim + review | §2.4.3 |
| Endpoint | `GET /stores/{slug}` (dilengkapi dari S3 dengan grid item) | §2.4.7 |
| Validasi | Seluruh parameter query divalidasi; endpoint daftar menegakkan `limit` default | §2.5.9, §2.5.10 |
| Keamanan | Sanitasi output; CSP | §2.5.9 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `GET /items` | Search bar + filter lokasi di `/` (Toast "Wilayah diperbarui"); panel filter + paginasi di `/items`; filter terkunci di `/kategori/[slug]` |
| `GET /items/{slug}` | SSR halaman `/items/[slug]` |
| `GET /stores/{slug}` | Grid item di `/toko/[slug]` |
| Sitemap & robots | Tidak dipanggil UI — dikonsumsi crawler; diverifikasi lewat TC-SRC-06 |

**4. Keputusan bisnis yang berlaku**

REQ-SRC-01, 03, 04 · REQ-ITEM-01 s/d 17 (tampilan) · REQ-ITEM-17 (blokir sewa barang sendiri, tampilan; penegakannya di S6) · REQ-PRC-01 (harga terendah sebagai basis tanggal awal) · KLR-A (penanda ketersediaan) · KLR-C (penanda hari libur) · **C3** · C8
*Tidak berlaku:* REQ-SRC-02 sesi 3–4 (recent/popular location, Fase 2) · REQ-SRC-05 (wishlist, Fase 2)

**5. Test**

| Kelompok | ID |
|---|---|
| Katalog, pencarian & SEO | **TC-SRC-01 s/d 06** *(ditambahkan ke §4.3.13 untuk sprint ini)* |
| Performa | TC-PRF-03, TC-PRF-05, TC-PRF-07 |
| Security | TC-SEC-11, TC-SEC-12 |
| E2E | **E2E-02** ekor: item terbit → muncul di pencarian |

**6. Kriteria selesai**

- [ ] Test hijau: TC-SRC-01, 02, 03, 04, 05, 06; TC-PRF-03, 05, 07; TC-SEC-11, 12
- [ ] Item di luar wilayah terpilih **tidak muncul** (TC-SRC-01); item `draft`/`blocked` tidak muncul di hasil maupun sitemap (TC-SRC-02)
- [ ] Tanggal awal terisi dari tarif terendah (TC-SRC-03)
- [ ] Structured data lolos validator: `Product`+`Offer` di detail, `ItemList`+`BreadcrumbList` di daftar, `WebSite`+`Organization`+`SearchAction` di beranda, `LocalBusiness` di toko (TC-SRC-04)
- [ ] Kombinasi filter → `noindex`; canonical menunjuk URL tanpa parameter (TC-SRC-05)
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi:** endpoint katalog memang publik — yang diverifikasi adalah **kebalikannya**, bahwa keluarannya tidak membocorkan field non-publik (harga sisi vendor, `item_value`, data pemilik) — diuji per field, bukan diasumsikan dari DTO
- [ ] **N+1 / indeks:** daftar item ≤ 5 query (TC-PRF-03); `EXPLAIN` membuktikan indeks pencarian & filter lokasi terpakai; endpoint daftar tanpa `limit` ditolak batas default (TC-PRF-07)
- [ ] ⚡ **Lighthouse ≥ 90, LCP < 2,5 s** pada `/items/[slug]` (TC-PRF-05); ISR aktif untuk halaman item; `next/image` dipakai
- [ ] C3: Lighthouse SEO ≥ 95 pada seluruh halaman publik sprint ini
- [ ] **Prototipe dicocokkan:** `public/homepage.html`, `item-list.html`, `item-detail.html`; halaman turunan mengikuti delta PAGE-LIST §C.1 no. 5
- [ ] Header **penuh** dipakai di 4 halaman inventaris; `SearchOverlay` aktif di 5 halaman ramping (P1)
- [ ] C9: seeder diperbarui — cukup item di beberapa kota agar filter wilayah benar-benar menyaring
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah dua:**

1. `feat(catalog): endpoint pencarian & detail item + validasi query`
2. `feat(web): homepage, daftar & detail item, kategori, sitemap, robots, JSON-LD`

**8. Model & effort**

**Sonnet.** Presentational + SEO teknis: metadata, JSON-LD, ISR, `next/image`. Aturan bisnisnya sudah jadi milik sprint lain — di sini yang dikerjakan adalah menampilkannya dengan benar dan cepat.

---
### S5 — Ketersediaan Kalender ⭐

**Dependensi:** S4 (reservasi merujuk item & kuantitasnya)
**Kenapa sprint tersendiri:** risiko teknis tertinggi. Harus dibuktikan benar **di bawah konkurensi** sebelum ada kode checkout yang bergantung padanya.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/vendor/item/[id]/kalender` | Kalender ketersediaan per item, `.layout-rail-narrow`, legenda. **Tanpa toast aksi** — halaman baca | `vendor/item-calendar.html` |
| `/items/[slug]` | Menyambungkan `DatePicker` yang dibuat S4b ke `/calendar` — penanda tanggal penuh **dan** penanda hari libur vendor; bagian "Ketersediaan tanggal terpilih" terisi nyata | `public/item-detail.html` |
| `/vendor/item/[id]/stok` | Bagian kuantitas menampilkan **Outstanding Quantity** nyata dan menolak penurunan di bawah pemakaian puncak; Toast `danger` "Stok tidak dapat dikurangi" | `vendor/stock-management.html` |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `item_reservations` + **indeks GiST**; **migrasi SQL manual** untuk `tstzrange` | §2.2.5 |
| Domain | **`domain/availability/AvailabilityPolicy`** — murni, tanpa I/O | §2.1.4 |
| Repository | `$queryRaw` **terparameterisasi** untuk query rentang | §2.5.1, §2.5.9 |
| Endpoint | `GET /items/{id}/availability` — `available`, `available_quantity`, `conflicting_periods[]` | §2.4.3 |
| Endpoint | `GET /items/{id}/calendar` — ketersediaan per tanggal + **hari libur vendor** | §2.4.3 |
| Endpoint | `GET /vendor/items/{id}/calendar` | §2.4.7 |
| Kapasitas | `quantity − lost_quantity − unit keluar melewati jadwal`; rentang `[)`, **tanpa buffer** | §2.5.1, LMP-A |
| Error | Ketersediaan bentrok → **409 `AVAILABILITY_CONFLICT`**, dibedakan dari validasi biasa agar FE dapat menawarkan tanggal alternatif | §2.4.12 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `GET /items/{id}/availability` | Pemilihan rentang tanggal di `DatePicker` `/items/[slug]` — memutuskan tombol "Tambah ke Keranjang" aktif atau memunculkan Toast `danger` "Tanggal tidak lagi tersedia" |
| `GET /items/{id}/calendar` | Penggambaran `DatePicker` di `/items/[slug]`: tanggal penuh, tanggal libur vendor, tanggal tersedia |
| `GET /vendor/items/{id}/calendar` | Halaman `/vendor/item/[id]/kalender` |
| `AvailabilityPolicy` | Dipanggil `POST /checkout` di S6 — **tidak** dipanggil UI secara langsung; UI hanya membaca hasilnya lewat dua endpoint di atas |

**4. Keputusan bisnis yang berlaku**

REQ-AVL-01, 02, 03 · REQ-ORD-14, 18 · REQ-ORD-36 (rumus kapasitas) · **KLR-A** · LMP-A (Ketersediaan, Anti-double-booking) · C1 · C2

**5. Test**

| Kelompok | ID |
|---|---|
| Batas rentang | TC-AVL-01 s/d 13 |
| Validasi masukan tanggal | TC-DTE-01 s/d 12 |
| **Konkurensi — gerbang G1** | **TC-CON-01, 02, 03, 04** — wajib lulus, **diulang 20×** |
| Konkurensi lanjutan | TC-CON-06 (vendor menurunkan `quantity` bersamaan dengan checkout) |
| Konsistensi stok | TC-STK-09 (reservasi `held` melewati `expires_at`) |
| Performa | TC-PRF-01 (**p95 < 50 ms pada 100k reservasi**) |
| Security | TC-SEC-11 (SQL injection pada jalur `$queryRaw`) |

**6. Kriteria selesai**

- [ ] Test hijau: seluruh TC-AVL (01–13), seluruh TC-DTE (01–12), TC-CON-01 s/d 04, TC-CON-06, TC-STK-09, TC-PRF-01, TC-SEC-11
- [ ] **G1 terpenuhi:** TC-CON-01 s/d 04 lulus **20× berturut-turut tanpa satu pun kegagalan**, dan gerbang uji konkurensi di `ci.yml` **memblokir merge** (§5.3.2)
- [ ] Rentang bersinggungan `[)` **tidak** dianggap bentrok (TC-AVL-05, TC-AVL-06, TC-AVL-08)
- [ ] `tsc` + lint bersih; cakupan cabang `domain/availability/` ≥ 90%
- [ ] **Otorisasi terverifikasi langsung:** `/vendor/items/{id}/calendar` diuji dengan vendor lain → 403 lewat `store_users`; endpoint publik `/availability` & `/calendar` tidak membocorkan identitas penyewa lain — hanya rentang dan kuantitas
- [ ] **`$queryRaw` wajib parameter terikat** — direview khusus, dipindai SAST, dan TC-SEC-11 membuktikannya
- [ ] **N+1 / indeks:** indeks **GiST** pada `item_reservations` ada dan `EXPLAIN` membuktikan ia terpakai pada query rentang; migrasi SQL manual `tstzrange` maju **dan** mundur terbukti
- [ ] ⚡ p95 < 50 ms diukur pada dataset **yang dibangkitkan 100k reservasi**, bukan diperkirakan (TC-PRF-01)
- [ ] **Prototipe dicocokkan:** `vendor/item-calendar.html`, `public/item-detail.html` (bagian `DatePicker` + ketersediaan), `vendor/stock-management.html`
- [ ] `vendor/item-calendar` **tetap tanpa toast aksi** — halaman baca (P3)
- [ ] C9: seeder diperbarui — reservasi contoh yang membuat kalender terlihat padat di sebagian tanggal
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Satu commit.** Skema, indeks GiST, domain policy, repository, dan endpoint di sini adalah **satu jaminan yang tidak dapat dibelah**: memisahkannya menghasilkan commit tengah yang lolos CI padahal jaminan anti-double-booking belum utuh — persis kondisi yang paling berbahaya untuk di-bisect kelak.

`feat(availability): item_reservations + GiST, AvailabilityPolicy, endpoint availability & calendar`

**8. Model & effort**

**Opus, effort tinggi.** Sprint ketersediaan — disebut eksplisit sebagai kategori effort tinggi, dan §3.3 menyebutnya risiko teknis tertinggi. Bug konkurensi tidak muncul saat pengujian manual; ia hanya muncul saat dua orang menekan tombol bersamaan. Yang dibutuhkan di sini adalah penalaran atas urutan penguncian, bukan kecepatan menulis kode.

---
### S6 — Cart, Harga, Ongkir & Deposit

**Dependensi:** S5 (checkout memanggil ketersediaan) dan S3 (ongkir butuh tarif toko)

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/keranjang` | **`shell-app`** (bukan shell publik), item dikelompokkan per toko, `QtyStepper`, `.layout-rail` dengan ringkasan "Total Belanja (2 toko)", peringatan hari libur, `EmptyState` + `Skeleton`. Toast "Keranjang diperbarui" & "Item dihapus" (hapus **tanpa** konfirmasi) | `renter/cart.html` |
| `/checkout` | **`shell-focus`** + **`#exit-guard`**: bagian Alamat pengiriman, Ringkasan order per toko, Metode pembayaran (Xendit sandbox), Total Pembayaran, modal Pembayaran Xendit. Toast "Alamat diperbarui" + `danger` "Pembayaran gagal". **Satu-satunya halaman tanpa sticky CTA mobile** | `renter/checkout.html` |
| `/items/[slug]` | `PriceBreakdown` tersambung ke `/price-quote`: rent, service fee, delivery (+rincian), deposit, kompensasi hari libur, total | `public/item-detail.html` |
| `/akun/alamat` | Dipakai sebagai sumber alamat tujuan ongkir; koordinat pin wajib | `renter/addresses.html` |

> **Utang prototipe jatuh tempo:** `#exit-guard` di prototipe hanya mencegat klik `<a>`. Di sini ia wajib menjadi **pencegat router Next.js** (+ `beforeunload`) sehingga tombol *back* peramban dan navigasi programatik ikut tertahan (§9.3).

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `carts`, `cart_items`, `orders`, `order_lines` | §2.2.3, §2.2.4 |
| Domain | **`domain/pricing/PricingCalculator`** — tarif berjenjang → harga, service fee user 5%, fee vendor 3%/10% menurut operator, **deposit** `clamp(item_value × 20%, 50rb, 5jt)` per unit lalu `min(per_unit × qty, max)`, **ongkir formula in-house** | §2.1.4, LMP-A, KLR-F, KLR-H |
| Domain | Kompensasi hari libur vendor (hari libur di tengah periode tidak ditagih) | KLR-C |
| Endpoint | `GET /cart` · `POST /cart/items` (+ peringatan hari libur) · `PATCH/DELETE /cart/items/{id}` | §2.4.4 |
| Endpoint | **`POST /checkout`** — `payment_method`, `use_balance_cents`, `holiday_warning_ack` | §2.4.4 |
| Endpoint | `POST /items/{id}/price-quote` | §2.4.3 |
| Endpoint | `GET /me/balance` (bagian `usable_for_checkout`) | §2.4.8 |
| Transaksi | Kunci baris item (`FOR UPDATE`) → hitung pemakaian rentang → sisipkan reservasi `held` (`expires_at` +2 jam) → bekukan snapshot → debit saldo — **satu transaksi**, **tanpa panggilan HTTP eksternal** | §2.5.1, §2.3.3 |
| Error | Menyewa barang sendiri → **422**; ketersediaan bentrok → **409** | §2.4.12 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /items/{id}/price-quote` | `PriceBreakdown` di `/items/[slug]` saat tanggal/kuantitas/metode kirim berubah |
| `POST /cart/items` | Tombol "Tambah ke Keranjang" di `/items/[slug]` — sukses → Toast "Ditambahkan ke keranjang"; bentrok → Toast `danger` "Tanggal tidak lagi tersedia" |
| `GET /cart` | Muatan halaman `/keranjang` + badge hitung keranjang di header |
| `PATCH /cart/items/{id}` | `QtyStepper` di `/keranjang` → Toast "Keranjang diperbarui" |
| `DELETE /cart/items/{id}` | Tombol hapus item di `/keranjang` → Toast "Item dihapus" |
| `POST /checkout` | Tombol bayar di `/checkout` (`data-allow-exit` — satu-satunya tautan yang dikecualikan `#exit-guard`) |
| `GET /me/balance` | Blok "pakai saldo" di `/checkout`; nilai `usable_for_checkout` **0 bila negatif** |

**4. Keputusan bisnis yang berlaku**

REQ-CART-01, 02, 03, 05 · REQ-PRC-01, 02 · REQ-FEE-01, 02 · REQ-ITEM-17 · REQ-DLV-12, 13 · REQ-ORD-26, 27 · REQ-FIN-11, 12, 13, 14, 18 · **KLR-F** · **KLR-G** · **KLR-H** · KLR-A · KLR-C · LMP-A (Deposit, Uang) · C1 · C2
*Tidak berlaku:* REQ-CART-04 (Combine Delivery, Fase 3) · REQ-PRM-* (promo, Fase 3) — **tidak ada input promo code di cart/checkout**

**5. Test**

| Kelompok | ID |
|---|---|
| Kebenaran uang | TC-FIN-01, 02, 03, 04, 05, 06 |
| Deposit | TC-DEP-04, 05, 11 s/d 17 |
| Saldo sebagai alat bayar | TC-DEP-06, 07, 08, **09** (dua checkout paralel memakai saldo yang sama), 19, 21 |
| Ongkir in-house | TC-SHP-01, 05, 07, 08 |
| Hari libur | TC-HOL-01, 02, 03, 04 |
| Tanggal & ketersediaan (regresi) | TC-DTE-01 s/d 12, TC-CON-01 s/d 04 |
| Otorisasi & manipulasi | TC-AUT-04, TC-SEC-03, TC-SEC-04 |
| Performa | TC-PRF-02 (**p95 < 500 ms**), TC-PRF-06 (**tanpa HTTP eksternal dalam transaksi**), TC-PRF-08 |
| E2E | **E2E-03** paruh awal: cari → pilih tanggal (peringatan libur) → cart → checkout |

**6. Kriteria selesai**

- [ ] Test hijau: TC-FIN-01…06; TC-DEP-04…09, 11…17, 19, 21; TC-SHP-01, 05, 07, 08; TC-HOL-01…04; TC-AUT-04; TC-SEC-03, 04; TC-PRF-02, 06, 08; regresi TC-CON-01…04 dan TC-DTE tetap hijau
- [ ] Cart 3 item 2 toko → **1 order + 3 orderline**; total = rent + fee + delivery + deposit − saldo
- [ ] Fee vendor **3% vs 10%** sesuai status operator (TC-FIN-02, 03, 04)
- [ ] Menyewa barang sendiri ditolak **422** (TC-AUT-04); kompensasi hari libur terhitung (TC-HOL-03)
- [ ] `tsc` + lint bersih; cakupan cabang `domain/pricing/` ≥ 90%
- [ ] **Harga selalu dihitung ulang di server** — nilai dari klien tidak pernah dipercaya (TC-SEC-03); `balance_used` divalidasi **di dalam transaksi terkunci** (TC-SEC-04, TC-DEP-09)
- [ ] **Otorisasi terverifikasi langsung:** `/cart/items/{id}` dan `/checkout` diuji dengan pemilik cart lain → 403; alamat tujuan diverifikasi milik pemanggil, bukan sekadar id yang valid
- [ ] ⚡ p95 checkout < 500 ms (TC-PRF-02); transaksi **tidak memuat panggilan HTTP eksternal**, dibuktikan dengan spy pada adapter (TC-PRF-06)
- [ ] **N+1 / indeks:** `GET /cart` dan `POST /checkout` diukur penghitung query; indeks pada `cart_items(cart_id)`, `order_lines(order_id)`, `orders(user_id, status)` ada
- [ ] **Prototipe dicocokkan:** `renter/cart.html`, `renter/checkout.html`, `public/item-detail.html` (bagian `PriceBreakdown`)
- [ ] `/keranjang` memakai **`shell-app`** dan `/checkout` memakai **`shell-focus`** — bukan sebaliknya (P1); `/checkout` **tidak** mendapat sticky CTA mobile
- [ ] `#exit-guard` menahan navigasi router dan tombol *back*, bukan hanya klik `<a>` — utang §9.3 lunas
- [ ] **Tidak ada** input promo code di manapun (Fase 3)
- [ ] C9: seeder diperbarui — cart terisi pada akun demo renter
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah tiga** — `PricingCalculator` adalah domain murni yang bisa (dan harus) hijau sebelum ada endpoint yang memanggilnya:

1. `feat(pricing): PricingCalculator — tarif berjenjang, fee, deposit, ongkir, kompensasi libur`
2. `feat(cart): carts, cart_items, endpoint cart + price-quote`
3. `feat(checkout): orders, order_lines, transaksi checkout terkunci + pemakaian saldo`

**8. Model & effort**

**Opus, effort tinggi.** Deposit dan saldo — dua kategori yang disebut eksplisit — bertemu di satu transaksi yang juga mengunci item dan membuat reservasi. `POST /checkout` adalah operasi paling kritis di sistem (§2.4.4). Kesalahan di sini tidak muncul sebagai error; ia muncul sebagai selisih angka berbulan-bulan kemudian.

---
### S7 — Pembayaran Xendit & Webhook

**Dependensi:** S6 (pembayaran butuh order)

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/checkout` | Bagian **Metode pembayaran (Xendit sandbox)** terisi dari daftar metode nyata; **modal "Pembayaran Xendit (Sandbox)"**; Toast `danger` "Pembayaran gagal — Xendit menolak, saldo tak berubah" | `renter/checkout.html` |
| `/pesanan/[orderNumber]` | Panel status `awaitingPayment` dengan tombol **"Bayar Sekarang"**, dan panel `pendingVerification` dengan tombol **"Lengkapi Verifikasi Identitas"** | `renter/order-detail.html` (dua dari 16 panel `state-switcher`) |
| `/pesanan` | Daftar order + tab; badge `awaitingPayment` / `pendingVerification` keduanya `badge-menunggu` | `renter/order-list.html` |
| Footer | `.footer-sandbox-badge` — pernyataan sandbox pada seluruh halaman publik | `public/homepage.html` |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `webhook_events` | §2.2.8 |
| Adapter | Xendit **sandbox** di balik port `PaymentGateway` | §2.1.6, KLR-I, KLR-J |
| Endpoint | `GET /payment-methods` — semua metode aktif di sandbox | §2.4.3 |
| Endpoint | `POST /orders/{orderNumber}/pay` — Make Payment ulang | §2.4.5 |
| Endpoint | **`POST /webhooks/xendit`** — verifikasi callback token → simpan mentah → balas 200 → proses asinkron BullMQ | §2.4.10, §2.5.4 |
| Domain | Percabangan status awal menurut `identity_status`: terverifikasi → `awaitingConfirmation`, belum → `pendingVerification` | §2.3.2 |
| Idempotensi | Kriteria berbasis **state saat ini**, bukan penanda "sudah pernah jalan" | §2.5.4, §2.5.5 |
| Error | Kegagalan pihak ketiga → **502** (bukan 400), agar retry otomatis tahu ini layak diulang | §2.4.12 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `GET /payment-methods` | Daftar metode pembayaran di `/checkout` |
| `POST /orders/{orderNumber}/pay` | Tombol **"Bayar Sekarang"** di panel `awaitingPayment` `/pesanan/[orderNumber]` |
| `POST /webhooks/xendit` | **Tidak punya UI** (PAGE-LIST §F.2). Efeknya terlihat sebagai perubahan badge di `/pesanan` dan `/pesanan/[orderNumber]`; pastikan halaman itu memuat ulang status, bukan menyimpan status di klien |
| Modal Xendit | Tombol bayar `/checkout` membuka modal sandbox; penutupannya kembali ke order `awaitingPayment` |

**4. Keputusan bisnis yang berlaku**

REQ-INT-13, 14, 15 · REQ-ORD-02, 03 · REQ-ERR-01 · **KLR-I** · KLR-J · KLR-M · C1 · C2

**5. Test**

| Kelompok | ID |
|---|---|
| Webhook | TC-WHK-01, 02, 03, 04, 05, 06 |
| Konkurensi | TC-CON-07 (webhook tiba bersamaan dengan auto-cancel timeout) |
| Booking type tidak mengubah jalur | TC-BKT-01, 02, 03, 04 |
| Otorisasi | TC-AUT-07 (user belum verifikasi ID membuat order) |
| Security | TC-SEC-06 (webhook tanpa signature sah) |
| E2E | **E2E-03** lanjutan: checkout → bayar |

**6. Kriteria selesai**

- [ ] Test hijau: TC-WHK-01…06; TC-CON-07; TC-BKT-01…04; TC-AUT-07; TC-SEC-06
- [ ] **G9 (idempotensi) untuk jalur webhook:** payload identik dikirim **5×** → **satu** perubahan status (TC-WHK-01); webhook tidak berurutan tidak merusak status (TC-WHK-04)
- [ ] Signature palsu ditolak dan **tidak menyentuh domain** (TC-SEC-06, TC-WHK-02); endpoint webhook tidak mengungkap informasi apa pun pada respons
- [ ] Renter terverifikasi → `awaitingConfirmation`; belum → `pendingVerification` (TC-AUT-07)
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi terverifikasi langsung:** `POST /orders/{orderNumber}/pay` diuji dengan pemilik order lain → 403; endpoint webhook **tidak** memakai otorisasi user melainkan verifikasi signature — dan itu diuji sebagai jalur tersendiri, bukan diasumsikan aman karena berada di luar guard
- [ ] ⚡ Balas **200 < 100 ms**, pemrosesan lewat BullMQ (diukur, bukan dinyatakan)
- [ ] **N+1 / indeks:** indeks **unik** pada `webhook_events(provider, external_id)` sebagai penegak idempotensi di level database; indeks pada `orders(order_number)` unik
- [ ] **Prototipe dicocokkan:** `renter/checkout.html` (metode pembayaran + modal Xendit), `renter/order-detail.html` (panel `awaitingPayment`, `pendingVerification`), `renter/order-list.html`
- [ ] Kedua status memakai `badge-menunggu` sesuai Kamus Status — `pendingVerification` berlabel **"Menunggu Verifikasi Identitas"**, satu varian saja (P2)
- [ ] `.footer-sandbox-badge` tampil — pernyataan sandbox adalah kewajiban etis (§5.3.3), bukan catatan teknis
- [ ] C9: seeder diperbarui — order pada beberapa status awal
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah dua** — adapter dan webhook punya permukaan uji yang berbeda:

1. `feat(payments): adapter Xendit sandbox, payment-methods, make payment ulang`
2. `feat(webhooks): webhook_events, verifikasi signature, pemrosesan idempoten via BullMQ`

**8. Model & effort**

**Opus, effort tinggi.** Bukan sprint deposit/saldo secara nama, tetapi inilah titik uang **masuk** ke sistem: idempotensi webhook yang salah menghasilkan pembayaran tercatat ganda, dan itu adalah kelas kesalahan yang sama beratnya dengan salah hitung deposit. TC-CON-07 (webhook bertabrakan dengan auto-cancel) menuntut penalaran urutan, bukan penerapan pola.

---
### S8 — State Machine, Reschedule & Overdue

**Dependensi:** S7 (transisi bermula dari hasil pembayaran). **S2b wajib sudah selesai** — transisi mulai memicu notifikasi di sini.
**Kenapa digabung:** reschedule dan overdue keduanya **menyisipkan status ke tengah mesin** dan mengubah periode reservasi.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/pesanan/[orderNumber]` | **16 panel status** (`state-switcher`, id `s-<status>`), `OrderStepper` **reaktif**, `Timeline` Riwayat Status, `PriceBreakdown` Rincian Harga, `.layout-rail-wide`. Aksi: Bayar Sekarang · Lengkapi Verifikasi Identitas · Batalkan Order · Ajukan Reschedule · Batalkan Reschedule · Bayar Selisih · Konfirmasi Barang Diterima · Return · **Setuju Mundur 24 Jam** · **Tidak Bisa Kembalikan** · **Bayar Denda Tertunggak** · Lihat Detail Dispute · Tulis Review | `renter/order-detail.html` |
| `/vendor/pesanan/[id]` | **8 panel status** (`vs-<status>`), `OrderStepper` reaktif, **label aktor** ("Menunggu Konfirmasimu", "Menunggu Kamu Kirim", "Menunggu Inspeksimu"), Harga Sisi Vendor. Aksi: **Konfirmasi dengan Kesadaran Risiko** · Tolak Order · Mulai Masa Sewa · Mulai Pengiriman · Inspeksi & Selesaikan · Laporkan Kerusakan · **Tandai Selesai Secara Kekeluargaan** | `vendor/order-detail.html` |
| `/pesanan` · `/vendor/pesanan` | Tab berfungsi (renter 6/3/1/2 · vendor 4/2/1/1), `EmptyState` + `Skeleton`, **tanpa toast aksi** | `renter/order-list.html` · `vendor/order-list.html` |
| `/pesanan/[orderNumber]/reschedule` | **`shell-app` + `#exit-guard`**, `DatePicker`, bagian **Selisih Biaya Reschedule**, CTA "Bayar Selisih" (dikecualikan guard), Toast `warning` "Pengajuan reschedule dibatalkan" | `renter/reschedule.html` |
| `/admin/order` · `/admin/order/[id]` | Tabel padat + `EmptyState`; detail dengan `OrderStepper` **statis**, Rincian Harga (dibekukan), panel **Override Status Manual**, Toast `warning` "Override diterapkan" | `admin/order-list.html` · `admin/order-detail.html` |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `order_status_histories`, `order_period_histories`, `reschedule_requests`, `insurance_policies` | §2.2.4 |
| Domain | **`domain/order/OrderStateMachine` lengkap** — 16 status, guard aktor, efek samping per transisi | §2.3.1, §2.3.2, §2.3.3, §1.4.3 |
| Domain | Disposisi deposit **sebagai aturan eksplisit per jalur**, bukan disimpulkan dari riwayat | §2.3.4 |
| Endpoint renter | `GET /orders` · `/orders/{orderNumber}` · `POST /order-lines/{id}/cancel` · `/confirm-received` · `/return` · `/reschedule` · `DELETE /reschedules/{id}` · **`/overdue-response`** · **`/pay-forfeit-fine`** | §2.4.5 |
| Endpoint vendor | `GET /vendor/orders` · `POST /vendor/order-lines/{id}/confirm` (`risk_acknowledged`) · `/decline` · `/inspect-finish` · **`/mark-forfeit-resolved`** · `POST /vendor/reschedules/{id}/confirm` · **`GET /vendor/order-lines/{id}/renter-risk`** | §2.4.6 |
| Endpoint admin | `GET/PATCH /admin/orders/{id}` — override, alasan **wajib** | §2.4.11 |
| Adapter | `InsuranceProvider` **no-op** — port aktif sejak sprint ini, mencatat `insurance_policies` status `skipped` | §2.1.6 |
| Transaksi | Efek samping wajib **satu transaksi** dengan perubahan status; efek eksternal **keluar** dari transaksi sebagai job setelah commit | §2.3.3, §2.3.4 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /order-lines/{id}/cancel` | "Batalkan Order" di `/pesanan/[orderNumber]` → Toast `warning` "Order dibatalkan" |
| `POST /order-lines/{id}/confirm-received` | "Konfirmasi Barang Diterima" → Toast "Penerimaan dikonfirmasi" |
| `POST /order-lines/{id}/return` | "Return" (muncul sesuai tanggal) |
| `POST /order-lines/{id}/reschedule` | "Ajukan Reschedule" → halaman `/pesanan/[orderNumber]/reschedule`, CTA "Bayar Selisih" |
| `DELETE /reschedules/{id}` | "Batalkan Reschedule" / "Batalkan Pengajuan" → Toast `warning` |
| **`POST /order-lines/{id}/overdue-response`** | **Dua tombol** pada panel `overdueNegotiation`: "Setuju Mundur 24 Jam (bayar Rp…)" (`accept: true`) dan "Tidak Bisa Kembalikan" (`accept: false`) |
| **`POST /order-lines/{id}/pay-forfeit-fine`** | "Bayar Denda Tertunggak" pada panel `forfeited` |
| `POST /vendor/order-lines/{id}/confirm` | "Konfirmasi dengan Kesadaran Risiko" → Toast "Order dikonfirmasi" |
| **`GET /vendor/order-lines/{id}/renter-risk`** | Panel risiko renter tepat di atas tombol konfirmasi `/vendor/pesanan/[id]` — sumber angka yang membuat `risk_acknowledged` bermakna |
| `POST /vendor/order-lines/{id}/decline` | "Tolak Order" → Toast `danger` "Order ditolak — cancel counter +1" |
| `POST /vendor/order-lines/{id}/inspect-finish` | "Inspeksi & Selesaikan (tidak ada masalah)" |
| **`POST /vendor/order-lines/{id}/mark-forfeit-resolved`** | "Tandai Selesai Secara Kekeluargaan (tanpa denda)" pada panel `forfeited` |
| `POST /vendor/reschedules/{id}/confirm` | Aksi konfirmasi reschedule di `/vendor/pesanan/[id]` |
| `GET/PATCH /admin/orders/{id}` | Panel Override Status Manual + "Terapkan Override" di `/admin/order/[id]` |

**4. Keputusan bisnis yang berlaku**

REQ-ORD-04 s/d 38 · REQ-RES-01 s/d 06 · REQ-RVW-06, 07 · REQ-FIN-15 s/d 20 · **KLR-B** · **KLR-D** · **KLR-E** · KLR-F · KLR-I · LMP-A (Keterlambatan, Wanprestasi, Deposit saat wanprestasi) · C1 · C2

**5. Test**

| Kelompok | ID |
|---|---|
| Booking type | TC-BKT-01, 02, 03, 04 |
| Reschedule | TC-RSC-01 s/d 08 |
| Overdue & forfeit | TC-OVD-01 s/d 14, TC-OVD-17, 18, 19, 20, 21 |
| Konsistensi stok | TC-STK-01, 02, 05, 06, 07, 10 |
| Konkurensi | TC-CON-05 |
| Otorisasi | TC-AUT-01, 02, 03, 08 · TC-SEC-05 · **TC-SEC-14** |
| Performa | TC-PRF-04 |
| E2E | **E2E-05**, **E2E-07**, dan **E2E-03** bagian konfirmasi vendor → `renting` |

**6. Kriteria selesai**

- [ ] Test hijau: TC-BKT-01…04; TC-RSC-01…08; TC-OVD-01…14, 17…21; TC-STK-01, 02, 05, 06, 07, 10; TC-CON-05; TC-AUT-01, 02, 03, 08; TC-SEC-05, 14; TC-PRF-04; E2E-03 (sampai `renting`), E2E-05, E2E-07
- [ ] **Setiap transisi di §2.3.3 punya test** — bukan sebagian; termasuk ketiga jalur keluar `forfeited`
- [ ] **Semua booking type melewati `awaitingConfirmation`** (REQ-ORD-24, TC-BKT-04)
- [ ] Harga reschedule memakai **harga sewa pertama** (TC-RSC-04); pembatalan reschedule mengembalikan periode asli (TC-RSC-02)
- [ ] `dispute → returned` **ditolak guard** bila `dispute_origin = 'forfeit'` (REQ-ORD-38)
- [ ] `tsc` + lint bersih; cakupan cabang `domain/order/` ≥ 90%
- [ ] **Otorisasi terverifikasi langsung:** tiap transisi divalidasi guard **aktor** di server (§1.4.3) — vendor tidak dapat menekan Return, renter tidak dapat Inspect & Finish, vendor A tidak dapat menyentuh orderline vendor B (TC-AUT-01, 02, 03). **Test arsitektur menolak route tanpa guard** (TC-SEC-14) dan gerbang itu memblokir merge
- [ ] ⚡ Efek samping eksternal (email/WA/asuransi) **keluar dari transaksi**, dijadwalkan setelah commit — dibuktikan dengan spy adapter
- [ ] **N+1 / indeks:** daftar order 20 baris + orderline ≤ **5 query** (TC-PRF-04); indeks pada `order_status_histories(order_line_id, created_at)`, `order_lines(status)`, `reschedule_requests(order_line_id)`
- [ ] **Prototipe dicocokkan:** `renter/order-detail.html`, `vendor/order-detail.html`, `renter/order-list.html`, `vendor/order-list.html`, `renter/reschedule.html`, `admin/order-list.html`, `admin/order-detail.html`
- [ ] `OrderStepper` **reaktif** di dua halaman order-detail dan **statis** di admin; tone tahap adalah proyeksi `kelas_badge` — `renting` primary; `overdueNegotiation`/`forfeited`/`dispute`/`returned` warning; `cancelled`/`declined` memakai `.stepper-offtrack` (P5)
- [ ] Label aktor dipakai **hanya** pada permukaan aktor yang harus bertindak, dengan kelas badge yang sama dengan label netralnya (P2)
- [ ] `#exit-guard` aktif di halaman reschedule, menahan 12 menu sidebar + logo, mengecualikan CTA "Bayar Selisih"
- [ ] C9: seeder diperbarui — order pada setiap status yang dapat dicapai, termasuk `overdueNegotiation` dan `forfeited`
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah empat** — mesin statusnya satu kesatuan, tetapi tiga permukaannya bukan:

1. `feat(orders): OrderStateMachine, guard aktor, efek samping per transisi, disposisi deposit`
2. `feat(orders): reschedule + overdueNegotiation + jalur forfeited`
3. `feat(web): halaman order renter & vendor, OrderStepper reaktif, reschedule`
4. `feat(admin): order management + override manual`

**8. Model & effort**

**Opus, effort tinggi.** Sprint `forfeited` — kategori yang disebut eksplisit — sekaligus jantung sistem. Ia menggabungkan mesin 16 status, kaskade penagihan yang menyentuh deposit dan saldo, dan tiga jalur keluar `forfeited` yang masing-masing punya disposisi deposit berbeda. Menyimpulkan disposisi deposit dari riwayat status menghasilkan hasil keliru pada separuh kasus (§2.3.4) — persis kesalahan yang mudah lolos bila penalarannya dipercepat.

---
### S9 — Pembatalan & Cancellation Policy

**Dependensi:** S8 (pembatalan adalah transisi)

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/pesanan/[orderNumber]` | Tombol **"Batalkan Order" bersyarat** — muncul/menghilang menurut policy dan posisi cutoff; rincian refund tiga komponen di `PriceBreakdown`; Toast `warning` "Order dibatalkan — refund sesuai policy" | `renter/order-detail.html` |
| `/vendor/pesanan/[id]` | "Tolak Order" → Toast `danger` "Order ditolak — cancel counter +1 (REQ-CNL-04)" | `vendor/order-detail.html` |
| `/items/[slug]` | Bagian **Kebijakan sewa** menampilkan cancellation policy sebagai atribut `badge-attr` (*Immediate 14 Days*, *Immediate 7 Days*, *Last Minute*, *No Cancellation*) | `public/item-detail.html` |
| `/toko/[slug]` · `/vendor/item` | **`cancel_rate` sebagai persentase** — tanpa sanksi otomatis, tanpa reset | `public/store-detail.html` · `vendor/item-list.html` |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Domain | **`domain/cancellation/CancellationPolicy`** — 4 policy, refund 0%/100%/50%/25% **sebelum** cutoff, 0% sesudahnya | §2.2.2, KLR-G, LMP-A |
| Domain | Counter vendor & sistem **permanen**, tanpa reset; `cancel_rate` sebagai persentase dengan penyebut order 12 bulan terakhir | §2.2.2, KLR-G |
| Domain | Refund tiga komponen: sewa menurut policy · **deposit 100%** · **ongkir 100%** · service fee **non-refundable** | §2.3.3, REQ-CNL-06/07/08/09 |
| Endpoint | `POST /order-lines/{id}/cancel` (dilengkapi dari S8 dengan aturan policy) · `POST /vendor/order-lines/{id}/decline` | §2.4.5, §2.4.6 |
| Atribusi | `cancelled_by` ditentukan server, tidak dapat dimanipulasi klien; pembatalan setelah cutoff **tidak** membebani counter vendor/sistem (REQ-CNL-10) | §2.3.3 |

**3. Titik hubung FE↔BE**

| Endpoint/aturan baru | Entry point UI |
|---|---|
| `POST /order-lines/{id}/cancel` (aturan policy) | "Batalkan Order" `/pesanan/[orderNumber]`; rincian refund ditampilkan **sebelum** konfirmasi, bukan sesudah |
| `POST /vendor/order-lines/{id}/decline` (counter) | "Tolak Order" `/vendor/pesanan/[id]` |
| `cancel_rate` | Kartu profil toko `/toko/[slug]` dan header daftar item `/vendor/item` |
| Kondisi tampil tombol Cancel | Dihitung **server-side** dan dikirim sebagai kapabilitas order — FE tidak menghitung ulang cutoff sendiri |

**4. Keputusan bisnis yang berlaku**

REQ-CNL-01 s/d 10 · REQ-FEE-03, 04 · REQ-ORD-25 · **KLR-G** · LMP-A (Pembatalan, Reputasi) · C1
*Dicabut, jangan diterapkan:* **REQ-FEE-05** (konsekuensi ambang 3×: auto-close toko & verifikasi ulang) — beserta TC-CNC-02, 03, 05, 06, 07 yang dicoret di §4.3.3, dan endpoint `POST /admin/stores/{id}/reopen` yang **dihapus** dari §2.4.11

**5. Test**

| Kelompok | ID |
|---|---|
| Pembatalan & refund | TC-CNL-01 s/d 09 |
| Cancel counter vendor | TC-CNC-01, **04**, **08**, **09**, **10**, **11**, **12** |
| Deposit saat pembatalan | TC-DEP-03 |
| Konsistensi stok | TC-STK-03, TC-STK-04 |
| E2E | **E2E-06** paruh pertama: order → vendor decline → refund ke saldo |

**6. Kriteria selesai**

- [ ] Test hijau: TC-CNL-01…09; TC-CNC-01, 04, 08…12; TC-DEP-03; TC-STK-03, 04; E2E-06 paruh pertama
- [ ] TC-CNC-02, 03, 05, 06, 07 **tetap tidak diimplementasikan** — statusnya dicoret di §4.3.3; menuliskannya kembali adalah penyimpangan
- [ ] Auto-cancel sistem **ikut** menaikkan counter (REQ-FEE-04, TC-CNC-04); pembatalan setelah cutoff **tidak** (REQ-CNL-10)
- [ ] Deposit selalu kembali **100%** pada setiap pembatalan sebelum serah-terima (TC-CNL-09, TC-DEP-03); ongkir 100%; service fee tidak dikembalikan
- [ ] Tombol Cancel muncul sesuai policy — dan kondisinya diuji, bukan hanya dilihat di layar
- [ ] `tsc` + lint bersih; cakupan cabang `domain/cancellation/` ≥ 90%
- [ ] **Otorisasi terverifikasi langsung:** hanya pemilik orderline yang dapat membatalkan dan hanya vendor pemilik store yang dapat decline — diuji dengan aktor salah → 403; `cancelled_by` diuji **tidak** dapat diubah lewat payload
- [ ] Perhitungan refund **selalu di server** — payload yang membawa nilai refund diabaikan (perluasan TC-SEC-03)
- [ ] **N+1 / indeks:** perhitungan `cancel_rate` tidak memindai seluruh tabel order — indeks pada `order_lines(store_id, status, cancelled_at)` ada dan `EXPLAIN` membuktikannya
- [ ] **Prototipe dicocokkan:** `renter/order-detail.html`, `vendor/order-detail.html`, `public/item-detail.html`, `public/store-detail.html`, `vendor/item-list.html`
- [ ] Cancellation policy tampil sebagai **atribut** `badge-attr`, bukan badge status (P4)
- [ ] C9: seeder diperbarui — toko demo dengan beberapa pembatalan agar `cancel_rate` bernilai nyata
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Satu commit.** Refund, counter, dan kondisi tombol Cancel adalah satu aturan yang dibaca dari satu tabel policy; memisahkannya menghasilkan keadaan setengah jalan di mana refund benar tetapi counter belum, atau sebaliknya.

`feat(cancellation): CancellationPolicy, refund tiga komponen, cancel counter permanen`

**8. Model & effort**

**Opus, effort tinggi.** Sprint uang: refund tiga komponen dengan cutoff, service fee non-refundable, dan atribusi pembatalan yang menentukan siapa menanggung apa. Ditambah jebakan khusus — lima TC dicoret dan satu REQ dicabut, sehingga model yang "melengkapi" pola dari dokumen legacy justru akan mengembalikan aturan yang sengaja dibuang.

---
### S10 — Pengiriman Dasar

**Dependensi:** S8 (serah-terima adalah transisi)
**Kenapa hanya dua jalur:** store pickup dan in-house tidak butuh integrasi eksternal, sehingga alur serah-terima lengkap tanpa menunggu sandbox kurir.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/vendor/pesanan/[id]` | Panel `waitingForPickup` dengan **"Mulai Masa Sewa"**; panel `waitingForDelivery` dengan form **driver (nama + telepon)** dan **"Mulai Pengiriman"** | `vendor/order-detail.html` |
| `/pesanan/[orderNumber]` | Panel `waitingForPickup` berlabel aktor **"Siap Kamu Ambil"**; panel `outForDelivery` dengan data driver dan **"Konfirmasi Barang Diterima"** | `renter/order-detail.html` |
| `/checkout` · `/keranjang` | Opsi metode kirim (pickup / in-house) beserta ongkir hasil S6 | `renter/checkout.html` · `renter/cart.html` |
| `/items/[slug]` | Bagian opsi pengiriman item | `public/item-detail.html` |

> **Tidak dibangun di sprint ini** (PAGE-LIST §F.1, Fase 2): layar pemilihan kurir online, Find Driver, dan pelacakan Go-Send/Deliveree. Kolom `provider`, `find_driver_enabled`, dan `attempt_count` **tetap dibuat** di skema supaya Fase 2 hanya menambah adapter.

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `deliveries` (termasuk `provider`, `find_driver_enabled`, `attempt_count` yang belum dipakai) | §2.2.4 |
| Endpoint | `POST /vendor/order-lines/{id}/start-rental` — store pickup | §2.4.6 |
| Endpoint | `POST /vendor/order-lines/{id}/out-for-delivery` — `driver_name`, `driver_phone` | §2.4.6 |
| Endpoint | `POST /order-lines/{id}/confirm-received` (dilengkapi dari S8 untuk kedua jalur) | §2.4.5 |
| Otorisasi | Nomor telepon driver **hanya** terlihat oleh pihak yang berkepentingan pada order itu | §2.5.7 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /vendor/order-lines/{id}/start-rental` | "Mulai Masa Sewa" pada panel `waitingForPickup` `/vendor/pesanan/[id]` |
| `POST /vendor/order-lines/{id}/out-for-delivery` | "Mulai Pengiriman" setelah mengisi nama & telepon driver, panel `waitingForDelivery` |
| `POST /order-lines/{id}/confirm-received` | "Konfirmasi Barang Diterima" pada panel `waitingForPickup` (jalur pickup) **dan** `outForDelivery` (jalur antar) di `/pesanan/[orderNumber]` |
| Data driver | Panel `outForDelivery` `/pesanan/[orderNumber]` — satu-satunya permukaan renter yang menampilkan nomor telepon driver |

**4. Keputusan bisnis yang berlaku**

REQ-ORD-08, 09, 10 · REQ-DLV-12, 13 · **KLR-H** · C1
*Tidak berlaku:* REQ-DLV-01 s/d 11 (kurir online, Fase 2) · REQ-CART-04 (Combine Delivery, Fase 3) · REQ-CRN-02, REQ-INT-02, 03

**5. Test**

| Kelompok | ID |
|---|---|
| Auto-update status pengiriman | TC-CRN-04, TC-CRN-05 — diuji di sini sebagai **aturan domain**; jobnya dipasang S11 |
| Konsistensi stok | TC-STK-01 (order sampai `renting` lewat kedua jalur) |
| Otorisasi | TC-AUT-01, **TC-AUT-11** *(ditambahkan ke §4.3.9 untuk sprint ini — nomor telepon driver)* |
| E2E | **E2E-04** paruh pertama: checkout in-house → renting; **E2E-03** bagian pickup → renting |

**6. Kriteria selesai**

- [ ] Test hijau: TC-CRN-04, 05 (aturan domain); TC-STK-01; TC-AUT-01, TC-AUT-11; E2E-03 & E2E-04 sampai `renting`
- [ ] Kedua jalur mencapai `renting`; data driver tersimpan dan tampil ke renter
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi terverifikasi langsung:** `start-rental` dan `out-for-delivery` diuji dengan vendor lain → 403 lewat `store_users`; **nomor telepon driver diuji tidak terbaca** oleh user yang bukan pihak pada order itu (TC-AUT-11) — diperiksa pada respons API, bukan pada komponen yang tidak dirender
- [ ] **N+1 / indeks:** indeks pada `deliveries(order_line_id)`; panel order tidak menambah query per baris
- [ ] **Prototipe dicocokkan:** `vendor/order-detail.html` (panel `waitingForPickup`, `waitingForDelivery`), `renter/order-detail.html` (panel `waitingForPickup`, `outForDelivery`)
- [ ] Label aktor benar: renter melihat **"Siap Kamu Ambil"**, vendor melihat **"Menunggu Kamu Kirim"**; keduanya `badge-menunggu` (P2)
- [ ] Kolom kurir Fase 2 ada di skema tetapi **tidak** muncul di UI
- [ ] C9: seeder diperbarui — satu order pada tiap jalur serah-terima
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Satu commit.** Dua jalur serah-terima berbagi satu tabel dan satu transisi tujuan; memecahnya menghasilkan commit tengah dengan `deliveries` yang hanya melayani separuh alur.

`feat(delivery): deliveries, store pickup, in-house delivery, konfirmasi penerimaan`

**8. Model & effort**

**Sonnet.** Dua transisi lurus yang mesinnya sudah dibangun S8, satu tabel, dan dua form. Tidak menyentuh uang, ketersediaan, maupun konkurensi. Satu hal yang perlu ketelitian — visibilitas nomor telepon driver — sudah dipagari TC-AUT-11.

---
### S11 — Job Terjadwal

**Dependensi:** S8 (mesin status) dan S9 (aturan counter)
**Kenapa MVP:** tanpa `autoCancelOrders`, order yang ditinggalkan menahan reservasi selamanya. Tanpa `autoUpdateOrderStatus`, order tidak pernah `completed` dan `outstanding_quantity` tidak pernah turun.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/admin` | Panel **Job Terjadwal** terisi nyata: nama job, jadwal, status terakhir, tombol **"Jalankan Ulang"** → Toast "Job dijalankan ulang — masuk antrean BullMQ"; panel Aktivitas Terbaru | `admin/dashboard.html` |
| `/pesanan/[orderNumber]` · `/vendor/pesanan/[id]` | **`.countdown-chip`** — penghitung mundur tenggat auto-cancel pada panel status yang punya tenggat | `renter/order-detail.html` · `vendor/order-detail.html` |

> Job terjadwal **bukan halaman** (PAGE-LIST §F.2). Ia hadir sebagai penghitung mundur dan perubahan status pada halaman order; satu-satunya permukaan admin adalah panel retry di dashboard.

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Penjadwal | **BullMQ repeatable jobs** dengan cron expression + `tz` GMT+7, dikunci lewat Redis | §2.1.5 |
| Job | `autoCancelOrders` — **ketiga varian booking type**, memakai `businessHoursElapsed` untuk Standard | §1.2.16, KLR-B, KLR-C |
| Job | `autoUpdateOrderStatus` — 24 jam (`outForDelivery → renting`) & 48 jam (`returned → completed`) | §2.3.2, REQ-ORD-16 |
| Job | `autoCancelPendingVerification` — 24 jam | §2.3.2 |
| Job | **Deteksi overdue** (`renting → overdueNegotiation`, REQ-ORD-20) | §2.3.3, KLR-D |
| Job | **Cron 2 hari `forfeited → dispute`** (REQ-CRN-15) dengan `dispute_origin = 'forfeit'` | §2.3.3, KLR-D |
| Job | Pembersihan reservasi kedaluwarsa (`held` melewati `expires_at`) | §2.3.3 |
| Endpoint | `POST /admin/jobs/{jobName}/retry` | §2.4.11 |
| Idempotensi | Kriteria berbasis **state saat ini**, bukan penanda "sudah pernah jalan" | §2.5.5 |
| Free tier | Mitigasi instans di-sleep saat idle (`keepalive.yml`) benar-benar terpasang | §2.1.5, §5.2.3 |

*Tidak dibuat:* `resetCancelCounter` — **REQ-CRN-04 dicabut**, counter permanen tanpa reset (KLR-G).

**3. Titik hubung FE↔BE**

| Endpoint/job baru | Entry point UI |
|---|---|
| `POST /admin/jobs/{jobName}/retry` | Tombol "Jalankan Ulang" per baris job di `/admin` |
| Daftar status job | Panel Job Terjadwal di `/admin` — sumbernya state antrean, bukan tabel yang ditulis manual |
| Seluruh job terjadwal | **Tidak dipicu UI.** Efeknya terlihat sebagai badge yang berubah di `/pesanan` dan `/vendor/pesanan`, dan sebagai `.countdown-chip` yang menyatakan tenggatnya lebih dulu — sehingga perubahan status tidak terasa muncul entah dari mana |

**4. Keputusan bisnis yang berlaku**

REQ-CRN-01, 06, 08, 15 · matriks §1.2.16 (**sembilan sel**) · REQ-ORD-16, 20 · REQ-CMS-02 (retry job) · **KLR-B** · **KLR-C** · **KLR-D** · C1 · C2
*Dicabut:* REQ-CRN-04

**5. Test**

| Kelompok | ID |
|---|---|
| **Matriks auto-cancel — G4** | TC-CRN-01a…01e · **TC-CRN-02a**, 02b, 02c · **TC-CRN-03a**, 03b |
| Auto-update status | TC-CRN-04, 05, 06, 07, 07b, 08, 09, 10 |
| **Idempotensi — G9** | TC-CRN-11, TC-CRN-12 |
| Hari libur × auto-cancel | TC-HOL-08 |
| Overdue & forfeit lewat cron | TC-OVD-01, 09, 15, **16** |
| Reservasi kedaluwarsa | TC-STK-09 |
| Konkurensi | TC-CON-07 |
| E2E | **E2E-04** (auto-complete 48 jam), **E2E-07**, **E2E-11** bagian cron 2 hari |

**6. Kriteria selesai**

- [ ] Test hijau: seluruh TC-CRN (01a…12); TC-HOL-08; TC-OVD-01, 09, 15, 16; TC-STK-09; TC-CON-07; E2E-04, E2E-07, E2E-11 (bagian cron)
- [ ] **G4 terpenuhi:** sembilan sel matriks §1.2.16 masing-masing punya test, termasuk **pasangan pembeda TC-CRN-02a/03a** — bila keduanya memberi hasil sama, `businessHoursElapsed` tidak terpasang benar
- [ ] **G9 terpenuhi:** job dijalankan **2× berturut-turut tidak menggandakan efek** (TC-CRN-11); job gagal di tengah lalu diulang tetap benar (TC-CRN-12); cron `forfeited` diulang tidak menggandakan denda (TC-OVD-16)
- [ ] Jam operasional dihormati untuk **Standard** dan diabaikan untuk **Delay** (TC-CRN-02a vs 03a)
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi terverifikasi langsung:** `POST /admin/jobs/{jobName}/retry` diuji dengan admin tanpa izin modul → 403; job tidak mengekspos data pengguna lewat log — diperiksa pada keluaran log, bukan diasumsikan
- [ ] ⚡ Job memproses dalam **batch**; query berindeks (`EXPLAIN` untuk tiap query pemindaian); durasi tiap job dipantau dan tercatat
- [ ] **N+1 / indeks:** indeks pada `order_lines(status, deadline_at)` dan `item_reservations(state, expires_at)` ada dan terpakai
- [ ] Repeatable job **tidak berjalan ganda** meski ada lebih dari satu instans API (kunci Redis) — diuji dengan dua worker
- [ ] `keepalive.yml` aktif dan mitigasi sleep free tier §5.2.3 terbukti bekerja
- [ ] **Prototipe dicocokkan:** `admin/dashboard.html` (panel Job Terjadwal + retry), `.countdown-chip` di dua halaman order-detail
- [ ] Toast "Job dijalankan ulang" persis dari Peta Aksi → Toast (P3)
- [ ] C9: seeder diperbarui — riwayat job termasuk satu kegagalan agar tombol retry punya sasaran
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah tiga** — ketiganya punya kriteria idempotensi yang berbeda dan diuji terpisah:

1. `feat(jobs): penjadwal BullMQ, kunci Redis, dead letter, endpoint retry admin`
2. `feat(jobs): autoCancelOrders (3 booking type) + autoCancelPendingVerification + pembersihan reservasi`
3. `feat(jobs): autoUpdateOrderStatus, deteksi overdue, cron 2 hari forfeited → dispute`

**8. Model & effort**

**Opus, effort tinggi.** Job ini yang mengeksekusi jalur `forfeited` dan menyentuh ketersediaan lewat pelepasan reservasi. Idempotensinya berbasis state saat ini, bukan penanda — pola yang mudah "diperbaiki" menjadi penanda oleh model yang mengejar kesederhanaan, dan hasilnya adalah job yang berhenti bekerja setelah kegagalan pertama.

---
### S12 — Return, Inspeksi, Dispute & Antrean

**Dependensi:** S8 (mesin status) dan S10 (return mengikuti serah-terima)
**Kenapa di sini:** menutup siklus. Sebelum sprint ini, stok tidak pernah kembali lewat jalur normal `returned → completed`.

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/dispute/baru` | Form laporan: pilihan order, topik, kronologi, lampiran; Toast "Dispute diajukan — vendor 2×24 jam" | `renter/dispute-create.html` |
| `/dispute/[id]` | `.layout-rail-narrow`, `Timeline` kronologi, daftar pesan, form balasan; Toast "Balasan terkirim" | `renter/dispute-detail.html` |
| `/dispute` | Daftar laporan yang menyangkut order renter: nomor order + topik + status dispute, **tanpa** tab status order | ***turunan*** `renter/order-list.html` (PAGE-LIST §C.2 no. 12) |
| `/vendor/dispute` | **Resolution Center** — `Tabs` komponen (dua tab), `EmptyState`, **tanpa toast aksi** | `vendor/dispute-list.html` |
| `/vendor/dispute/[id]` | Tiga aksi REQ-COM-07 (kirim pesan, tutup laporan, eskalasi) + penanda `dispute_origin` (`damage`/`forfeit`) | ***turunan*** `renter/dispute-detail.html` (PAGE-LIST §C.3 no. 13) |
| `/vendor/dispute/baru` | Isi sama, pelapor adalah vendor | ***turunan*** `renter/dispute-create.html` (no. 14) |
| `/vendor/pesanan/[id]` | "Laporkan Kerusakan" (panel `returned`) dan "Inspeksi & Selesaikan" | `vendor/order-detail.html` |
| `/pesanan/[orderNumber]` | Tombol "Return"; panel `dispute` dengan "Lihat Detail Dispute" | `renter/order-detail.html` |
| `/admin/resolution-center` | Kolom `dispute_origin` dan `raised_by_type` termasuk **`system`**; dispute asal-`forfeit` tetap tampil walau tertutup otomatis | ***turunan*** `admin/order-list.html` (PAGE-LIST §C.4 no. 12) |
| `/admin/dispute/[id]` | Aksi admin: balas, tutup, kembalikan ke `returned` **hanya bila `dispute_origin = 'damage'`**; state baca-saja untuk dispute asal-`forfeit` | ***turunan*** `renter/dispute-detail.html` (no. 13) |
| **GAP-01** | **Pilihan renter berikutnya** ("tunggu" vs "batal, refund 100%") — **tidak ada prototipenya**. Jangan mendesain bebas: angkat pertanyaannya, kerjakan sisi BE dan sisa sprint lebih dulu | — |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `disputes` (+ `dispute_origin`, `raised_by_type` termasuk `system`), `dispute_images`, `dispute_messages`, `dispute_status_histories` | §2.2.8 |
| Endpoint | `POST/GET/PATCH /disputes` · `/{id}` — **hanya pembuat yang boleh mengedit** | §2.4.9 |
| Endpoint | `POST /disputes/{id}/messages` · `/close` · `/escalate` | §2.4.9 |
| Endpoint | **`POST /order-lines/{id}/queue-response`** — `wait` \| `cancel` (REQ-ORD-29/30) | §2.4.5 |
| Endpoint | `GET/PATCH /admin/disputes/{id}` | §2.4.11 |
| Domain | Notifikasi antrean **dua titik kirim saja**: PERINGATAN saat `renting → overdueNegotiation`, FINAL saat `→ forfeited`. Cron `forfeited → dispute` **tidak** mengirim lagi | §2.3.3, KLR-E |
| Domain | Renter berikutnya memilih batal → **refund 100%**, `cancel_reason = item_unavailable_due_to_dispute` — **jalur kode berbeda** dari refund biasa, sehingga `no_cancellation` tidak menimpanya | KLR-E, REQ-ORD-30 |
| Guard | `dispute → returned` **hanya sah** untuk `dispute_origin = 'damage'`; asal-`forfeit` ditutup otomatis ke `completed` | §2.3.2, REQ-ORD-38 |
| Storage | Lampiran dispute di bucket **privat** (adapter dari S2) | §2.5.9 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /disputes` | "Kirim Laporan" di `/dispute/baru` dan `/vendor/dispute/baru`; dipicu juga dari "Laporkan Kerusakan" `/vendor/pesanan/[id]` |
| `GET /disputes` · `/{id}` | Daftar `/dispute` & `/vendor/dispute`; detail `/dispute/[id]` & `/vendor/dispute/[id]` |
| `PATCH /disputes/{id}` | Aksi edit di detail — **hanya untuk pembuat**; tombolnya tidak dirender untuk pihak lain **dan** ditolak server |
| `POST /disputes/{id}/messages` | "Kirim Balasan" di `/dispute/[id]` |
| `POST /disputes/{id}/close` · `/escalate` | Aksi tutup laporan dan eskalasi di `/vendor/dispute/[id]` |
| **`POST /order-lines/{id}/queue-response`** | **GAP-01 — belum ada entry point.** Tanpa layar ini, endpointnya menjadi fitur backend tanpa jalur UI. Bila GAP-01 belum diputuskan saat sprint berjalan: endpoint tetap dibuat dan diuji, tetapi sprint **tidak boleh** ditutup sebagai selesai penuh — catat sebagai blocking di Format Summary |
| `GET/PATCH /admin/disputes/{id}` | Aksi admin di `/admin/dispute/[id]`; daftar di `/admin/resolution-center` |

**4. Keputusan bisnis yang berlaku**

REQ-ORD-15, 17, 23, 29, 30, 37, 38 · REQ-COM-02 s/d 08 · **KLR-E** · KLR-D · LMP-A (Wanprestasi, Deposit saat wanprestasi) · C1
*Tidak berlaku:* REQ-COM-01, 09 (inbox/messaging, Fase 2) · REQ-FIN-06 (pembagian deposit / Deposit History, Fase 2 — **tidak ada** di `/admin/dispute/[id]`)

**5. Test**

| Kelompok | ID |
|---|---|
| Dispute & antrean | TC-QUE-01, **02**, 03, 04, 05, **06** |
| Overdue → dispute otomatis | TC-OVD-12, 13, 15, 16, 17, 20, 21 |
| Konsistensi stok | TC-STK-05 |
| Otorisasi | TC-AUT-09 |
| Security | TC-SEC-07, TC-SEC-08 (lampiran dispute di bucket privat) |
| Performa | TC-PRF-01 (query "siapa mengantre untuk item ini" memakai indeks GiST) |
| E2E | **E2E-08**, **E2E-11**, dan **E2E-03** ekor: return → inspect & finish |

**6. Kriteria selesai**

- [ ] Test hijau: TC-QUE-01…06; TC-OVD-12, 13, 15, 16, 17, 20, 21; TC-STK-05; TC-AUT-09; TC-SEC-07, 08; TC-PRF-01; E2E-03 (tuntas), E2E-08, E2E-11
- [ ] Alur `renting → returned → dispute → returned → completed` berjalan; `outstanding_quantity` kembali (TC-STK-05)
- [ ] **TC-QUE-02 dan TC-QUE-06 lulus lewat jalur kode yang berbeda** dari refund biasa — bila keduanya lolos lewat jalur yang sama, `no_cancellation` akan menimpanya dan renter yang tidak bersalah kehilangan uangnya
- [ ] Renter berikutnya menerima notifikasi pada **dua titik kirim** dan hanya dua — cron `forfeited → dispute` tidak mengirim ulang
- [ ] `dispute → returned` ditolak untuk `dispute_origin = 'forfeit'`; dispute asal-`forfeit` ditutup otomatis ke `completed` tanpa menunggu admin
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi terverifikasi langsung:** vendor tidak dapat mengedit laporan renter dan sebaliknya (TC-AUT-09) — diuji pada `PATCH /disputes/{id}`, bukan disimpulkan dari tombol yang tidak dirender; lampiran hanya dapat diakses lewat signed URL (TC-SEC-07, 08)
- [ ] **N+1 / indeks:** query antrean memakai **indeks GiST** `item_reservations` (`EXPLAIN`); indeks pada `disputes(order_line_id)` dan `dispute_messages(dispute_id, created_at)`
- [ ] **Prototipe dicocokkan:** `renter/dispute-create.html`, `renter/dispute-detail.html`, `vendor/dispute-list.html`, `vendor/order-detail.html`, `renter/order-detail.html`; lima halaman turunan mengikuti delta PAGE-LIST §C.2 no. 12, §C.3 no. 13–14, §C.4 no. 12–13
- [ ] Badge dispute memakai **mesin Dispute** (`badge-attr`): Terbuka / Sedang Ditinjau / Ditutup (P2, P4)
- [ ] **GAP-01 ditutup atau dicatat sebagai blocking** — tidak boleh lewat diam-diam
- [ ] Tidak ada pembagian deposit di `/admin/dispute/[id]` (REQ-FIN-06 Fase 2)
- [ ] C9: seeder diperbarui — dispute asal `damage` dan asal `forfeit`, plus satu renter yang mengantre
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah tiga:**

1. `feat(disputes): disputes + tabel turunan, endpoint, aturan edit hanya pembuat, lampiran privat`
2. `feat(orders): return, inspect & finish, guard dispute_origin, notifikasi antrean 2 titik`
3. `feat(web): dispute renter & vendor, resolution center, permukaan admin`

**8. Model & effort**

**Opus, effort tinggi.** Sprint dispute — kategori yang disebut eksplisit. Dua jebakan spesifik: `dispute_origin` yang menentukan sah-tidaknya `dispute → returned` (salah di sini menghasilkan rantai pengurangan stok ganda), dan refund antrean yang **wajib** melewati jalur kode berbeda dari refund biasa. Keduanya jenis kesalahan yang tampak benar di layar.

---
### S13 — Ledger, Saldo & Withdrawal

**Dependensi:** S8 (mesin status) dan S12 (ledger mencatat konsekuensi seluruh transisi)

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/saldo` | Kartu saldo + **Riwayat Transaksi (Ledger) sebagai `.table` + `.mono`** (pengecualian numerik AUD-LAY-02), state saldo negatif, tombol **"Lunasi Rp… dari saldo toko"**; Toast "Tunggakan dilunasi — penarikan terbuka kembali" | `renter/balance.html` |
| `/penarikan` | Form penarikan + gerbang bank info; Toast "Penarikan diajukan" + `danger` "Penarikan tidak dapat diajukan — saldo ≤ Rp0 (REQ-FIN-18)" | `renter/withdrawal.html` |
| `/vendor/saldo` | Pemilih toko; jenis entri sisi vendor (dana sewa − service fee vendor, ongkir in-house, `overdue_charge`, deposit `forfeit` penuh); kolom status **rilis otomatis setelah `renting` 1×24 jam** | ***turunan*** `renter/balance.html` (PAGE-LIST §C.3 no. 15) |
| `/vendor/penarikan` | Saldo sumber adalah saldo toko; disetujui lewat **tab Vendor Withdrawal** di CMS | ***turunan*** `renter/withdrawal.html` (no. 16) |
| `/admin/withdrawal` | **Satu** menu sidebar, tab **User/Vendor**, `EmptyState`, modal "Setujui Penarikan?"; Toast "Penarikan disetujui — tidak dapat dibatalkan" & "Ditandai Dana Dikirim — maks. 2×24 jam (REQ-FIN-08)" | `admin/withdrawal.html` |
| `/akun/bank` | Gerbang wajib sebelum withdraw (dibuat S1, gerbangnya aktif sekarang) | ***turunan*** `renter/addresses.html` |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `ledger_entries` (append-only, `entry_type` termasuk `balance_offset`, `debt_settlement`, `uncovered_loss`, penanda `is_memo`), `withdrawals`, `deposit_splits` | §2.2.6, §2.3.4 |
| Domain | **`domain/ledger/Ledger`** — mutasi uang, pencatatan berpasangan, entri memo tidak ikut saldo maupun rekonsiliasi | §2.2.6, §2.5.6 |
| Domain | Rilis dana vendor +24 jam sejak `renting`; **pelepasan deposit ke saldo renter** menurut disposisi per jalur §2.3.4 | REQ-FIN-07, 11 |
| Endpoint | `GET /me/balance` (`can_withdraw` **false bila `balance_cents <= 0`**, `usable_for_checkout` **0 bila negatif**, `debt_cents`, daftar saldo toko) | §2.4.8 |
| Endpoint | **`POST /me/balance/offset`** — set-off manual saldo toko ke utang renter | §2.4.8 |
| Endpoint | `GET /me/transactions` · `POST /me/withdrawals` · `GET /vendor/stores/{id}/transactions` · `/withdrawals` | §2.4.8 |
| Endpoint | `GET/PATCH /admin/withdrawals/{id}` — approve, mark paid | §2.4.11 |
| Rekonsiliasi | `SUM(ledger)` = `balance_cents`; rekonsiliasi terjadwal | §2.5.6, §5.5 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `GET /me/balance` | Kartu saldo `/saldo`; blok pakai-saldo `/checkout`; angka di `<AppShell>` |
| `GET /me/transactions` | Tabel Riwayat Transaksi (Ledger) di `/saldo` |
| **`POST /me/balance/offset`** | Tombol **"Lunasi Rp… dari saldo toko"** di `/saldo` — satu-satunya jalur set-off manual (REQ-FIN-19) |
| `POST /me/withdrawals` | "Ajukan Penarikan" di `/penarikan`; ditolak bila saldo ≤ 0 atau bank info kosong |
| `GET /vendor/stores/{id}/transactions` · `/withdrawals` | `/vendor/saldo` dan `/vendor/penarikan` |
| `GET/PATCH /admin/withdrawals/{id}` | Modal "Ya, Setujui" dan tombol "Tandai Dana Dikirim" di `/admin/withdrawal` |
| Entri ledger otomatis | **Tidak dipicu UI** — dihasilkan efek samping transisi §2.3.3. Permukaan bacanya adalah tabel ledger `/saldo` dan `/vendor/saldo` |

**4. Keputusan bisnis yang berlaku**

REQ-FIN-01 s/d 05, 07, 09 s/d 14 · REQ-FIN-17, 18, 19, 20 · REQ-ORD-37 · **KLR-F** · KLR-D · KLR-E · LMP-A (Uang, Deposit, Deposit saat wanprestasi) · C1 · C2
*Tidak berlaku:* REQ-FIN-06 (deposit split oleh admin, Fase 2 — tabel `deposit_splits` dibuat, permukaannya tidak)

**5. Test**

| Kelompok | ID |
|---|---|
| Kebenaran uang | TC-FIN-07, **08**, **09**, **10** |
| Deposit & saldo platform | TC-DEP-01, 02, 03, 06, 07, 08, 09, 10, **18**, **19**, **20**, **21**, **22**, **23**, **24** |
| Overdue → ledger | TC-OVD-07, 10, 11, 21 |
| Konkurensi | **TC-CON-08** (dua withdrawal paralel melebihi saldo) |
| Security | TC-SEC-15 (withdraw ke bank info milik orang lain), TC-SEC-04 |
| E2E | **E2E-06** (refund → saldo → dipakai order berikutnya), **E2E-09** (withdraw → approve → mark paid) |

**6. Kriteria selesai**

- [ ] Test hijau: TC-FIN-07…10; TC-DEP-01, 02, 03, 06…10, 18…24; TC-OVD-07, 10, 11, 21; TC-CON-08; TC-SEC-04, 15; E2E-06, E2E-09
- [ ] **G5 (kebenaran uang) terpenuhi:** `SUM(ledger)` = `balance_cents` pada seluruh akun; rekonsiliasi harian bersih setelah 1.000 transaksi (TC-FIN-10)
- [ ] Order selesai → entri vendor, fee platform, dan pelepasan deposit **sesuai disposisi per jalur §2.3.4** — bukan disimpulkan dari riwayat status
- [ ] **Deposit order ber-riwayat dispute tidak dilepas otomatis** (TC-DEP-02)
- [ ] Withdraw ditolak tanpa bank info dan saat `balance_cents <= 0` (TC-DEP-18)
- [ ] Saldo negatif **hanya** lahir dari denda cron, wajib lunas di order berikutnya (TC-DEP-19, 20, 21); saldo toko **tidak** otomatis menutup utang renter (TC-DEP-23) — set-off hanya manual (TC-DEP-22)
- [ ] Entri `uncovered_loss` bertanda `is_memo` **tidak** ikut perhitungan saldo maupun rekonsiliasi
- [ ] Entri ledger dengan idempotency key sama disisipkan 2× → satu entri (TC-FIN-09)
- [ ] `tsc` + lint bersih; cakupan cabang `domain/ledger/` ≥ 90%
- [ ] **Otorisasi terverifikasi langsung:** withdraw hanya ke bank info milik sendiri (TC-SEC-15); persetujuan **wajib** admin ber-izin modul; `POST /me/balance/offset` diuji menolak `store_id` yang bukan milik pemanggil, jumlah > saldo toko, dan jumlah > utang
- [ ] Dua withdrawal paralel tidak melebihi saldo (TC-CON-08) — dibuktikan di bawah konkurensi, bukan dengan pemeriksaan berurutan
- [ ] **N+1 / indeks:** ledger **diindeks per akun** (`ledger_entries(account_type, account_id, created_at)`); indeks unik pada idempotency key; saldo dibaca dari cache dengan rekonsiliasi terjadwal; tabel ledger `/saldo` diukur penghitung query
- [ ] **Prototipe dicocokkan:** `renter/balance.html`, `renter/withdrawal.html`, `admin/withdrawal.html`; dua halaman turunan mengikuti delta PAGE-LIST §C.3 no. 15–16
- [ ] Ledger dirender sebagai **`.table` + `.mono`**, bukan kartu (P8); badge withdrawal memakai **mesin Withdrawal** (P2)
- [ ] Sidebar admin punya **satu** menu Withdrawal; pemisahan user/vendor tetap sebagai tab (AUD-28)
- [ ] C9: seeder diperbarui — saldo positif, saldo negatif, dan penarikan pada tiap status
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah tiga** — ledger adalah domain murni yang harus hijau sebelum ada endpoint yang menulis ke sana:

1. `feat(ledger): ledger_entries append-only, domain Ledger, entri memo, rekonsiliasi`
2. `feat(finance): saldo, set-off manual, withdrawal renter & vendor`
3. `feat(admin): approve & mark paid withdrawal`

**8. Model & effort**

**Opus, effort tinggi.** Ledger, saldo, dan deposit sekaligus — tiga kategori effort tinggi dalam satu sprint. Pencatatan berpasangan, entri memo yang sengaja tidak menyeimbang, saldo yang boleh negatif hanya pada satu jalur, dan withdraw paralel. Setiap satu di antaranya cukup untuk merusak rekonsiliasi tanpa memunculkan satu pun error.

---
### S13b — Review

**Dependensi:** S12 (review butuh order `completed`)

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/review/[orderLineId]` | `RatingStars` (`--glyph-*`), form komentar, subjek item & toko; Toast "Ulasan terkirim — tayang setelah moderasi" | `renter/review-form.html` |
| `/vendor/review/[orderLineId]` | Subjek tunggal **renter**, visibilitas terbatas (REQ-RVW-06), **ditolak bila order pernah `forfeited`** (REQ-RVW-03) | ***turunan*** `renter/review-form.html` (PAGE-LIST §C.3 no. 17) |
| `/pesanan/[orderNumber]` | Tombol "Tulis Review" pada panel `completed` | `renter/order-detail.html` |
| `/items/[slug]` | Bagian **Ulasan (n)** + `RatingStars` agregat; JSON-LD **`AggregateRating`** | `public/item-detail.html` |
| `/toko/[slug]` | Rating toko + `AggregateRating` pada `LocalBusiness` | `public/store-detail.html` |
| `/admin/review` | Pratinjau isi review, aksi **sembunyikan** (akses **D**) dengan pernyataan agregat dihitung ulang | ***turunan*** `admin/order-list.html` (PAGE-LIST §C.4 no. 14) |
| `/admin/platform-settings` | Ambang kebijakan (`forfeit_rate_warning_threshold`) + jejak `updated_by_admin_id` — **sub-halaman Admin Access Control**, bukan modul CMS baru | ***turunan*** `renter/profile.html` (no. 15) |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Skema | `reviews`, `review_reveal_jobs` | §2.2.9 |
| Domain | **Double-blind reveal** — review tidak tampil sebelum kedua pihak menulis atau jendela 14 hari berakhir | §2.2.9, KLR-L |
| Domain | Agregasi `rating_avg` / `rating_count` ke `items` dan `stores`; `forfeit_rate` sebagai persentase dengan penyebut order yang pernah `renting` | §2.2.1, §2.2.9, LMP-A (Reputasi) |
| Job | Pembuka jendela reveal (BullMQ, memakai penjadwal S11) | §2.1.5 |
| Endpoint | `POST /order-lines/{id}/reviews` — ditolak bila order pernah `forfeited` **hanya untuk review terhadap renter** | §2.4.5, REQ-RVW-03 |
| Endpoint | `POST /vendor/order-lines/{id}/reviews` · `GET /items/{id}/reviews` | §2.4.6, §2.4.3 |
| Endpoint | `PATCH /admin/reviews/{id}/hide` · `GET/PATCH /admin/platform-settings` | §2.4.11 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| `POST /order-lines/{id}/reviews` | "Kirim Review" di `/review/[orderLineId]`, dicapai dari "Tulis Review" panel `completed` |
| `POST /vendor/order-lines/{id}/reviews` | Form di `/vendor/review/[orderLineId]` |
| `GET /items/{id}/reviews` | Bagian Ulasan di `/items/[slug]` (paginasi) |
| `PATCH /admin/reviews/{id}/hide` | Aksi sembunyikan di `/admin/review` |
| `GET/PATCH /admin/platform-settings` | Form ambang di `/admin/platform-settings`; nilainya dibaca panel risiko `/vendor/pesanan/[id]` (dibuat S8) |
| Agregat rating | `RatingStars` di `/items/[slug]`, `/toko/[slug]`, dan kartu item `/items` |

**4. Keputusan bisnis yang berlaku**

REQ-RVW-01 s/d 08 · REQ-CMS-01, 10 · **KLR-L** · LMP-A (Review, Reputasi) · C1 · C3 (JSON-LD `AggregateRating`)

**5. Test**

| Kelompok | ID |
|---|---|
| Review | TC-RVW-01 s/d **21** (seluruhnya) |
| Otorisasi | TC-AUT-08 |
| SEO | TC-SRC-04 (`AggregateRating` ikut tervalidasi) |

**6. Kriteria selesai**

- [ ] Test hijau: TC-RVW-01…21; TC-AUT-08; TC-SRC-04
- [ ] Review **tidak tampil** sebelum kedua pihak menulis atau jendela 14 hari berakhir (TC-RVW-03, 04, 05)
- [ ] Review tanpa transaksi / order belum `completed` ditolak (TC-RVW-02); batas **satu review per subjek per orderline** (TC-RVW-06)
- [ ] Order yang pernah `forfeited` **hanya** memblokir review *terhadap renter* — review item/toko oleh renter tetap boleh (TC-RVW-11 vs **TC-RVW-13**)
- [ ] `forfeit_rate` memakai penyebut yang benar (TC-RVW-21); ambang hanya **memperingatkan**, tidak pernah memblokir (TC-RVW-19)
- [ ] Agregat cocok dengan hitungan nyata, termasuk setelah admin menyembunyikan review (TC-RVW-07, 08)
- [ ] `tsc` + lint bersih; cakupan cabang aturan reveal ≥ 90%
- [ ] **Otorisasi terverifikasi langsung:** review hanya dari orderline `completed` milik penulis — diuji dengan orderline milik orang lain → 403; **`GET /vendor/order-lines/{id}/renter-risk` diuji ditolak untuk vendor tanpa order aktif/tertunda dari renter itu** (TC-RVW-12); `PATCH /admin/reviews/{id}/hide` diuji dengan admin tanpa izin modul → 403
- [ ] Konten review disanitasi (perluasan TC-SEC-12)
- [ ] **N+1 / indeks:** indeks **parsial** pada review yang tampil (`WHERE is_visible`); agregat dibaca dari cache; halaman item diukur penghitung query
- [ ] C3: JSON-LD `AggregateRating` valid di `/items/[slug]` dan `LocalBusiness` di `/toko/[slug]`
- [ ] **Prototipe dicocokkan:** `renter/review-form.html`, `public/item-detail.html`, `public/store-detail.html`; tiga halaman turunan mengikuti delta PAGE-LIST §C.3 no. 17, §C.4 no. 14–15
- [ ] `/admin/platform-settings` **tidak** menambah baris pada matriks izin REQ-CMS-04 — ia sub-halaman Admin Access Control (PAGE-LIST §G no. 3)
- [ ] C9: seeder diperbarui — review dua arah yang sudah terbuka dan satu pasangan yang masih tertutup
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah dua:**

1. `feat(reviews): reviews, double-blind reveal + job, agregasi ke item & store`
2. `feat(admin): moderasi review + platform settings`

**8. Model & effort**

**Sonnet.** Sebagian besar sprint ini adalah form, daftar, agregasi, dan satu job yang penjadwalnya sudah ada. **Satu bagian bukan:** aturan reveal double-blind dan pengecualian `forfeited` yang hanya berlaku satu arah. **Kerjakan bagian itu lebih dulu, langsung dari TC-RVW-03, 04, 05, 11, 13** — bila tiga TC itu belum hijau, jangan lanjut ke agregasi dan tampilan.

---
### S14 — Audit Security & Performa

**Dependensi:** seluruh modul (audit mencari kelas masalah yang lahir dari **interaksi antar modul**)

**1. FE — komponen, halaman, route**

**Tidak ada halaman baru.** Yang dikerjakan adalah verifikasi atas halaman yang sudah ada:

| Sasaran | Yang diverifikasi | Prototype rujukan |
|---|---|---|
| Kontras WCAG AA | Belum pernah diukur alat (dinyatakan terbuka di `docs/design/README.md` §"Yang belum diverifikasi"). Termasuk token permukaan gelap `#C3CAD6` di atas `#111827` | `assets/tokens.css` |
| `prefers-reduced-motion` | Guard ada di `tokens.css`, belum diuji pada perangkat nyata | `assets/tokens.css` |
| Lintas-browser | `:focus-within`, `nth-of-type` pada `.tab-panel`, `<details>` sebagai grup nav, dan **`:has()` pada stepper reaktif** belum diuji di Safari/Firefox | `renter/order-detail.html` |
| Sticky CTA + keyboard mobile | Belum diuji bersamaan | 27 halaman `shell-app` |
| Perangkap fokus & runtutan tab Toast | Sudah dikerjakan S0 — di sini **diuji**, bukan dibangun ulang | seluruh halaman |

**2. BE — module, service, endpoint, skema**

**Tidak ada modul atau endpoint baru.** Bila audit menemukan kebutuhan perubahan, perubahannya masuk sebagai perbaikan pada modul asalnya, bukan sebagai modul baru.

| Sasaran | Isi |
|---|---|
| Uji beban | Jalur checkout & ketersediaan |
| Audit menyeluruh | §2.5.9 (security by design) + §2.5.10 (performa by design), butir demi butir |
| Penetrasi dasar | OWASP Top 10 |
| Dependensi | Review menyeluruh, bukan hanya `npm audit` otomatis |
| Secret | Verifikasi tidak ada secret di repo maupun di git history |
| Query | Profiling query lambat; penetapan anggaran performa **final** |

> **Yang dicari sprint ini adalah kelas masalah yang tidak muncul per modul** — misalnya kombinasi saldo, refund, dan withdrawal yang masing-masing benar tetapi bersama membuka celah. Mengulang test yang sudah hijau bukan tujuan sprint ini.

**3. Titik hubung FE↔BE**

| Yang diperiksa | Cara |
|---|---|
| **Endpoint tanpa jalur UI** | Inventarisasi seluruh endpoint §2.4 vs peta route §9.2. Setiap endpoint yang tidak punya entry point UI dicatat: apakah memang tanpa UI menurut desain (webhook, job, service internal) atau **fitur backend yang layarnya terlewat** |
| **Layar tanpa endpoint** | Kebalikannya: tombol yang tidak memanggil apa pun |
| **GAP-01 s/d GAP-04** | Status akhir tiap gap ditutup atau dinyatakan sadar-ditunda dengan alasan |

**4. Keputusan bisnis yang berlaku**

Tidak ada aturan bisnis baru. Yang berlaku: **C1**, **C2**, §2.5.1 s/d §2.5.10 seluruhnya, dan §4.9 sebagai daftar gerbang.

**5. Test**

| Kelompok | ID |
|---|---|
| Security | TC-SEC-01 s/d 15 (seluruhnya, dijalankan ulang sebagai satu rangkaian) |
| Performa | TC-PRF-01 s/d 08 (seluruhnya, dengan angka target §4.7) |
| Konkurensi | TC-CON-01 s/d 08 |
| Kebenaran uang | TC-FIN-10, TC-DEP-09, TC-DEP-22, TC-CON-08 — **kombinasi** saldo/refund/withdrawal |
| Gerbang | **G1 s/d G14** (§4.9) |

**6. Kriteria selesai**

- [ ] Seluruh TC-SEC lulus; seluruh TC-PRF memenuhi angka target §4.7; seluruh TC-CON lulus 20×
- [ ] **Seluruh gerbang §4.9 (G1–G14) lulus** — dicatat satu per satu dengan buktinya, bukan disimpulkan dari CI hijau
- [ ] `tsc` + lint bersih di seluruh workspace
- [ ] **Otorisasi:** inventaris route lengkap — setiap route punya guard yang **diperiksa langsung**, dan TC-SEC-14 membuktikan tidak ada route baru yang lolos tanpa dekorator
- [ ] **N+1 / indeks:** profiling query lambat dijalankan pada dataset seukuran seeder penuh; setiap query di atas anggaran punya indeks atau perbaikan, bukan catatan "akan diperbaiki nanti"
- [ ] Uji penetrasi dasar OWASP Top 10 dijalankan; temuan diperbaiki atau dicatat sebagai risiko yang diterima beserta alasannya
- [ ] Tidak ada secret di repo maupun di git history
- [ ] **Prototipe:** kontras WCAG AA **diukur alat** (Playwright) pada seluruh halaman, termasuk token permukaan gelap; `prefers-reduced-motion` diuji; `:has()` diuji di Safari & Firefox — dan bila tidak didukung, stepper tetap terbaca sebagai lima tahap netral
- [ ] Anggaran performa final ditetapkan sebagai angka di `lighthouse.yml`, bukan sebagai kesepakatan lisan
- [ ] Daftar endpoint-tanpa-UI dan layar-tanpa-endpoint selesai, dengan keputusan per baris

**7. Commit**

**Dipecah per temuan.** Sprint ini menghasilkan perbaikan yang tersebar di banyak modul; menggabungkannya menjadi satu commit "audit" membuat setiap perbaikan kehilangan konteksnya dan tidak dapat di-revert sendiri. Pola: `fix(<modul>): <temuan>` — satu commit per temuan, plus satu commit terakhir `docs: hasil audit S14 + anggaran performa final`.

**8. Model & effort**

**Opus, effort tinggi.** Tugasnya justru yang paling menuntut penalaran: menemukan celah yang **tidak ada** di daftar test mana pun, karena lahir dari kombinasi modul yang masing-masing sudah benar. Saldo + refund + withdrawal adalah contoh yang disebut eksplisit di §3.3 — dan itu tiga kategori effort tinggi yang bertemu sekaligus.

---
### S15 — Konten, Seeder, Panduan Interaktif & Rilis

**Dependensi:** S14

**1. FE — komponen, halaman, route**

| Route | Yang dibangun | Prototype rujukan |
|---|---|---|
| `/terms` | 8 bagian: Definisi Peran · Aturan Sewa & Pengembalian · Cancellation Policy · Deposit · Service Fee · Penyelesaian Sengketa · Batasan Tanggung Jawab · **Status Proyek Demo**. Lebar baca `--measure` 72ch, `.layout-aside-left` dengan TOC | `public/terms.html` |
| `/privacy` | Isi saja — **wajib ditulis dari skema §2.2** (dokumen identitas, koordinat lokasi, riwayat transaksi keuangan), bukan template | ***turunan*** `public/terms.html` (PAGE-LIST §C.1 no. 13) |
| `/cookie` | Isi saja | ***turunan*** `public/terms.html` (no. 14) |
| `/faq` | Format tanya-jawab, jawaban ringkas 2–3 kalimat di awal; JSON-LD **`FAQPage`** (inti AEO) | `public/faq.html` |
| `/blog` · `/blog/[slug]` | Daftar + artikel awal; artikel contoh "Apa itu deposit sewa dan kapan uangnya kembali?" dengan judul-pertanyaan dan jawaban di awal; JSON-LD `Article` + `BreadcrumbList` | `public/blog-index.html` · `blog-article.html` |
| `/tentang` | Pengalih bahasa ID/EN (wajib dwibahasa), kartu ringkasan teknologi, tautan repositori | ***turunan*** `public/blog-article.html` (no. 18) |
| `/panduan` | 6 bagian §7.2.2: Apa ini · **Coba sebagai siapa** (3 kartu, satu klik) · Alur sewa langkah demi langkah · **Yang membuatnya sulit** (3 demo) · Lihat sendiri · **Tabel kejujuran simulasi** (`badge-attr`: Stub · Mock tercatat · Adapter no-op · Sandbox nyata). Toast "Demo dijalankan — 1 × 201, 19 × 409". JSON-LD **`HowTo`**. Header **ramping** | `public/panduan.html` |
| Footer | 4 kolom §6.4.3 + `.footer-blurb` + `.footer-sandbox-badge` + tautan lokasi populer | `public/homepage.html` |
| **GAP-03** | Halaman 404/500/403 — **belum diputuskan**. Bila dibuat: satu berkas tiga state, turunan pola kartu terpusat `public/login.html` | — |

**2. BE — module, service, endpoint, skema**

| Lapisan | Yang dibangun | Rujukan |
|---|---|---|
| Seeder | `npm run seed` dari database kosong — cakupan §7.1.2, aturan §7.1.3, akun demo §7.1.4 | §7.1, C9 |
| Panduan | **Demo A** — endpoint yang mengirim 20 checkout paralel untuk item stok 1, **dibatasi rate-limit** | §7.2.3, §7.2.4 |
| Panduan | **Demo B** — data diagram 16 status: pemicu, guard aktor, efek samping, REQ asal per transisi (dibaca dari `OrderStateMachine`, bukan disalin) | §7.2.3 |
| Panduan | **Demo C** — satu order beserta seluruh entri ledger yang dihasilkannya, plus pemicu pembatalan yang memunculkan entri penyeimbang | §7.2.3 |
| Rilis | Deployment produksi, monitoring, header keamanan produksi, backup harian | §5.2, §5.6, §5.7 |

**3. Titik hubung FE↔BE**

| Endpoint baru | Entry point UI |
|---|---|
| Login akun demo satu klik | Tiga kartu "Coba sebagai siapa?" di `/panduan` — langsung masuk, **tanpa registrasi** |
| Demo A (20 checkout paralel) | Tombol "Kirim 20 checkout paralel" di `/panduan` → Toast "Demo dijalankan — 1 × 201, 19 × 409" |
| Demo B (data state machine) | Diagram 16 status yang dapat diklik di `/panduan` |
| Demo C (ledger satu order) | Tabel ledger + pemicu pembatalan di `/panduan` |
| Sitemap & konten | `/blog`, `/faq`, `/terms` masuk sitemap yang dibuat S4b |

**4. Keputusan bisnis yang berlaku**

**C4** (halaman legal & konten penguat) · **C9** (seeder) · **C10** (panduan interaktif) · C3 · C8 · KLR-J (pernyataan apa yang disimulasikan)

**5. Test**

| Kelompok | ID |
|---|---|
| E2E | **E2E-10** — panduan interaktif diselesaikan dari awal sampai akhir |
| SEO | TC-SRC-04, TC-SRC-05, TC-SRC-06 (dijalankan ulang mencakup halaman konten baru) |
| Performa | TC-PRF-05 diperluas ke seluruh halaman publik |
| Gerbang | **G10 · G11 · G12 · G13 · G14** |

**6. Kriteria selesai**

- [ ] Test hijau: E2E-10; TC-SRC-04, 05, 06; TC-PRF-05 pada seluruh halaman publik
- [ ] **G11:** Terms, Privacy, blog, footer terisi nyata — **bukan placeholder**; Privacy Policy mencerminkan data yang benar-benar dikumpulkan menurut §2.2
- [ ] **G12:** `npm run seed` dari database **kosong** menghasilkan sistem yang dapat dijelajahi penuh tanpa mengisi data apa pun
- [ ] **G13:** E2E-10 lulus **dan** orang asing menyelesaikan panduan tanpa bertanya, dalam < 5 menit, di perangkat mobile
- [ ] **G10:** Lighthouse SEO ≥ 95; structured data lolos validator (`FAQPage`, `Article`, `HowTo`); sitemap & robots benar
- [ ] **G14:** restore backup terbukti berhasil di lingkungan terpisah
- [ ] ⚡ Lighthouse ≥ 90 pada **seluruh** halaman publik; Core Web Vitals terpenuhi (LCP < 2,5 s · CLS < 0,1 · INP < 200 ms)
- [ ] `tsc` + lint bersih
- [ ] **Otorisasi:** akun demo satu-klik **tidak** membuka jalur istimewa — ia login sebagai user biasa dengan hak biasa; Demo A dibatasi rate-limit sehingga panduan tidak menjadi alat uji beban; header keamanan produksi diverifikasi pada respons nyata
- [ ] **N+1 / indeks:** halaman panduan dan blog diukur penghitung query; Demo C tidak memicu query per entri ledger
- [ ] **Prototipe dicocokkan:** `public/terms.html`, `faq.html`, `blog-index.html`, `blog-article.html`, `panduan.html`, footer di `homepage.html`; tiga halaman turunan mengikuti delta PAGE-LIST §C.1 no. 13, 14, 18
- [ ] Header **ramping** dipakai di 5 halaman baca dengan `SearchOverlay` yang berfungsi (P1)
- [ ] Tabel kejujuran simulasi memakai `badge-attr` sebagai **atribut**, bukan status (P4)
- [ ] **GAP-03 ditutup atau dinyatakan sadar-tidak-dibuat** dengan alasan
- [ ] Deviasi prototipe tercatat

**7. Commit**

**Dipecah empat** — konten, seeder, panduan, dan rilis punya siklus revisi yang sangat berbeda:

1. `content: terms, privacy, cookie, faq, blog, about, footer`
2. `feat(seed): seeder lengkap §7.1 + akun demo`
3. `feat(panduan): halaman panduan interaktif + 3 demo`
4. `chore(release): deployment produksi, monitoring, header keamanan`

**8. Model & effort**

**Sonnet.** Penulisan konten, seeder, dan halaman panduan yang strukturnya sudah ditetapkan §7.2.2 dan prototipenya sudah jadi. Tidak ada aturan bisnis baru — ketiga demo **membaca** mekanisme yang sudah dibangun, dan justru tidak boleh membuat versi keduanya. Satu hal yang perlu ketelitian: Demo A memanggil jalur checkout nyata, jadi rate-limit-nya wajib, bukan opsional.

---
## 9.6 Ringkasan Model & Effort

| Sprint | Model & effort | Alasan singkat |
|---|---|---|
| S0 | **Sonnet** | Scaffolding, konfigurasi, token → Tailwind. Tanpa aturan bisnis |
| S1 | **Opus, sedang** | Siklus hidup token, hashing, rate limit — salahnya berupa kebocoran, bukan error |
| S2 | **Opus, sedang** | Guard modul **default deny** + bucket privat: terlalu longgar tetap tampak berfungsi |
| S2b | **Sonnet** | Adapter di balik port yang sudah ditetapkan + satu processor antrean |
| S3 | **Opus, sedang** | `businessHoursElapsed` dan `store_users` — fondasi otorisasi vendor seluruh sprint berikutnya |
| S4 | **Sonnet** | CRUD + wizard; dua bagian non-CRUD sudah dipagari TC-PUB-04 & TC-PUB-07 |
| S4b | **Sonnet** | Presentational + SEO teknis |
| **S5** | **Opus, tinggi** | **Ketersediaan** — risiko teknis tertinggi, jaminan anti-double-booking |
| **S6** | **Opus, tinggi** | **Deposit + saldo** dalam satu transaksi terkunci; operasi paling kritis di sistem |
| **S7** | **Opus, tinggi** | Titik uang masuk; idempotensi webhook salah = pembayaran tercatat ganda |
| **S8** | **Opus, tinggi** | **`forfeited`** + mesin 16 status + kaskade penagihan + disposisi deposit per jalur |
| **S9** | **Opus, tinggi** | Refund tiga komponen; lima TC dicoret & satu REQ dicabut — mudah "dilengkapi" keliru |
| S10 | **Sonnet** | Dua transisi lurus di atas mesin yang sudah ada |
| **S11** | **Opus, tinggi** | Idempotensi berbasis state; job yang mengeksekusi jalur `forfeited` dan melepas reservasi |
| **S12** | **Opus, tinggi** | **Dispute**; `dispute_origin` sebagai guard, refund antrean lewat jalur kode terpisah |
| **S13** | **Opus, tinggi** | **Ledger + saldo + deposit** sekaligus; entri memo, saldo negatif, withdraw paralel |
| S13b | **Sonnet** | Form + agregasi; kerjakan aturan reveal double-blind lebih dulu dari TC-RVW-03/04/05/11/13 |
| **S14** | **Opus, tinggi** | Mencari celah yang tidak ada di daftar test mana pun — lahir dari kombinasi modul |
| S15 | **Sonnet** | Konten + seeder + panduan yang strukturnya sudah ditetapkan §7.2.2 |

**Aturannya, bukan daftarnya:** Opus effort tinggi untuk sprint yang menyentuh **`forfeited`, dispute, deposit, saldo, atau ketersediaan** — kelima hal yang salahnya tidak muncul sebagai error melainkan sebagai selisih angka atau stok yang terkunci diam-diam. Sonnet untuk sprint yang isinya UI, CRUD, dan presentational. Di antara keduanya — sprint yang keliru-nya berupa kebocoran otorisasi, bukan salah hitung — dipakai **Opus effort sedang**, dan alasannya ditulis di sprint itu.

---

## 9.7 Test Case yang Ditambahkan ke §04 untuk Runbook Ini

Empat kelompok berikut **belum ada** di §04 padahal baris *Verifikasi* di §3.3 menuntutnya. Sesuai aturan "edge case baru → tambah TC ke §04 dulu, baru sebut ID-nya", keempatnya sudah **ditambahkan ke `04-testing-validation.md`** dan dirujuk dari sprint yang bersangkutan.

| Kelompok | ID | Ditambahkan di | Untuk sprint |
|---|---|---|---|
| Autentikasi & siklus token | `TC-TOK-01` s/d `TC-TOK-09` | §4.3.11 (baru) | S1, S2b |
| Notifikasi & pengiriman asinkron | `TC-NTF-01` s/d `TC-NTF-04` | §4.3.12 (baru) | S2b |
| Katalog, pencarian & SEO | `TC-SRC-01` s/d `TC-SRC-06` | §4.3.13 (baru) | S4b, S13b, S15 |
| Otorisasi lintas-toko & data driver | `TC-AUT-10`, `TC-AUT-11` | §4.3.9 (perluasan) | S3, S4, S10 |

Tidak ada aturan bisnis yang berubah — yang bertambah hanya skenario uji atas aturan yang sudah final.

---

## 9.8 Kapan Sprint **Tidak** Boleh Ditutup

Ringkasan §3.6 yang diterjemahkan menjadi kondisi tolak. Bila salah satu benar, sprint belum selesai — sekalipun demonya berjalan:

| Kondisi | Kenapa fatal |
|---|---|
| Ada endpoint baru **tanpa entry point UI** dan itu tidak disengaja | Fitur backend tanpa jalur UI tidak pernah dipakai, tidak pernah diuji manusia, dan menjadi permukaan serangan yang tidak diawasi |
| Otorisasi "diasumsikan aman karena berada di balik wrapper" | Wrapper melindungi route, bukan data. Otorisasi harus diuji pada endpoint dengan aktor salah |
| Query baru tanpa pengukuran N+1 atau tanpa indeks yang terbukti dipakai | N+1 tidak terasa pada dataset seeder dan langsung terasa pada dataset nyata |
| Halaman FE dibuat tanpa dicocokkan ke prototipe, atau deviasinya tidak dicatat | Deviasi yang tidak dicatat menjadi keputusan desain yang tidak pernah diambil siapa pun |
| Aturan bisnis ditulis di controller | Aturan di controller tidak pernah punya unit test cabang ≥ 90% |
| Migrasi maju jalan tetapi mundur tidak | Gerbang §5.3.2 menolak merge; dan tanpa itu, rollback produksi menjadi mustahil |
| Seeder tidak diperbarui untuk fitur sprint ini | C9 rusak diam-diam, dan G12 baru ketahuan gagal di S15 |
| TC dalam lingkup ditulis ulang isinya di kode test, bukan dirujuk ID-nya | Muncul versi kedua skenario yang akan menyimpang dari §04 |

---

*Runbook ini turunan dari §00–§08 dan `docs/design/`. Bila terjadi pertentangan, **dokumen sumber yang menang** — dan pertentangannya dicatat di sini, bukan diselesaikan diam-diam.*

*Aturan bisnis dalam dokumen ini bersifat final. Perubahan berikutnya diarahkan pada pengembangan aplikasi, bukan pada aturan bisnis.*
