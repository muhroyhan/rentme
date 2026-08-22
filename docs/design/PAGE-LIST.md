# PAGE LIST — Prototipe HTML MVP rentme

*Turunan dari [01-planning-requirement.md](../development/01-planning-requirement.md) §1.3.2 (scope MVP) dan §1.4.2 (access matrix). Bagian dari [Software Development Plan — rentme](../development/README.md).*

**Status dokumen:** analisis cakupan. Belum ada HTML yang dibuat. Dokumen ini adalah kontrak isi sebelum prototipe ditulis.

---

## A. Aturan Baca

### A.1 Basis path

Seluruh path relatif terhadap **`docs/design/prototypes/`**. Contoh: baris `public/homepage.html` berarti berkas `docs/design/prototypes/public/homepage.html`.

Pengelompokan folder mengikuti aktor §1.4.2, **bukan** struktur route Next.js. Pemetaan ke route aplikasi dilakukan di S4b/S8 dan tidak mengikat prototipe.

### A.2 Arti Status

| Status | Arti |
|---|---|
| **prototipekan penuh** | Berkas HTML dibuat sebagai artefak tersendiri. Halaman ini memperkenalkan minimal satu keputusan tata letak, komponen, atau state yang belum ada di halaman lain |
| **skip — pola turunan dari X** | Tidak dibuat berkas HTML tersendiri. Seluruh tata letak dan komponennya sudah terwakili halaman X; yang berbeda hanya isi data atau daftar aksi, dan perbedaan itu dicatat eksplisit di kolom **Delta** |

Skip **tidak berarti fitur di luar lingkup**. Seluruh modul MVP §1.3.2 hadir di daftar ini; sebagian direalisasikan sebagai varian halaman lain. Modul yang benar-benar di luar lingkup didaftar terpisah di §F.

### A.3 Halaman transaksional & kode elemen §6.1.2

Halaman disebut **transaksional** bila menampilkan uang, tanggal sewa, atau komitmen yang sulit dibatalkan. Halaman transaksional ditandai **T** dan wajib memenuhi §6.1.2, dengan kode:

| Kode | Prinsip §6.1.2 | Wujud minimum |
|---|---|---|
| **P1** | Kejelasan mengalahkan kepintaran | Label aksi menyatakan akibatnya, bukan istilah internal. Status order memakai bahasa manusia + `Badge` berwarna §6.2.1 |
| **P2** | Kurangi friksi kognitif | `PriceBreakdown` lengkap sejak layar pertama: sewa + service fee user 5% + ongkir + deposit + total (REQ-PRC-01, REQ-FEE-01, REQ-DLV-12, REQ-FIN-15). Tidak ada komponen biaya yang baru muncul di langkah berikutnya |
| **P3** | Bukti sosial | Rating agregat + jumlah review + `cancel_rate` toko (REQ-FEE-03), sumber `AggregateRating` JSON-LD §6.3.2 |
| **P4** | Kurangi kecemasan | Deposit, cancellation policy 4 tingkat (§1.2.21 G), status verifikasi lawan transaksi, dan peringatan hari libur vendor (REQ-ORD-26) tampil lebih awal — bukan di syarat & ketentuan |

Daftar elemen per halaman transaksional ada di **§E**. Kolom **§6.1.2** pada tabel aktor hanya menandai keberlakuannya.

### A.4 Prinsip "state, bukan halaman"

Tiga permukaan MVP punya banyak varian tampilan tetapi **satu berkas prototipe**, karena yang berubah adalah blok aksi — bukan tata letak:

1. **Detail order** — 16 status §2.3.1 adalah *state* pada satu halaman, bukan 16 berkas.
2. **Wizard item** — 4 langkah REQ-ITEM-01 adalah *step* pada satu halaman lewat `StepWizard` §6.2.4.
3. **Modal pembayaran Xendit** — REQ-CART-03; komponen yang sama dipanggil dari `renter/checkout.html` dan dari `renter/order-detail.html` state `awaitingPayment` (tombol **Make Payment**, REQ-ORD-03). Tidak ada halaman pembayaran tersendiri dan **tidak ada halaman "order berhasil"** — tujuan setelah bayar adalah `renter/order-detail.html`.

---

## B. Ringkasan Jumlah

| Aktor | Entri | Prototipekan penuh | Skip (turunan) |
|---|---|---|---|
| Public / Guest | 19 | 12 | 7 |
| Renter | 15 | 13 | 2 |
| Vendor | 17 | 11 | 6 |
| Admin (CMS) | 15 | 6 | 9 |
| **Total** | **66** | **42** | **24** |

---

## C. Daftar Halaman per Aktor

### C.1 Public / Guest

Hak akses §1.4.2: Katalog/detail item **R** · Registrasi **C** · Kategori **R** · Alamat **○** (local storage) · Cart **○**. Guest **tidak** dapat membuat order (§1.4.1).

| # | Path | Modul & Requirement asal (§1.3.2) | Status | Delta / Alasan | §6.1.2 |
|---|---|---|---|---|---|
| 1 | `public/homepage.html` | Pencarian (REQ-SRC-01, 03, 04) · Halaman legal & konten SEO (C3, C4) · Item (REQ-ITEM-01 s/d 17) | **prototipekan penuh** | Menetapkan header dengan search box + **filter lokasi** (REQ-SRC-01) dan footer 4 kolom §6.4.3. JSON-LD `WebSite` + `Organization` + `SearchAction` (§6.3.2) | — |
| 2 | `public/item-list.html` | Pencarian (REQ-SRC-01, 03, 04) · Ketersediaan kalender (REQ-AVL-01, 02, 03) · Item (REQ-ITEM-01 s/d 17) | **prototipekan penuh** | Kanonik untuk seluruh daftar item. Kartu item, panel filter, paginasi, `EmptyState`. JSON-LD `ItemList` + `BreadcrumbList`. Kombinasi filter wajib `noindex` (§6.3.1) | **T** |
| 3 | `public/item-detail.html` | Item (REQ-ITEM-01 s/d 17) · Ketersediaan kalender (REQ-AVL-01, 02, 03) · Harga & service fee (REQ-FEE-01, 02, REQ-PRC-01, 02) · Deposit (REQ-FIN-11, 12, 15) · Pembatalan & policy (REQ-CNL-01 s/d 09) · Review (REQ-RVW-01, 02) · Pengiriman (REQ-ORD-08, REQ-DLV-12, 13) | **prototipekan penuh** | Halaman terpadat sisi publik. `DatePicker` berpenanda hari libur vendor (REQ-ORD-26) + `PriceBreakdown` — dua komponen yang §6.2.4 sebut penentu terwujudnya §6.1.2. Blokir "sewa barang sendiri" (REQ-ITEM-17). JSON-LD `Product` + `Offer` + `AggregateRating` | **T** |
| 4 | `public/store-detail.html` | Toko + jam buka + hari libur (REQ-ADDR-03, 04, 06, 08, 09, 10) · Review (REQ-RVW-01, 02) · Cancel counter vendor (REQ-FEE-03, 04) · SEO (C3 §6.3.2) | **prototipekan penuh** | Tata letak berbeda dari daftar item: kartu profil toko, tabel jam buka 7 hari, kalender hari libur, `cancel_rate`, grid item milik toko. JSON-LD `LocalBusiness` + `AggregateRating` | **T** |
| 5 | `public/category.html` | Item (REQ-ITEM-02) · Pencarian (REQ-SRC-01) · SEO tautan internal (C3 §6.3.1) | **skip — pola turunan dari `public/item-list.html`** | Delta: filter kategori terkunci di URL, salinan pengantar kategori, `BreadcrumbList` bertingkat. Halaman landing lokasi ("lokasi populer" pada footer §6.4.3) memakai template yang sama dengan filter kota terkunci | **T** |
| 6 | `public/login.html` | Autentikasi (REQ-AUTH-06, 08) | **prototipekan penuh** | Menetapkan pola "kartu auth terpusat" yang dipakai seluruh halaman auth lain. Menampilkan penanganan sesi berakhir (REQ-AUTH-08, HTTP 401) | — |
| 7 | `public/register.html` | Autentikasi (REQ-AUTH-01 email/password, 07) | **prototipekan penuh** | Berbeda dari login: validasi keunikan email & telepon inline (REQ-AUTH-07 → 409 §2.4.12), dan alur bertahap menuju OTP. **Tanpa** tombol social login (REQ-INT-12 ditunda ke Fase 2) dan **tanpa** verifikasi umur 18 (REQ-AUTH-10 dihapus) | — |
| 8 | `public/verify-phone-otp.html` | Verifikasi telepon (REQ-AUTH-03) | **prototipekan penuh** | Komponen input 6 digit + hitung mundur + kirim ulang tidak ada di halaman lain. Menampilkan `demo_code` mode demo (§2.4.1) dan penanda jujur "OTP disimulasikan" (§7.2.4) | — |
| 9 | `public/verify-email.html` | Autentikasi (REQ-AUTH-04, token 7 hari) | **skip — pola turunan dari `public/login.html`** | Delta: kartu auth berisi state hasil (berhasil / token kedaluwarsa / kirim ulang), tanpa form | — |
| 10 | `public/forgot-password.html` | Autentikasi (REQ-AUTH-05) | **skip — pola turunan dari `public/login.html`** | Delta: satu field email + pesan konfirmasi pengiriman | — |
| 11 | `public/reset-password.html` | Autentikasi (REQ-AUTH-05, token 2 jam) | **skip — pola turunan dari `public/login.html`** | Delta: dua field password + state token kedaluwarsa (401 §2.4.12) | — |
| 12 | `public/terms.html` | Halaman legal & konten SEO (C4 §6.4.1) | **prototipekan penuh** | Menetapkan template dokumen panjang: lebar baca 72ch (§6.2.2), daftar isi menempel, penomoran bagian. Isi wajib §6.4.1 termasuk cancellation policy 4 tingkat, service fee 5%/3%/10%, **service fee non-refundable** (REQ-CNL-09), dan pernyataan pembayaran sandbox | — |
| 13 | `public/privacy.html` | Halaman legal & konten SEO (C4 §6.4.1) | **skip — pola turunan dari `public/terms.html`** | Delta: isi saja. Wajib ditulis dari skema §2.2 — dokumen identitas, koordinat lokasi, riwayat transaksi keuangan — bukan template | — |
| 14 | `public/cookie.html` | Halaman legal & konten SEO (C4 §6.4.1) | **skip — pola turunan dari `public/terms.html`** | Delta: isi saja | — |
| 15 | `public/faq.html` | Halaman legal & konten SEO (C4 §6.4.1, AEO §6.3.3) | **prototipekan penuh** | Akordeon tanya-jawab + JSON-LD `FAQPage` — sasaran AEO utama, tidak ada padanannya di halaman lain. Setiap jawaban dibuka 2–3 kalimat ringkas (§6.3.3) | — |
| 16 | `public/blog-index.html` | Halaman legal & konten SEO (C4 §6.4.2) | **prototipekan penuh** | Daftar artikel: kartu berbeda dari kartu item (tanpa harga/rating), tanpa filter lokasi | — |
| 17 | `public/blog-article.html` | Halaman legal & konten SEO (C4 §6.4.2) | **prototipekan penuh** | Template artikel: blok jawaban-di-awal, daftar isi, tabel perbandingan, tautan internal kategori/item/toko. JSON-LD `Article` + `BreadcrumbList`. **Enam artikel awal §6.4.2 — termasuk "Glosarium istilah rental marketplace" (§6.3.3) — memakai template ini**, bukan berkas prototipe sendiri | — |
| 18 | `public/about.html` | Halaman legal & konten SEO (C4 §6.4.1 "Tentang rentme") | **skip — pola turunan dari `public/blog-article.html`** | Delta: pengalih bahasa ID/EN (wajib dwibahasa), kartu ringkasan teknologi, tautan repositori | — |
| 19 | `public/panduan.html` | Panduan interaktif (C10 §7.2) · Seeder lengkap (C9 §7.1.4 akun demo) | **prototipekan penuh** | Enam bagian §7.2.2 dan **tiga demo §7.2.3 (anti-double-booking, state machine 16 status, ledger) adalah bagian di dalam satu halaman**, bukan route terpisah. Tombol "masuk sebagai Renter/Vendor/Admin" satu klik memakai akun demo §7.1.4. JSON-LD `HowTo`. Diuji sebagai E2E-10 | — |

---

### C.2 Renter

Hak akses §1.4.2: Profil **R,U** · Alamat **CRUD** · Dokumen identitas **C,R** · Store **C** · Item **R** · Cart **CRUD** · Order (penyewa) **C,R** · Reschedule **C,○D** · Pembatalan **○C** · Persetujuan mundur 24 jam **○U** · Konfirmasi terima **C** · Return **C** · Dispute **C,R,○U** · Review **○C,R** · Saldo & ledger **R** · Bank info **CRU** · Withdrawal **C,R**.

> Renter **juga** mengakses seluruh halaman §C.1. Halaman "buka toko" (Store **C**) berada di §C.3 no. 1 karena hasilnya adalah permukaan vendor; aktornya tetap renter.

| # | Path | Modul & Requirement asal (§1.3.2) | Status | Delta / Alasan | §6.1.2 |
|---|---|---|---|---|---|
| 1 | `renter/profile.html` | Autentikasi (REQ-AUTH-11) · CMS + access control (REQ-CMS-08 otorisasi kepemilikan) | **prototipekan penuh** | Menetapkan **shell akun**: sidebar navigasi akun + kartu ringkas identitas, saldo, dan status verifikasi. Dipakai ulang oleh seluruh halaman `renter/*` dan `vendor/*`. Menampilkan peran ganda renter+vendor dalam satu akun (REQ-AUTH-11) | — |
| 2 | `renter/addresses.html` | Alamat (REQ-ADDR-01, 02, 07) | **prototipekan penuh** | Menetapkan pola "daftar + form modal" untuk seluruh CRUD milik sendiri. Penanda **Primary Address wajib** (REQ-ADDR-01) dan kaskade `city` → `district` (REQ-ADDR-07) | — |
| 3 | `renter/identification.html` | KYC (REQ-KYC-01, 02, 03, 05, 06) | **prototipekan penuh** | Pengalih tipe **individual / company** yang mengubah 3 slot unggahan (REQ-KYC-02 vs 03), field **identification number wajib** (REQ-KYC-06), dan `Badge` status verifikasi (`unverified` / `pending` / `verified` / `rejected` + alasan tolak). Tanpa OCR (REQ-KYC-04 `[DISABLED]`) | — |
| 4 | `renter/bank-info.html` | Keuangan & withdrawal (REQ-FIN-03, 09) | **skip — pola turunan dari `renter/addresses.html`** | Delta: field bank/nomor rekening/nama pemilik, dan spanduk gerbang "wajib sebelum withdraw" (REQ-FIN-09) | — |
| 5 | `renter/cart.html` | Cart & Checkout (REQ-CART-01, 02, 05) · Item (REQ-ITEM-17) · Ketersediaan (REQ-AVL-01, 02, 03) · Toko (REQ-ORD-26) | **prototipekan penuh** | Pengelompokan **per toko** (REQ-CART-02), ubah tanggal/jumlah/jenis kirim per baris (REQ-CART-01), peringatan hari libur vendor (REQ-ORD-26), penolakan barang sendiri (REQ-ITEM-17, 422), dan **varian Guest** (REQ-CART-05): alamat dari local storage + CTA login saat checkout. **Tanpa** checkbox Combine Delivery (REQ-CART-04 ditunda) | **T** |
| 6 | `renter/checkout.html` | Cart & Checkout (REQ-CART-03) · Harga & service fee (REQ-FEE-01, REQ-PRC-01) · Deposit (REQ-FIN-11, 12, 15) · Saldo sebagai alat bayar (REQ-FIN-13, 14, 17, 18) · Pembayaran Xendit (REQ-INT-13, 14, 15) · Pengiriman (REQ-DLV-12, 13) | **prototipekan penuh** | Operasi paling kritis di sistem (§2.4.4). Rincian harga per orderline + total, toggle pakai saldo sebagian/penuh (REQ-FIN-14) yang **disembunyikan saat saldo negatif** (REQ-FIN-18), pelunasan utang otomatis (REQ-FIN-17), daftar **seluruh** metode Xendit sandbox (REQ-INT-14), modal pembayaran (REQ-CART-03), dan state konflik ketersediaan 409 dengan tawaran tanggal alternatif (§2.4.12) | **T** |
| 7 | `renter/order-list.html` | Order lifecycle (REQ-ORD-01 s/d 30, khususnya REQ-ORD-03) | **prototipekan penuh** | Menetapkan pola daftar order sisi marketplace: tab/filter status, `Badge` berwarna sesuai kelompok status §6.2.1, tombol **Make Payment** untuk `awaitingPayment` (REQ-ORD-03), penghitung mundur auto-cancel (§1.2.16) | **T** |
| 8 | `renter/order-detail.html` | Order lifecycle (REQ-ORD-01 s/d 30) · Pembatalan & policy (REQ-CNL-01 s/d 09) · Reschedule (REQ-RES-01 s/d 06) · Pengiriman (REQ-ORD-08, 09, 10) · Return & dispute (REQ-ORD-15, 17, 23, 29, 30, REQ-COM-02 s/d 08) · Deposit (REQ-FIN-11, 12) · Review (REQ-RVW-01, 02) | **prototipekan penuh** | Halaman terpadat di seluruh MVP. Satu tata letak, **16 status sebagai state** (§A.4): `Timeline` riwayat status (§6.2.4), `PriceBreakdown` beku, blok aksi yang berubah per status — Make Payment · lanjutkan verifikasi identitas (`pendingVerification`) · Cancel bersyarat policy (REQ-CNL-03) · ajukan/batalkan reschedule (REQ-RES-04) · konfirmasi terima (REQ-ORD-09, 10) · **Return** yang muncul di hari akhir sewa (REQ-ORD-15) · respons negosiasi mundur 24 jam (REQ-ORD-21/32/33) · bayar denda `forfeited` jalur (b) (REQ-ORD-34b) · pilihan antre/batal renter berikutnya dengan refund 100% (REQ-ORD-29, 30) · buat dispute (REQ-COM-03) · tulis review saat `completed` (REQ-RVW-03) | **T** |
| 9 | `renter/reschedule.html` | Reschedule (REQ-RES-01 s/d 06) | **prototipekan penuh** | Permukaan transaksional tersendiri: pemilih tanggal baru (perpanjang/perpendek, REQ-RES-02), perhitungan **selisih memakai harga sewa pertama** (REQ-RES-06) — bukan harga katalog saat ini, dan alur `awaitingReschedulePayment` → `rescheduled` (REQ-RES-05). Dipanggil dari `renter/order-detail.html`; prototipe berdiri sendiri karena isi dan aturan harganya berbeda dari checkout | **T** |
| 10 | `renter/balance.html` | Keuangan & withdrawal (REQ-FIN-02, 10) · Saldo sebagai alat bayar (REQ-FIN-13, 16, 17, 18, 19) · Deposit (REQ-FIN-11, 12) | **prototipekan penuh** | Menetapkan pola **ledger**: tabel append-only dengan angka `JetBrains Mono` (§6.2.2), jenis entri (pelepasan deposit, refund ke saldo REQ-FIN-10, pemakaian saat checkout, `overdue_charge`). State **saldo negatif** (REQ-FIN-16) dengan `debt_cents` dan **set-off manual saldo toko** (REQ-FIN-19) | **T** |
| 11 | `renter/withdrawal.html` | Keuangan & withdrawal (REQ-FIN-05, 09) · Saldo (REQ-FIN-13, 18) | **prototipekan penuh** | Form permintaan + riwayat berstatus `requested` → `approved` → `paid`, dilabeli **Menunggu Persetujuan → Disetujui → Dana Dikirim** sesuai Kamus Status (AUD-23). Gerbang bank info (REQ-FIN-09) dan penolakan saat `balance_cents <= 0` (REQ-FIN-18). Pesan REQ-FIN-08 "maks. 2×24 jam" pada state `paid`. Sisi lawannya adalah `admin/withdrawal.html` | **T** |
| 12 | `renter/dispute-list.html` | Return, inspeksi, dispute (REQ-COM-02, 08) | **skip — pola turunan dari `renter/order-list.html`** | Delta: kolom nomor order + topik + status dispute, tanpa tab status order. Renter hanya melihat laporan yang menyangkut ordernya | — |
| 13 | `renter/dispute-create.html` | Return, inspeksi, dispute (REQ-COM-03, 04) | **prototipekan penuh** | Form khusus: nomor order, item bermasalah, topik, unggah gambar opsional, pesan (REQ-COM-04). **Dua mode**: dari Resolution Center (nomor order & item diinput) dan dari detail order (keduanya terisi otomatis, REQ-COM-04) | — |
| 14 | `renter/dispute-detail.html` | Return, inspeksi, dispute (REQ-COM-04, 06, 08) | **prototipekan penuh** | Menetapkan pola **utas pesan** dua pihak + lampiran gambar + riwayat status dispute. Aturan "hanya pembuat yang boleh mengedit" (REQ-COM-08) tampak sebagai kontrol yang tidak aktif pada pesan lawan | — |
| 15 | `renter/review-form.html` | Review (REQ-RVW-01, 02, 03, 04) | **prototipekan penuh** | `RatingStars` + komentar, dua subjek (**item** dan **toko**), penjelasan **double-blind reveal** dan jendela 14 hari (REQ-RVW-04). Hanya dari order `completed` (REQ-RVW-03) | — |

---

### C.3 Vendor (pemilik store)

Hak akses §1.4.2: Store **R,U** (create lewat peran renter) · Jam buka & hari libur **C,R,U,D** · Item **CRUD** · Order (penerima) **R,○U** · Reschedule **○U** · Pembatalan **○C** (Decline) · Pengiriman **C,U** · Inspect & Finish **C** · Dispute **C,R,○U** · Review **○C,R** · Saldo & ledger **R** · Bank info **CRU** · Withdrawal **C,R**.

> Vendor adalah renter yang memiliki store (REQ-AUTH-11). Profil, alamat, identifikasi, dan bank info **tidak diduplikasi** — memakai halaman §C.2 no. 1–4.

| # | Path | Modul & Requirement asal (§1.3.2) | Status | Delta / Alasan | §6.1.2 |
|---|---|---|---|---|---|
| 1 | `vendor/store-create.html` | Toko (REQ-ADDR-04, 06) · KYC (REQ-KYC-08) · Autentikasi (REQ-AUTH-11) · Alamat (REQ-ADDR-01, 07) | **prototipekan penuh** | Gerbang **wajib terverifikasi sebelum buka toko** (REQ-KYC-08 → 403 §2.4.12) sebagai state utama halaman, keunikan nama toko (REQ-ADDR-04 → 409), dan syarat primary address untuk membuka toko `closed` (REQ-ADDR-06) | — |
| 2 | `vendor/store-settings.html` | Toko (REQ-ADDR-04, 06) | **skip — pola turunan dari `vendor/store-create.html`** | Delta: state edit — nilai terisi, tombol tutup/buka toko, tanpa gerbang KYC | — |
| 3 | `vendor/store-hours.html` | Toko + jam buka (REQ-ADDR-03, 08) | **prototipekan penuh** | Kisi 7 hari dengan jam buka–tutup dan toggle **"buka 24 jam"** yang menghilangkan input jam (REQ-ADDR-08). Data ini yang dibaca `businessHoursElapsed` untuk auto-cancel Standard Booking (§1.2.16) | — |
| 4 | `vendor/store-holidays.html` | Toko + hari libur (REQ-ADDR-09, 10) | **prototipekan penuh** | Sengaja **terpisah** dari jam buka sesuai catatan desain §1.2.21 C: kalender tanggal spesifik, bukan pola mingguan. Menjelaskan akibatnya bagi renter (REQ-ORD-26 peringatan, REQ-ORD-27 kompensasi hari sewa gratis) dan menyatakan libur nasional diisi manual (REQ-ADDR-10) | — |
| 5 | `vendor/delivery-settings.html` | Pengiriman in-house (REQ-DLV-12, 13) | **prototipekan penuh** | Formula ongkir `(berat × biaya_berat) + (ukuran × biaya_ukuran) + biaya_zona` dengan **seluruh komponen ditentukan vendor** (REQ-DLV-13), plus tabel zona per range jarak. Pratinjau perhitungan agar vendor melihat akibat tarifnya. **Tanpa** pengaturan kurir online (REQ-DLV-01 s/d 11 ditunda) | — |
| 6 | `vendor/item-list.html` | Item (REQ-ITEM-13, 15, 16) · Cancel counter vendor (REQ-FEE-03) | **prototipekan penuh** | Daftar item milik toko: status publish + **alasan spesifik blokir publish** keempat kondisi REQ-ITEM-15 (a item tanpa alamat, b toko tanpa alamat, c toko `closed`, d `item_value_status = pending_admin_review`), SKU unik (REQ-ITEM-13 → 409). Menampilkan `cancel_rate` toko sebagai persentase (REQ-FEE-03; sanksi ambang REQ-FEE-05 **dicabut**) | — |
| 7 | `vendor/item-wizard.html` | Item (REQ-ITEM-01 s/d 14) · Harga & service fee (REQ-FEE-02) · Pembatalan & policy (REQ-CNL-03) | **prototipekan penuh** | `StepWizard` 4 langkah sebagai **state pada satu halaman** (§A.4): Step 1 nama/kategori/subkategori (REQ-ITEM-02) · Step 2 kuantitas, min rent, outstanding read-only, unit Days/Hours, **tarif berjenjang** yang dapat ditambah/dihapus (REQ-ITEM-03, 04) dan Earliest/Latest Time saat unit Hours (REQ-ITEM-05) · Step 3 multi-foto (REQ-ITEM-06) · Step 4 booking type (REQ-ITEM-07), cancellation policy 4 tingkat (REQ-ITEM-08), inspection (REQ-ITEM-09), other policies yang menentukan fee vendor 3%/10% (REQ-ITEM-10, REQ-FEE-02), delivery options (REQ-ITEM-11 — **hanya Store Pickup & In House**, Online Courier ditunda), location (REQ-ITEM-12), dimensi & berat (REQ-ITEM-14). Mode edit memakai berkas yang sama | — |
| 8 | `vendor/stock-management.html` | Item (REQ-ITEM-03, 16) · Order lifecycle (REQ-ORD-14, 18, 35, 39) · Ketersediaan (REQ-AVL-01, 02) | **prototipekan penuh** | Diwajibkan eksplisit terpisah dari Add Product oleh **REQ-ITEM-16**. Menampilkan `quantity`, `outstanding_quantity` (read-only), **`lost_quantity`** dengan aksi penurunan yang menurunkan `quantity` sekaligus (REQ-ORD-39), dan penolakan penurunan `quantity` di bawah pemakaian puncak reservasi mendatang (§2.5.2) | **T** |
| 9 | `vendor/item-calendar.html` | Ketersediaan kalender (REQ-AVL-01, 02, 03) · Order lifecycle (REQ-ORD-29) | **prototipekan penuh** | Kalender stok vendor (lingkup S5): unit terpakai vs kapasitas efektif **per tanggal** (REQ-AVL-01/02), semantik `[)` (REQ-AVL-03), dan antrean renter berikutnya di balik tanggal — data yang tidak ada di date picker sisi renter | — |
| 10 | `vendor/order-list.html` | Order lifecycle (REQ-ORD-06) · Pembatalan (REQ-CNL-04) · Cancel counter vendor (REQ-FEE-03, 04) | **prototipekan penuh** | Berbeda dari daftar order renter: dikelompokkan **per toko** dan diurutkan menurut aksi yang tertunggak, dengan penghitung mundur auto-cancel yang **berbeda per booking type** (§1.2.16 — Instant 1 jam, Standard 24 jam jam operasional, Delay 24 jam apa adanya) | **T** |
| 11 | `vendor/order-detail.html` | Order lifecycle (REQ-ORD-06, 07, 08, 09, 10, 17, 23, 34a) · Reschedule (REQ-RES-03) · Pembatalan (REQ-CNL-04) · Return & dispute (REQ-ORD-15, 17, 23, REQ-COM-02 s/d 07) · Review (REQ-RVW-02, 06, 07) · Harga (REQ-PRC-02) | **prototipekan penuh** | Sisi lawan `renter/order-detail.html`; **bukan turunannya** — blok aksi dan rincian harganya berbeda (harga sisi vendor REQ-PRC-02: sewa − fee vendor + ongkir in-house berbayar). Aksi per status: **Confirm** dengan panel risiko renter (`forfeit_rate`, rating, label "Renter Baru") dan tombol **"Konfirmasi dengan kesadaran risiko"** di atas ambang (REQ-RVW-06, 07) · **Decline** yang menaikkan cancel counter (REQ-CNL-04) · **Start Rental** store pickup (REQ-ORD-09) · **Out For Delivery** dengan input nama & telepon driver (REQ-ORD-10) · konfirmasi reschedule (REQ-RES-03) · **Inspect & Finish** (REQ-ORD-17) atau buat laporan kerusakan → `dispute` · tandai selesai kekeluargaan pada `forfeited` jalur (a) (REQ-ORD-34a) · tulis review renter (REQ-RVW-02) | **T** |
| 12 | `vendor/dispute-list.html` | Return, inspeksi, dispute (REQ-COM-05, 06, 07) | **prototipekan penuh** | **Dua tab wajib** (REQ-COM-05): *Raised By User* dan *Raised By Vendor*, dengan set aksi berbeda per tab — di tab vendor hanya edit laporan sendiri (REQ-COM-06); di tab user tersedia kirim pesan, tutup laporan, dan eskalasi ke Raggam (REQ-COM-07). Tombol **Create Dispute** ada di tab *Raised By Vendor* (REQ-COM-03) | — |
| 13 | `vendor/dispute-detail.html` | Return, inspeksi, dispute (REQ-COM-06, 07) | **skip — pola turunan dari `renter/dispute-detail.html`** | Delta: tiga aksi REQ-COM-07 (kirim pesan, tutup laporan, minta bantuan Raggam) dan penanda `dispute_origin` (`damage` / `forfeit`) yang menentukan sah-tidaknya `dispute → returned` (REQ-ORD-38) | — |
| 14 | `vendor/dispute-create.html` | Return, inspeksi, dispute (REQ-COM-03, 04) | **skip — pola turunan dari `renter/dispute-create.html`** | Delta: isi saja — pelapor adalah vendor | — |
| 15 | `vendor/balance.html` | Keuangan & withdrawal (REQ-FIN-01, 07, 10) · Harga (REQ-PRC-02) · Deposit (REQ-FIN-11, 12) | **skip — pola turunan dari `renter/balance.html`** | Delta: pemilih toko, jenis entri sisi vendor (dana sewa dikurangi service fee vendor, ongkir in-house berbayar, `overdue_charge` REQ-FIN-20, deposit `forfeit` penuh REQ-ORD-37), dan kolom status **rilis otomatis setelah `renting` 1×24 jam** (REQ-FIN-07) | **T** |
| 16 | `vendor/withdrawal.html` | Keuangan & withdrawal (REQ-FIN-04, 09) | **skip — pola turunan dari `renter/withdrawal.html`** | Delta: saldo sumber adalah saldo toko, disetujui lewat **tab Vendor Withdrawal** di `admin/withdrawal.html` (bukan tab User Withdrawal) | **T** |
| 17 | `vendor/review-form.html` | Review (REQ-RVW-02, 03) | **skip — pola turunan dari `renter/review-form.html`** | Delta: subjek tunggal **renter**, visibilitas terbatas (REQ-RVW-06), dan **ditolak bila order pernah `forfeited`** (REQ-RVW-03) | — |

---

### C.4 Admin (CMS)

Modul MVP §1.4.4 yang wajib punya permukaan: **Dashboard · ID Verification · Item Category · Item Management · Order Management · Resolution Center · User Withdrawal · Vendor Withdrawal · Review Moderation · Member · Admin Access Control**. Modul Fase 2–3 (Deposit History, Chat, Master Promo Code, Promo Code Usage) **tidak** didaftar — lihat §F.

Hak akses §1.4.2 yang khas Admin: mengubah status verifikasi dokumen (**satu-satunya**), override transisi status apa pun dengan alasan tercatat (§1.4.3), **persetujuan mutlak withdrawal**, CRUD kategori, hapus review.

> CMS sengaja seragam. Tiga berkas — `admin/dashboard.html` (shell), `admin/order-list.html` (tabel kanonik), `admin/order-detail.html` (detail + aksi + audit) — menetapkan seluruh pola; sembilan modul lain adalah varian isi dari ketiganya. Setiap varian tetap didaftar agar tidak ada modul MVP yang hilang.

| # | Path | Modul & Requirement asal (§1.3.2) | Status | Delta / Alasan | §6.1.2 |
|---|---|---|---|---|---|
| 1 | `admin/login.html` | CMS + access control (REQ-CMS-03, 08) | **skip — pola turunan dari `public/login.html`** | Delta: identitas visual CMS, tanpa tautan registrasi | — |
| 2 | `admin/dashboard.html` | CMS + access control (REQ-CMS-01, 10) · Cronjob inti (REQ-CRN-01, 06, 08) | **prototipekan penuh** | Menetapkan **shell CMS**: sidebar yang **menampilkan hanya modul yang diizinkan** untuk admin tersebut (REQ-CMS-10 on/off per modul) — bukan menu penuh dengan item dinonaktifkan. Ringkasan operasional + panel **retry job gagal** (`POST /admin/jobs/{jobName}/retry`, §2.4.11). Re-trigger polis Salvus (REQ-CMS-02) **tidak** ada — ditunda ke Fase 2 | — |
| 3 | `admin/order-list.html` | CMS (REQ-CMS-01, 06) · Order lifecycle (REQ-ORD-01 s/d 30) | **prototipekan penuh** | Menetapkan **tabel CMS kanonik**: filter, pencarian, paginasi, `Badge` status, aksi baris, `EmptyState`. Seluruh daftar CMS lain memakai pola ini | — |
| 4 | `admin/order-detail.html` | CMS (REQ-CMS-06, 08) · Order lifecycle (REQ-ORD-19) · Otorisasi transisi (§1.4.3 `* → *` override) | **prototipekan penuh** | Menetapkan pola **detail + aksi + audit** CMS: `Timeline` dari `order_status_histories`, rincian harga beku, dan **override status ke status mana pun dengan alasan wajib tercatat** (§1.4.3). Ini satu-satunya tempat aturan aktor state machine boleh dilanggar, sehingga jejak auditnya harus paling menonjol di halaman | **T** |
| 5 | `admin/id-verification-list.html` | CMS (REQ-CMS-01) · KYC (REQ-KYC-05, 09) | **skip — pola turunan dari `admin/order-list.html`** | Delta: kolom tipe (individual/company), tanggal ajuan, `identity_status`; filter default "menunggu tinjauan" | — |
| 6 | `admin/id-verification-detail.html` | KYC (REQ-KYC-02, 03, 05, 06, 09) | **prototipekan penuh** | Penampil 3 dokumen berdampingan (zoom/rotasi) tidak ada padanannya di halaman lain. Input **identification number wajib** sebelum verifikasi (REQ-KYC-06), aksi **Verifikasi / Tolak** dengan alasan (REQ-KYC-09), dan pernyataan akibat: `pendingVerification → awaitingConfirmation` otomatis pada order terkait (§1.4.3). Admin adalah **satu-satunya** aktor yang boleh mengubah status ini (§1.4.2) | — |
| 7 | `admin/withdrawal.html` | Keuangan & withdrawal (REQ-FIN-04, 05, 08) | **prototipekan penuh** | **Satu halaman, satu menu sidebar, dua modul CMS** — *User Withdrawal* (REQ-FIN-05) dan *Vendor Withdrawal* (REQ-FIN-04) sebagai dua **tab di dalam** halaman, karena bentuk datanya identik. Sidebar membawa **satu** item bernama *Withdrawal* (dikoreksi oleh AUD-28 opsi A: dua item yang menunjuk berkas sama membuat penanda `aria-current="page"` menyatakan hal yang tidak benar begitu tab kedua dibuka). Izin per modul (REQ-CMS-10) tetap dievaluasi terpisah dan tab yang tidak diizinkan tidak muncul; bila hanya satu modul yang diizinkan, halaman tampil tanpa tab. Aksi **Setujui** lalu **Tandai Dana Dikirim** dengan pesan REQ-FIN-08. Persetujuan bersifat mutlak (§1.4.2) sehingga konfirmasi ganda wajib | **T** |
| 8 | `admin/admin-users.html` | CMS + access control (REQ-CMS-03, 04, 05, 10) | **prototipekan penuh** | Matriks izin **on/off × 11 modul MVP** (REQ-CMS-04, 10) + flag **Blocked** + jejak Created/Updated By (REQ-CMS-03), dengan Add/Edit/Delete (REQ-CMS-05). Modul yang menggerbangi seluruh CMS, dan satu-satunya UI matriks di sistem | — |
| 9 | `admin/item-management.html` | CMS (REQ-CMS-01) · Item (REQ-ITEM-15d) | **skip — pola turunan dari `admin/order-list.html`** | Delta: kolom `item_value_status`, aksi **approve-value** (`pending_admin_review → approved`, §2.4.11) yang membuka blokir publish REQ-ITEM-15(d), serta unpublish/hapus (akses **R,U,D** §1.4.2 — Admin tidak membuat item) | — |
| 10 | `admin/item-category.html` | CMS (REQ-CMS-01, 09) · Item (REQ-ITEM-02) | **skip — pola turunan dari `admin/order-list.html` + form modal `renter/addresses.html`** | Delta: dua tingkat kategori → subkategori dan toggle **hanya dua state `active`/`inactive`** (REQ-CMS-09). Admin satu-satunya pemegang **CRUD** kategori (§1.4.2) | — |
| 11 | `admin/member.html` | CMS (REQ-CMS-01, 08) | **skip — pola turunan dari `admin/order-list.html`** | Delta: kolom `identity_status`, `cancel_rate`, `forfeit_count`/`forfeit_rate`, saldo. **Tanpa** aksi ban (REQ-AUTH-09 ditunda — dinonaktifkan manual) | — |
| 12 | `admin/resolution-center.html` | Return, inspeksi, dispute (REQ-COM-02) · CMS (REQ-CMS-01) | **skip — pola turunan dari `admin/order-list.html`** | Delta: kolom `dispute_origin` (`damage`/`forfeit`) dan `raised_by_type` termasuk **`system`**; dispute asal-`forfeit` tampil walau tertutup otomatis (REQ-ORD-37, §2.4.11) | — |
| 13 | `admin/dispute-detail.html` | Return, inspeksi, dispute (REQ-COM-02, 07) · Order lifecycle (REQ-ORD-37, 38) | **skip — pola turunan dari `renter/dispute-detail.html`** | Delta: aksi admin (balas, tutup, kembalikan ke `returned` **hanya bila `dispute_origin = 'damage'`** REQ-ORD-38), dan state baca-saja untuk dispute asal-`forfeit` yang sudah ditutup sistem. Pembagian deposit **tidak** ada di sini — Deposit History ditunda (REQ-FIN-06) | **T** |
| 14 | `admin/review-moderation.html` | Review (REQ-RVW-01, 02, 05) · CMS (REQ-CMS-01) | **skip — pola turunan dari `admin/order-list.html`** | Delta: pratinjau isi review, aksi **sembunyikan** (akses **D** §1.4.2) dengan pernyataan agregat rating dihitung ulang (REQ-RVW-05) | — |
| 15 | `admin/platform-settings.html` | Review (REQ-RVW-07 ambang `forfeit_rate_warning_threshold`) · CMS (REQ-CMS-10) | **skip — pola turunan dari `renter/profile.html` (form + simpan)** | Delta: daftar ambang kebijakan dengan jejak `updated_by_admin_id` (§2.4.11). **Catatan ambiguitas:** §1.4.4 tidak mendaftarkannya sebagai modul CMS, tetapi endpoint `GET/PATCH /admin/platform-settings` ada di §2.4.11 dan REQ-RVW-07 membaca ambangnya. Diperlakukan sebagai **sub-halaman modul Admin Access Control**, bukan modul baru — lihat §G no. 3 | — |

---

## D. Komponen Lintas-Halaman

Bukan halaman, tetapi wajib ada di prototipe dan tidak boleh digambar ulang berbeda-beda:

| Komponen | Muncul di | Requirement |
|---|---|---|
| Header + search box + **filter lokasi** | Seluruh halaman publik & renter | REQ-SRC-01, REQ-SRC-03 (tanpa red highlight, tanpa slug search) |
| Modal pemilih lokasi | Dipicu dari header | REQ-SRC-02 **sesi 1–2 saja**: pinpoint kota/provinsi dan "gunakan lokasi saat ini". Sesi 3–4 (Recent & Popular Location) ditunda |
| Footer 4 kolom + teks penguat + penanda demo | Seluruh halaman publik | §6.4.3, C3 tautan internal |
| `PriceBreakdown` | Halaman transaksional §E | REQ-PRC-01, REQ-FEE-01, REQ-DLV-12, REQ-FIN-15 |
| `DatePicker` berpenanda hari libur vendor | item-detail, cart, reschedule, item-calendar | REQ-ORD-26, REQ-AVL-01 s/d 03 |
| `Badge` status order | Seluruh daftar & detail order | §6.2.1 pemetaan warna per kelompok status |
| `Timeline` riwayat status | order-detail ketiga aktor | REQ-ORD-19 |
| Modal pembayaran Xendit | checkout, order-detail (`awaitingPayment`), reschedule | REQ-CART-03, REQ-INT-13, 14 |
| Spanduk gerbang verifikasi | identification, store-create, checkout | REQ-KYC-08, REQ-AUTH-02 |
| Penanda **"Proyek demo — pembayaran sandbox"** | Footer + panduan + checkout | §6.4.3, §7.2.4 |

Berkas non-HTML yang termasuk lingkup MVP tetapi **bukan halaman** dan karenanya tidak masuk daftar §C: `sitemap.xml` dinamis dan `robots.txt` yang memblokir `/admin` dan `/api` (§6.3.1), serta template email transaksional (REQ-NTF-01).

---

## E. Elemen §6.1.2 Wajib Tampak — per Halaman Transaksional

Daftar elemen, bukan draft konten. Kode **P1–P4** dijelaskan di §A.3.

| Halaman | Elemen yang wajib terlihat |
|---|---|
| `public/item-list.html` | **P2** harga per unit waktu + label unit (Days/Hours) + penanda "belum termasuk fee, ongkir, deposit" pada kartu · **P3** rating agregat + jumlah review pada setiap kartu · **P4** badge booking type dan tingkat cancellation policy pada kartu · **P1** hasil terfilter wilayah dinyatakan eksplisit di kepala daftar |
| `public/item-detail.html` | **P2** `PriceBreakdown` lengkap sejak layar pertama: sewa (tarif berjenjang terpilih) + service fee user 5% + ongkir + **deposit** + total · **P3** rating agregat item, jumlah review, daftar review, rating & `cancel_rate` toko · **P4** nominal deposit dan kapan kembali, cancellation policy 4 tingkat beserta persentase refund, status verifikasi vendor, peringatan hari libur vendor pada tanggal terpilih, hak tambahan hari sewa gratis (REQ-ORD-27) · **P1** ketersediaan per tanggal dinyatakan sebagai angka, bukan "tersedia/habis" |
| `public/store-detail.html` | **P3** rating agregat toko + jumlah review + `cancel_rate` sebagai persentase · **P4** jam buka 7 hari, kalender hari libur, status verifikasi vendor · **P2** rentang harga item toko · **P1** wilayah layanan dinyatakan eksplisit |
| `public/category.html` | Sama dengan `public/item-list.html` |
| `renter/cart.html` | **P2** subtotal per toko **dan** total lintas toko dengan keempat komponen sudah terurai · **P4** deposit per baris, cancellation policy per item, peringatan hari libur vendor per baris · **P1** setiap baris menyatakan tanggal sewa, jumlah, dan jenis pengiriman yang dipilih |
| `renter/checkout.html` | **P2** rincian final identik dengan cart — **tidak ada** komponen biaya baru yang muncul di sini · **P4** total deposit dinyatakan sebagai jaminan yang dikembalikan, ringkasan cancellation policy per orderline, status verifikasi identitas renter dan akibatnya pada status awal order · **P1** nominal yang benar-benar dibayar ke gateway setelah saldo dipakai, dan sisa saldo setelahnya · **P3** nama & rating toko per kelompok orderline |
| `renter/order-list.html` | **P1** status dalam bahasa manusia + tenggat aksi berikutnya · **P2** total per order · **P4** penghitung mundur auto-cancel dan akibatnya |
| `renter/order-detail.html` | **P2** `PriceBreakdown` beku apa adanya saat checkout, plus rincian refund tiga komponen saat dibatalkan (sewa ×%, deposit 100%, ongkir 100%, **service fee tidak dikembalikan**) · **P4** posisi deposit saat ini (ditahan / dilepas ke saldo), persentase refund bila membatalkan sekarang menurut policy, konsekuensi menolak negosiasi mundur 24 jam (`forfeited`), nominal `overdue_charge` sebelum renter menyetujui · **P1** satu aksi utama per status dengan akibatnya tertulis |
| `renter/reschedule.html` | **P2** harga lama, harga baru **berdasarkan harga sewa pertama** (REQ-RES-06), dan selisih yang harus dibayar · **P4** pernyataan bahwa reschedule menunggu konfirmasi vendor dan dapat dibatalkan selama belum dibayar · **P1** tanggal lama vs baru berdampingan |
| `renter/balance.html` | **P2** saldo tersedia, saldo terpakai di order berjalan, deposit yang masih ditahan · **P4** state saldo negatif: nilai utang, dari order mana, dan bahwa pelunasan otomatis penuh di order berikutnya (REQ-FIN-17) · **P1** setiap entri ledger menyebut order asalnya |
| `renter/withdrawal.html` | **P2** nominal diminta, saldo tersisa setelah penarikan · **P4** pernyataan persetujuan admin diperlukan dan tenggat "maks. 2×24 jam" · **P1** status permintaan dengan arti masing-masing |
| `vendor/stock-management.html` | **P1** `quantity`, `outstanding_quantity`, `lost_quantity`, dan kapasitas efektif ditampilkan sebagai empat angka berbeda dengan definisi masing-masing · **P4** peringatan bahwa penurunan `quantity` ditolak bila di bawah pemakaian puncak reservasi mendatang |
| `vendor/order-list.html` | **P1** aksi tertunggak per order + tenggat auto-cancel sesuai booking type · **P2** nilai bersih sisi vendor per order · **P4** akibat Decline terhadap cancel counter dan service fee |
| `vendor/order-detail.html` | **P2** harga sisi vendor: sewa − service fee vendor (3% / 10%) + ongkir in-house berbayar, dan **kapan** dana dirilis (REQ-FIN-07) · **P3** rating renter dan `forfeit_rate` sebagai **persentase** atau label "Renter Baru" (REQ-RVW-08), hanya pada saat keputusan konfirmasi (REQ-RVW-06) · **P4** peringatan risiko di atas ambang beserta pernyataan bahwa ambang **tidak memblokir** (REQ-RVW-07), posisi deposit, dan akibat setiap aksi terhadap status · **P1** satu aksi utama per status |
| `vendor/balance.html` | Sama dengan `renter/balance.html`, ditambah **P1** status rilis dana (tertahan / dirilis setelah `renting` 1×24 jam) per entri |
| `vendor/withdrawal.html` | Sama dengan `renter/withdrawal.html` |
| `admin/order-detail.html` | **P1** status kini, status tujuan, dan daftar efek samping yang akan terjadi sebelum override dijalankan · **P2** rincian harga beku + posisi deposit · **P4** alasan override wajib diisi dan tercatat atas nama admin |
| `admin/withdrawal.html` | **P2** nominal, saldo pemohon, tujuan rekening · **P1** beda tegas antara **Setujui** dan **Tandai Dana Dikirim** beserta akibat masing-masing · **P4** konfirmasi ganda karena persetujuan bersifat mutlak dan tidak dapat dibatalkan dari CMS |
| `admin/dispute-detail.html` | **P2** nilai deposit yang dipertaruhkan dan alokasinya · **P1** `dispute_origin` menentukan aksi yang tersedia; asal `forfeit` bersifat baca-saja · **P4** pernyataan bahwa pembagian deposit manual belum tersedia di MVP (REQ-FIN-06 Fase 2) |

---

## F. Halaman yang Sengaja TIDAK Dibuat

Didaftar agar cakupan dapat diperiksa: tidak ada modul MVP yang hilang, dan tidak ada halaman di luar §1.3.2 yang menyelinap masuk.

### F.1 Ditunda menurut §1.3.3

| Halaman yang tidak dibuat | Modul | Fase |
|---|---|---|
| Tombol/alur social login pada register & login | REQ-AUTH-01 (FB/Google/Apple), REQ-INT-12 | 2 |
| Layar pemilihan kurir online, Find Driver, pelacakan Go-Send/Deliveree | REQ-DLV-01 s/d 11 | 2 |
| Checkbox Combine Delivery di cart | REQ-CART-04 | 3 |
| Halaman **Reward & Promo** dan input promo code di cart/checkout | REQ-PRM-06 | 3 |
| CMS **Master Promo Code** dan **Promo Code Usage** | REQ-PRM-01, 05; §1.4.4 | 3 |
| Layar polis asuransi Salvus & re-trigger di dashboard | REQ-ORD-12, REQ-CMS-02 | 2 |
| Layar status Dukcapil di ID Verification | REQ-KYC-07 | 2 |
| Elemen hasil OCR pada form identifikasi | REQ-KYC-04 `[DISABLED]` | — |
| Pengaturan & riwayat notifikasi WhatsApp | REQ-NTF-03 | 2 |
| Halaman **Notification** in-app dan pengaturan push | REQ-NTF-04, 05, 06 | — (keluar roadmap) |
| Halaman **Wishlist** & Wishlist Group | REQ-SRC-05 | 2 |
| Sesi *Recent Search Location* & *Popular Location* pada modal lokasi | REQ-SRC-02 sesi 3, 4 | 2 |
| Halaman **Inbox** / messaging renter↔vendor dan **Chat** di CMS | REQ-COM-01, 09; §1.4.4 | 2 |
| CMS **Deposit History** (pembagian deposit) | REQ-FIN-06; §1.4.4 | 2 |
| Aksi **ban user** di CMS Member | REQ-AUTH-09 | 2 |

### F.2 Bukan halaman menurut sifatnya

Auto-cancel dan job terjadwal (REQ-CRN-01, 06, 08) hadir sebagai **penghitung mundur dan perubahan status** pada halaman order, bukan sebagai layar tersendiri; satu-satunya permukaan admin untuk job adalah panel retry di `admin/dashboard.html`. Webhook Xendit (§2.4.10) tidak punya UI. Seeder (C9) tidak punya UI kecuali akun demo yang muncul di `public/panduan.html`. Notifikasi email (REQ-NTF-01) adalah template email, bukan halaman.

### F.3 Di luar lingkup §1.6

Program loyalitas · langganan otomatis · negosiasi harga · multi-currency · referral · refund langsung ke rekening · aplikasi mobile. Tidak ada halaman untuk semuanya.

### F.4 Tidak ditemukan di dokumen sumber — perlu keputusan

Halaman **404 / 500 / 403** tidak disebut di dokumen mana pun. Tidak dimasukkan agar daftar ini tetap murni turunan §1.3.2. Ini titik yang perlu dikonfirmasi sebelum prototipe dimulai — lihat §G no. 1.

---

## G. Titik yang Perlu Ditegaskan Pemilik Proyek

Tiga hal berikut adalah asumsi yang saya ambil agar daftar ini tidak menggantung. Semuanya berdampak kecil dan dapat dikoreksi tanpa mengubah struktur daftar.

1. **Halaman error publik (404/500/403).** Tidak ada requirement-nya, tetapi §6.3.1 mewajibkan seluruh halaman publik punya metadata dan §2.4.12 sudah menormalkan kode HTTP. Asumsi saya: **tidak dibuat** di MVP. Bila diinginkan, cukup satu berkas `public/error.html` sebagai template tiga state — turunan dari pola kartu terpusat `public/login.html`.

2. **Cakupan REQ-FIN-15 s/d 20 dan REQ-ORD-31 s/d 39.** Baris §1.3.2 menulis "Deposit — REQ-FIN-11, 12 **+**" dan "Order lifecycle — REQ-ORD-01 s/d 30" dengan tanda sambung yang terpotong. Karena §1.2.21 dinyatakan **menggantikan atau melengkapi** dokumen legacy dan §2.4 sudah memuat endpoint-nya (`/me/balance/offset`, `/pay-forfeit-fine`, `/mark-forfeit-resolved`), seluruh requirement tersebut saya perlakukan **masuk MVP**. Konsekuensinya nyata: state `forfeited` dan saldo negatif harus tergambar di `renter/order-detail.html`, `renter/balance.html`, dan `vendor/order-detail.html`.

3. **`admin/platform-settings.html`.** Ada endpoint-nya di §2.4.11 dan dibutuhkan REQ-RVW-07, tetapi §1.4.4 tidak mendaftarkannya sebagai modul CMS. Saya perlakukan sebagai sub-halaman **Admin Access Control**, bukan modul ke-12 — sehingga tidak menambah baris pada matriks izin REQ-CMS-04.

**Catatan konsistensi dokumen** (tidak berdampak pada daftar halaman, dicatat agar tidak terulang saat implementasi): baris §1.3.2 "Cancel counter vendor — REQ-FEE-03, 04, **05**" dan "Cronjob inti — REQ-CRN-01, **04**, 06, 08" masih menyebut dua ID yang di §1.2.8 dan §1.2.15 berstatus **dicabut** (REQ-FEE-05 sanksi ambang 3×, REQ-CRN-04 reset counter tahunan). Prototipe mengikuti versi yang dicabut: `cancel_rate` hanya **ditampilkan sebagai persentase** di `vendor/item-list.html` dan `public/store-detail.html`, tanpa sanksi otomatis, tanpa reset.
