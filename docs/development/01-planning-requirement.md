# 1. PLANNING & REQUIREMENT ANALYSIS

*Bagian dari [Software Development Plan — rentme](README.md).*

## 1.1 Ringkasan Produk

**rentme** adalah rental marketplace yang mempertemukan penyedia barang (vendor) dan penyewa (renter), dengan admin sebagai mediator. Model ini direplikasi dari desain fungsional Raggam [Dokumen: hal. 6].

**Kanal yang dikerjakan:**

| Kanal | Status | Keterangan |
|---|---|---|
| **Web marketplace** (Next.js) | ✅ Dikerjakan | Publik, renter, vendor |
| **Web CMS / back-office** (Next.js) | ✅ Dikerjakan | Admin |
| **API server** (NestJS + Fastify) | ✅ Dikerjakan | Melayani kedua web di atas; dirancang siap dipakai klien lain |
| Aplikasi mobile | ❌ **Tidak dikerjakan** | — fokus mematangkan web + API dulu |

> **Meski mobile tidak dikerjakan, API tetap dirancang sebagai kontrak publik yang berdiri sendiri.** Alasannya bukan spekulasi fitur, melainkan konsekuensi langsung dari C5: backend NestJS terpisah dari frontend Next.js. Begitu dua proses terpisah, kontraknya harus eksplisit dan terdokumentasi. Bahwa kontrak itu kelak juga bisa dipakai mobile adalah efek samping, bukan tujuan yang menambah pekerjaan sekarang.

**Empat karakteristik yang membedakan dari e-commerce biasa** — dan menjadi sumber seluruh kompleksitas teknis:

1. Barang **disewa dalam rentang waktu**, bukan dijual — ketersediaan bersifat *time-bound* dan berbasis kalender.
2. Satu order berisi **beberapa orderline lintas toko**, masing-masing dengan siklus hidup, pengiriman, dan pembatalan sendiri.
3. Barang harus **kembali** — ada fase `returned`, inspeksi, dispute, dan deposit. Inilah yang membuat kepercayaan bersifat dua arah dan melahirkan kebutuhan review.
4. **Tiga pihak memegang uang**: renter, vendor, dan platform (service fee + deposit + saldo).

## 1.2 Inventarisasi Requirement (Traceability Matrix)

Setiap requirement diberi ID agar dapat ditelusuri ke sprint (§3) dan test case (§4). Requirement yang **menggantikan atau melengkapi** aturan legacy dirinci di §1.2.21.

### 1.2.1 Akun & Verifikasi

| ID | Requirement | Sumber |
|---|---|---|
| REQ-AUTH-01 | Registrasi user via email/password **atau** social login (Facebook, Google). Dari Appendix 5 juga terindikasi Apple Sign-In (`appleUnverified_notification`) | hal. 7, 60 |
| REQ-AUTH-02 | Wajib melewati **3 jenis verifikasi**: nomor telepon, email, dan ID Verification | hal. 7 |
| REQ-AUTH-03 | Verifikasi nomor telepon memakai **2FA / OTP** (legacy memakai Twilio). Provider menunggu; MVP memakai stub | hal. 7, 62 |
| REQ-AUTH-04 | Verifikasi email lewat tautan; token berlaku **7 hari** | hal. 8, 58 |
| REQ-AUTH-05 | Reset password lewat tautan email; token berlaku **2 jam** | hal. 10, 58 |
| REQ-AUTH-06 | Login | hal. 9 |
| REQ-AUTH-07 | Nomor telepon unik antar akun (`phonenumbav_notification`); email unik (`emailav_notification`) | hal. 61, 62 |
| REQ-AUTH-08 | Sesi dapat berakhir dan memaksa login ulang (`endSession_notification`, HTTP 401) | hal. 62 |
| REQ-AUTH-09 | Fitur **banned user** (dari daftar perubahan internal Raggam) | hal. 64 |
| REQ-AUTH-10 | Verifikasi umur 18 tahun saat signup **dihapus** | hal. 64 |

### 1.2.2 Identifikasi (KYC)

| ID | Requirement | Sumber |
|---|---|---|
| REQ-KYC-01 | Dua tipe identifikasi: **individual** dan **company** | hal. 10 |
| REQ-KYC-02 | Individual mengunggah 3 dokumen: KTP, *Selfie dengan KTP*, dan salah satu dari SIM / NPWP / Kartu Keluarga / Paspor | hal. 10 |
| REQ-KYC-03 | Company mengunggah 3 dokumen: KTP pengurus, NPWP, dan SIUP/NIB | hal. 10 |
| REQ-KYC-04 | Kapabilitas **OCR** untuk membaca dokumen — berstatus **[DISABLED]** di dokumen | hal. 10 |
| REQ-KYC-05 | Validasi final dilakukan manual oleh Admin Raggam via CMS | hal. 11 |
| REQ-KYC-06 | **Identification number wajib** diisi untuk memverifikasi user | hal. 11 |
| REQ-KYC-07 | Terdapat integrasi **Dukcapil** untuk request verifikasi (tabel `dukcapil_request`; error code `Error Dukcapil Create After Identification / After Cancel / After Decline`) | hal. 59, Appendix 6 |
| REQ-KYC-08 | Vendor wajib verifikasi diri sebelum membuka toko (`storeNotVerified_notification`) | hal. 62 |
| REQ-KYC-09 | Admin dapat **menerima** atau **menolak** ID Verification; masing-masing memicu email + push notification | hal. 53, 55 |

### 1.2.3 Alamat & Toko

| ID | Requirement | Sumber |
|---|---|---|
| REQ-ADDR-01 | **Primary Address wajib** ada agar user bisa menyewa | hal. 12 |
| REQ-ADDR-02 | CRUD alamat (create/update/delete) dengan error code masing-masing | hal. 59 |
| REQ-ADDR-03 | Toko punya **storehour** (jam operasional) — dipakai pada perhitungan auto-cancel Standard Booking | hal. 48, Appendix 6 |
| REQ-ADDR-04 | Nama toko harus unik (`storenameav_notification`) | hal. 62 |
| REQ-ADDR-05 | Toko tidak dapat ditutup bila sedang dipilih tampil di halaman depan (`cannotCloseStore_notif`) | hal. 62 |
| REQ-ADDR-06 | Toko berstatus `closed` hanya bisa dibuka bila punya primary address | hal. 15 |
| REQ-ADDR-07 | Hierarki wilayah: `city` dan `district` | Appendix 6 |

### 1.2.4 Item / Produk

| ID | Requirement | Sumber |
|---|---|---|
| REQ-ITEM-01 | Wizard 4 langkah: **Step 1 Fill Your Product**, **Step 2 Rates**, **Step 3 Add Photo**, **Step 4 Rental Policy** | hal. 13–15 |
| REQ-ITEM-02 | Step 1: Product Name, Category, Sub Category | hal. 13 |
| REQ-ITEM-03 | Step 2: Quantity, Min Rent Quantity, **Outstanding Quantity** (read-only), Rental Unit (**Days** / **Hours**), Min Rent Duration | hal. 14 |
| REQ-ITEM-04 | Step 2: **rental price berjenjang** — beberapa baris `(harga, durasi awal–akhir, unit)` yang dapat ditambah/dihapus | hal. 14 |
| REQ-ITEM-05 | Bila Rental Unit = Hours: wajib mengisi **Earliest Time To Rent** dan **Latest Time To Rent** | hal. 14 |
| REQ-ITEM-06 | Step 3: multi-foto, dapat dihapus | hal. 14 |
| REQ-ITEM-07 | Step 4 **Booking Type**: `24 Hours After Booking`, `Instant Booking`, `Standard Booking` | hal. 14 |
| REQ-ITEM-08 | Step 4 **Cancellation Policy**: `No Cancellation`, `Immediate 14 Days`, `Immediate 7 Days`, `Last Minute` | hal. 14 |
| REQ-ITEM-09 | Step 4 **Inspection**: `In-house Inspection` / `Third Party Inspection` | hal. 14 |
| REQ-ITEM-10 | Step 4 **Other Policies**: `Operator Included`, `Others` — menentukan tarif service fee vendor (3% vs 10%) dan pembuatan polis asuransi | hal. 14, 12 |
| REQ-ITEM-11 | Step 4 **Delivery Options** (multi-pilih): `Store Pickup`, `In House Courier Type`, `Online Courier` | hal. 14 |
| REQ-ITEM-12 | Step 4 **Location**: `Same As Store` (Yes/No) atau alamat tersendiri | hal. 14 |
| REQ-ITEM-13 | Item punya **SKU unik** (`sameSku_notificaton`) | hal. 61 |
| REQ-ITEM-14 | Item punya dimensi & berat (dipakai memilih armada Deliveree) — tabel `unit` dengan `dimension_unit` & `weight_unit` | hal. 36, Appendix 6 |
| REQ-ITEM-15 | **Item tidak dapat dipublish** bila: (a) item tanpa alamat, (b) toko tanpa alamat, (c) toko berstatus `closed`, **(d)** `item_value_status = pending_admin_review` | hal. 15 |
| REQ-ITEM-16 | Vendor punya halaman **Stock Management** terpisah dari Add Product | hal. 13 |
| REQ-ITEM-17 | User tidak dapat menyewa barang miliknya sendiri (`ownrent_notification`) | hal. 60 |

### 1.2.5 Cart & Checkout

| ID | Requirement | Sumber |
|---|---|---|
| REQ-CART-01 | Add to Cart membawa: tanggal sewa, jumlah barang, alamat penyewa, dan jenis pengiriman | hal. 17 |
| REQ-CART-02 | Cart menampung barang dari **banyak toko**; isi cart dapat diubah di halaman Cart | hal. 17 |
| REQ-CART-03 | Checkout memilih **jenis pembayaran** lalu memunculkan modal pembayaran (Xendit) | hal. 17, 52 |
| REQ-CART-04 | **Combine Delivery** (Gabung Pengiriman) — checkbox penggabungan ongkir. Syarat: (1) toko sama, (2) tujuan pengiriman sama, (3) kurir sama, (4) waktu rental sama, (5) total berat masih di bawah batas maksimal kurir | hal. 37 |
| REQ-CART-05 | Guest (belum login) menyimpan alamat di local storage (`addressnotfound_notification`) | hal. 60 |
| REQ-CART-06 | Cart yang ditinggalkan memicu push notification mingguan | hal. 51 |

### 1.2.6 Order & Status

| ID | Requirement | Sumber |
|---|---|---|
| REQ-ORD-01 | Order hanya dapat dibuat oleh user yang punya akun Raggam | hal. 16 |
| REQ-ORD-02 | Setelah pembayaran, status awal salah satu dari: `awaitingPayment`, `pendingVerification`, `awaitingConfirmation` | hal. 21 |
| REQ-ORD-03 | Order yang belum dibayar dapat dilanjutkan lewat tombol **Make Payment** di Order History | hal. 21 |
| REQ-ORD-04 | `awaitingPayment` > **2 jam** tanpa perubahan → dibatalkan sistem | hal. 21, 48 |
| REQ-ORD-05 | `pendingVerification` → user menyelesaikan verifikasi identitas; setelah admin memverifikasi, status otomatis menjadi `awaitingConfirmation`. Lewat **24 jam** → dibatalkan sistem | hal. 21, 50 |
| REQ-ORD-06 | `awaitingConfirmation` → vendor **Confirm** atau **Decline Order** (→ `declined`) | hal. 22 |
| REQ-ORD-07 | Vendor konfirmasi → status `waitingForDelivery` / `waitingForPickup` | hal. 19–20 |
| REQ-ORD-08 | Tiga jalur pengiriman: **store pickup**, **free / paid in-house delivery**, **third party (Go-Send / Deliveree)** | hal. 23 |
| REQ-ORD-09 | Store pickup: vendor menekan **Start Rental**, user konfirmasi saat mengambil barang → `renting` | hal. 23 |
| REQ-ORD-10 | In-house delivery: vendor input **nama driver + nomor telepon driver**, tekan **Out For Delivery**; user konfirmasi saat barang tiba → `renting` | hal. 24 |
| REQ-ORD-11 | Third party: vendor menekan **Find Driver**, sisanya diproses sistem via webhook | hal. 25 |
| REQ-ORD-12 | Bila barang **tanpa operator**, sistem membuat transaksi **asuransi di Salvus** | hal. 24, 25 |
| REQ-ORD-13 | `outForDelivery` > **24 jam** tanpa update user → otomatis `renting` | hal. 24, 50 |
| REQ-ORD-14 | Saat masuk kondisi sewa, **jumlah barang tersedia dikurangi** | hal. 26 |
| REQ-ORD-15 | Tombol **Return** muncul pada hari berakhirnya masa sewa | hal. 26 |
| REQ-ORD-16 | ~~`renting` > **48 jam** dari tanggal akhir sewa → otomatis `completed`~~ — **DIPINDAHKAN** ke `returned` > 48 jam tanpa Inspect & Finish. Ambang ini menjaga **kelalaian vendor menginspeksi**, bukan kelalaian renter mengembalikan; `renting` yang lewat tanggal kini selalu ke `overdueNegotiation` | hal. 26, 50 |
| REQ-ORD-17 | Vendor memeriksa barang: bila rusak → buat laporan, status `dispute`; setelah selesai → `returned`; bila tidak ada masalah → tombol **Inspect & Finish** → order selesai | hal. 26 |
| REQ-ORD-18 | Saat order selesai, **total item yang bisa disewa bertambah** sesuai jumlah barang order tersebut | hal. 26 |
| REQ-ORD-19 | Semua transisi status tercatat (`orderstatus_history`) dan setiap perubahan periode tercatat (`orderperiod_history`) | Appendix 6 |

### 1.2.7 Reschedule

| ID | Requirement | Sumber |
|---|---|---|
| REQ-RES-01 | Reschedule dapat dilakukan saat status `awaitingConfirmation` | hal. 22 |
| REQ-RES-02 | Reschedule saat `renting` untuk **memperpanjang** atau **memperpendek** masa sewa | hal. 26 |
| REQ-RES-03 | Reschedule wajib dikonfirmasi vendor sebelum order dilanjutkan | hal. 22, 26 |
| REQ-RES-04 | User dapat **membatalkan** proses reschedule selama pembayaran belum diselesaikan | hal. 22, 26 |
| REQ-RES-05 | Status antara: `awaitingReschedulePayment` → `rescheduled` → kembali ke `awaitingConfirmation` | hal. 19–20, 55 |
| REQ-RES-06 | **Harga reschedule mengikuti harga sewa pertama**, bukan harga range produk saat reschedule diajukan (berlaku per 06 Juli 2022) | hal. 22 |

### 1.2.8 Pembatalan, Service Fee & Kalkulasi Harga

| ID | Requirement | Sumber |
|---|---|---|
| REQ-FEE-01 | Service fee **user = 5%** dari rental amount | hal. 12 |
| REQ-FEE-02 | Service fee **vendor = 3%** bila *with operator*, **10%** bila *without operator*; pilihan operator diambil dari Item Management | hal. 12 |
| REQ-FEE-03 | Service fee vendor **0** untuk pembatalan ke-1 s/d ke-3 dalam **jendela bergulir 12 bulan**, dihitung dari `order_status_histories` (`to_status = 'declined'`, `actor_type = 'vendor'`) — **tanpa kolom counter**. `vendor_cancel_count` yang permanen tetap terpisah, hanya untuk `cancel_rate` | hal. 12 |
| REQ-FEE-04 | Pembatalan dihitung baik yang dilakukan vendor maupun auto-cancel oleh sistem | hal. 12 |
| ~~REQ-FEE-05~~ | ~~Counter pembatalan > 3 memicu verifikasi identitas ulang, toko auto-closed, dan Dukcapil request~~ — **DICABUT **: seluruh sanksi otomatis berbasis ambang dihapus; akun dan toko **tetap aktif selamanya**. Penilaian diserahkan kepada manusia lewat `cancel_rate` yang ditampilkan | hal. 12 |
| REQ-CNL-01 | Auto-cancel `awaitingPayment` bila > 2 jam sejak order dibuat | hal. 27, 48 |
| REQ-CNL-02 | Auto-cancel `pendingVerification` bila > 24 jam sejak perubahan status terakhir | hal. 27, 50 |
| REQ-CNL-03 | Saat `awaitingConfirmation`, tombol **Cancel** di sisi user muncul **berdasarkan cancellation policy item yang diorder** | hal. 27 |
| REQ-CNL-04 | Vendor **Decline Order** saat `awaitingConfirmation` — inilah yang menaikkan cancel counter untuk perhitungan service fee | hal. 28 |
| REQ-CNL-05 | Auto-cancel juga berlaku pada status `waitingForDelivery` | hal. 28, 48 |
| REQ-PRC-01 | **Harga sisi User** = rent price + service fee user + delivery price + deposit | hal. 28 |
| REQ-PRC-02 | **Harga sisi Vendor** = rent price − service fee vendor + paid in-house delivery price | hal. 28 |

### 1.2.9 Promo Code

| ID | Requirement | Sumber |
|---|---|---|
| REQ-PRM-01 | Master Promo Code (CMS) berisi: Promo Code, Transaction Type, Min Transaction (Rp), Discount (tipe % atau Rp + nilai), Max Usage (per Account, per Days), Promo Date Range, Selected Categories, Selected Stores | hal. 46 |
| REQ-PRM-02 | **Transaction Type** ada 3: (1) total transaksi, (2) diskon ongkir saja, (3) diskon dari item | hal. 46 |
| REQ-PRM-03 | Bila **tidak ada** kategori dipilih → promo berlaku untuk semua kategori; bila dipilih → hanya kategori tersebut. Aturan yang sama berlaku untuk store | hal. 46 |
| REQ-PRM-04 | Status promo: `scheduled`, `aktif`, `expired`; berubah menjadi `expired` otomatis lewat cronjob saat `endDate` terlewat | hal. 46, 51 |
| REQ-PRM-05 | Halaman **Promo Code Usage** di CMS untuk memantau pemakaian | hal. 47 |
| REQ-PRM-06 | Halaman **Reward & Promo** dan input promo code di sisi user | hal. 33, 35 |
| REQ-PRM-07 | **Logika refund promo saat cancel** — bila promo **tidak spesifik** kategori/store: `cancellation_counter < 1` → refund = total order − seluruh promo; `cancellation_counter > 1` → refund = total order. Bila promo **spesifik** kategori/store: refund = total orderline − promo orderline | hal. 36 |
| ~~REQ-PRM-08~~ | ~~Refund diizinkan walau menghasilkan saldo minus; user dipaksa melunasi di order berikutnya~~ — **DIHAPUS **: alokasi pro-rata membuat refund negatif mustahil secara struktural | hal. 36 |
| ~~REQ-PRM-09~~ | ~~User tidak boleh menarik saldo bila saldo minus~~ — **DIHAPUS **: alokasi pro-rata membuat saldo tidak pernah negatif lewat jalur promo. Non-negatif ditegakkan di level aplikasi secara umum, bukan `CHECK` database — satu-satunya pengecualian adalah denda `forfeited` | hal. 36 |
| REQ-PRM-10 | Error code validasi promo: `noPromoCode_notif`, `lowTotalCart_notif`, `minTransCoupon_notif`, `beforeDatePromo_notif`, `afterDatePromo_notif`, `notForSelected_notification`, `dailyLimitUsage_notif` | hal. 61–62 |

> **DIGANTIKAN.** Brief hal. 36 mencatat arah "chargekan promonya ke first orderline yang dicancel" sebagai jalan tengah yang belum tuntas — dokumen sendiri menulis `????` dan `solution: ???`. ** menetapkan pendekatan berbeda: alokasi pro-rata tanpa evaluasi ulang.** Alasannya bukan sekadar lebih adil, melainkan membuat refund negatif **mustahil secara struktural**, sehingga saldo minus dan penagihan tertunda ikut lenyap.

### 1.2.10 Pengiriman

| ID | Requirement | Sumber |
|---|---|---|
| REQ-DLV-01 | **Go-Send Instant** — berat maksimum **20 kg** | hal. 34 |
| REQ-DLV-02 | **Go-Send Same Day** — berat maksimum **5 kg** | hal. 36 |
| REQ-DLV-03 | Pemetaan status Go-Send Instant → status order: `Finding Driver` / `Out For Pickup` → `Waiting For Delivery`; `Out For Delivery` → `Out For Delivery`; `Completed` → `Renting` | hal. 34 |
| REQ-DLV-04 | Pemetaan status Go-Send Same Day: `Finding Driver` / `Enroute Pickup` / `Item Pickup` → `Waiting For Delivery`; `Enroute Drop` → `Out For Delivery`; `Completed` → `Renting`; status `Hold Dropoff` / `Rejected` ditangani khusus | hal. 36 |
| REQ-DLV-05 | Pada **setiap** status cancel / rejected / No Driver Found, tombol **FIND DRIVER wajib diaktifkan kembali** agar vendor dapat mengalokasikan driver baru | hal. 36 |
| REQ-DLV-06 | **Deliveree** — pemilihan armada berdasarkan Volume & Weight; **Raggam memakai Weight sebagai indikator utama** untuk standardisasi | hal. 36 |
| REQ-DLV-07 | Pemetaan status Deliveree: `Locating_driver` / `Driver_accept_booking` → `Waiting For Delivery`; `Delivery_in_progress` → `Out For Delivery`; `Delivery_completed` → `Renting`; `cancelled` ditangani khusus | hal. 36 |
| REQ-DLV-08 | Pada `location_driver_timeout`, CS Deliveree menangani manual (`cs_finding_driver`) — tombol FIND DRIVER **tidak perlu** diaktifkan | hal. 36 |
| REQ-DLV-09 | Daftar armada Deliveree beserta dimensi L/W/H, berat maks, dan volume disimpan di tabel `deliveree_fleet` dan di-refresh harian. Appendix 1 memuat 15 tipe armada, dari Tronton Wing Box (18.000 kg / 55 m³) sampai Ekonomi (150 kg / 0,7 m³) | hal. 48, 57 |
| REQ-DLV-10 | Go-Send API: `/calculate/price`, `/booking`, `/orderno`, `/cancel` — dengan base URL staging dan production terpisah | hal. 58 |
| REQ-DLV-11 | Pembatalan pengiriman dapat gagal (`canceldeliveree_notification`, `cancelgosend_notification`) | hal. 63 |

### 1.2.11 Keuangan (Saldo, Withdrawal, Deposit)

| ID | Requirement | Sumber |
|---|---|---|
| REQ-FIN-01 | **Vendor Transaction Status** — tabel untuk melacak revenue dan status penarikan dompet | hal. 32 |
| REQ-FIN-02 | **User "My Balance"** — tabel serupa untuk sisi user | hal. 33 |
| REQ-FIN-03 | **Bank Information** disimpan per user/vendor sebagai tujuan pencairan | hal. 32, 33 |
| REQ-FIN-04 | CMS **Vendor Withdrawal** — Admin menyetujui permintaan withdraw vendor atas hasil penyewaan barangnya | hal. 44 |
| REQ-FIN-05 | CMS **User Withdrawal** — Admin menyetujui withdraw user atas order yang dibatalkan atau deposit dari order yang selesai | hal. 45 |
| REQ-FIN-06 | CMS **Deposit History** — Admin membagi deposit antara renter dan vendor bila terdapat komplain dalam order | hal. 45 |
| REQ-FIN-07 | Dana vendor dirilis otomatis bila status `Renting` sudah **1×24 jam** | hal. 51 |
| REQ-FIN-08 | Saat Admin mengubah status withdrawal menjadi `paid`, dikirim notifikasi "Dana akan segera masuk ke rekeningmu, maks. 2×24 jam (jam operasional bank)" | hal. 56 |
| REQ-FIN-09 | Bank info wajib terdaftar sebelum withdraw (`bankinfo_notification`) | hal. 62 |
| REQ-FIN-10 | Dana order yang ditolak vendor **dikembalikan ke Saldo Raggam** (bukan ke rekening) dan dapat dipakai memesan barang lain | hal. 54, 55 |

### 1.2.12 Komunikasi & Dukungan

| ID | Requirement | Sumber |
|---|---|---|
| REQ-COM-01 | **Inbox** — messaging antara vendor dan user, dengan indikator pesan baru | hal. 31 |
| REQ-COM-02 | **Resolution Center** — fitur penyelesaian masalah/perselisihan antara User dan Vendor | hal. 29 |
| REQ-COM-03 | Dispute dapat dibuat dari **halaman detail order** (User & Vendor) atau dari halaman Resolution Center Vendor tab **Raised By Vendor** lewat tombol **Create Dispute** | hal. 29 |
| REQ-COM-04 | Input dispute: nomor order, item bermasalah, topik, gambar (opsional), pesan/komentar. Bila dibuat dari detail order, nomor order & item **tidak perlu** diinput | hal. 29 |
| REQ-COM-05 | Resolution Center Vendor punya 2 tab: **Raised By User** dan **Raised By Vendor** | hal. 29 |
| REQ-COM-06 | Di tab **Raised By Vendor**, vendor hanya bisa **mengedit** laporan yang ada | hal. 30 |
| REQ-COM-07 | Di tab **Raised By User**, vendor bisa melakukan 3 hal: **kirim pesan ke user**, **tutup laporan**, atau **minta bantuan pihak Raggam** | hal. 30 |
| REQ-COM-08 | User hanya bisa **mengedit** laporan yang pernah ia buat | hal. 30 |
| REQ-COM-09 | Chat juga tersedia di CMS untuk Admin | hal. 44 |
| REQ-COM-10 | Zendesk Chat **diganti** dengan redirect ke WhatsApp Web / WhatsApp Mobile untuk menghubungi CS Raggam | hal. 39 |

### 1.2.13 Pencarian & Discovery

| ID | Requirement | Sumber |
|---|---|---|
| REQ-SRC-01 | Search box header memiliki **filter lokasi**; toko/produk di luar wilayah terpilih tidak muncul | hal. 38 |
| REQ-SRC-02 | Opsi lokasi punya 4 sesi: (1) tentukan **pinpoint** kota/provinsi, (2) **Gunakan Lokasi saat ini**, (3) **Recent Search Location**, (4) **Popular Location** yang ditentukan Raggam | hal. 38 |
| REQ-SRC-03 | Perubahan perilaku search box: **tidak lagi ada red highlight** pada setiap keyword yang diketik, dan **slug search dihapus** | hal. 64 |
| REQ-SRC-04 | Tanggal/waktu booking awal diubah dari *min rental date/time berbasis item* menjadi *min rental date/time dari harga sewa terendah* | hal. 39 |
| REQ-SRC-05 | **Wishlist** dan **Wishlist Group** | hal. 34 |
| REQ-SRC-06 | Sitemap digenerate harian dan disimpan ke S3 | hal. 51 |

### 1.2.14 CMS / Admin

| ID | Requirement | Sumber |
|---|---|---|
| REQ-CMS-01 | Modul CMS: Dashboard, Item (Item Category, Item Management), Raggam Member (ID Verification), Order (Order Management), Chat, Resolution Center, Vendor Withdrawal, User Withdrawal, Deposit History, User Access (Admin Access Control), Promo Code (Master Promo Code, Promo Code Usage) | hal. 40–47 |
| REQ-CMS-02 | Dashboard punya aksi **re-trigger Auto Extend Salvus Policy** bila gagal | hal. 40 |
| REQ-CMS-03 | Admin User memiliki atribut: Email, Name, **Access Control** (daftar modul), **Blocked?**, Created By, Created Date, Updated By, Updated Date | hal. 45 |
| REQ-CMS-04 | Access Control bersifat **granular per modul** — contoh nyata di dokumen: `Admin Access Control, ID Verification, Item Management, Item Category, Order Management, Chat, Resolution Center` | hal. 45 |
| REQ-CMS-05 | Admin dapat **Add / Edit / Delete** admin user | hal. 45 |
| REQ-CMS-06 | Admin dapat mengubah status order secara manual | hal. 53 |
| REQ-CMS-07 | Admin dapat memulai chat baru (**Start Chat**) ke user/vendor | hal. 53 |
| REQ-CMS-08 | Otorisasi berbasis kepemilikan data — `wrongToken_message` (403) dan `You do not have permission to modify` (403) muncul saat `user_id` tidak cocok | hal. 63 |

### 1.2.15 Cron Jobs (Scheduled Jobs)

Seluruh cronjob berjalan sebagai AWS Lambda yang dipicu CloudWatch Event [Dokumen: hal. 48–51].

| ID | Nama Lambda | Frekuensi | Kriteria |
|---|---|---|---|
| REQ-CRN-01 | `autoCancelOrders` | tiap 1 jam | Lihat matriks §1.2.16 |
| REQ-CRN-02 | `retrieveDelivereeFleet` | harian 08:00 WIB | Ambil daftar armada + batas dimensi & berat, simpan ke `deliveree_fleet` |
| REQ-CRN-03 | `autoExtendSalvusPolicy` | harian GMT+9 00:00 | Barang lewat due date belum kembali → buat polis Salvus 1 hari, **diulang harian sampai barang returns**. Juga kirim WA ke renter & vendor |
| ~~REQ-CRN-04~~ | ~~`resetVendorAndSystemCancelCounter` — reset counter tahunan 1 Jan~~ — **DICABUT **: counter menjadi permanen seumur akun | tahunan | — |
| REQ-CRN-05 | `reminderDueDate` | harian 08:00 GMT+7 | Kirim WA ke renter & vendor sebagai pengingat pengembalian barang hari itu |
| REQ-CRN-06 | `autoUpdateOrderStatus` | tiap 1 jam | `outForDelivery` ≥ 24 jam sejak masuk status → `renting`; `returned` ≥ 48 jam sejak masuk status tanpa Inspect & Finish → `completed`; `renting` lewat `rental_end_at` tanpa Return → `overdueNegotiation` |
| REQ-CRN-07 | `waitingForDeliveryNotification` | harian 06:00 GMT+7 | WA ke vendor yang punya order `waitingForDelivery` dan jatuh tempo hari itu |
| REQ-CRN-08 | `autoCancelOrderInvalidIdentification` | harian 09:00 GMT+7 | `pendingVerification` ≥ 24 jam sejak masuk status → `cancelled` |
| REQ-CRN-09 | `autoUpdatePromoStatus` | harian 01:00 GMT+7 | `endDate` promo terlewat → status `expired` |
| REQ-CRN-10 | `autoReleaseVendorWithdrawal` | harian 08:15 GMT+7 | Bila `Renting` sudah 1×24 jam → rilis dana ke vendor |
| REQ-CRN-11 | `autoRemindOrderInvalidIdentification` | harian 19:00 GMT+7 | User belum verifikasi setelah 12 jam status `pendingVerification` dan **masih dalam rentang 24 jam** → kirim WA + email pengingat |
| REQ-CRN-12 | `generateSitemap` | harian 15:00 GMT+7 | Generate sitemap, simpan ke S3 |
| REQ-CRN-13 | `sendCartNotifs` | mingguan, Minggu 20:00 GMT+7 | Push notif ke user yang masih punya item di cart |
| REQ-CRN-14 | `reminderSendProduct` | harian 00:00 GMT+7 | Kirim pengingat ke semua vendor yang punya order untuk dikirim |
| **REQ-CRN-15** | **`autoResolveForfeited`** | tiap 1 jam | Order `forfeited` ≥ **2 hari** tanpa penyelesaian (a)/(b) → **`dispute`** dengan `dispute_origin = 'forfeit'`, denda = tertunggak + tarif 2 hari ke `balance_cents`; lalu **otomatis** → `completed` dengan deposit penuh ke vendor. **Tidak** mengirim notifikasi antrean |

### 1.2.16 Matriks Auto-Cancel per Booking Type

Ini adalah aturan **paling detail sekaligus paling kritikal** di dokumen [hal. 48]. Ketiga booking type memakai ambang batas berbeda:

| Booking Type | Vendor belum kirim (`waitingForDelivery`) | Vendor belum konfirmasi (`awaitingConfirmation`) | Renter belum bayar (`awaitingPayment`) |
|---|---|---|---|
| **Instant Booking** | > **1 jam** dari *booking start date* | > **1 jam** dari *order date* | > **2 jam** dari *order date* |
| **Standard Booking** | > **24 jam** dari *booking start date* — **dihitung hanya pada jam operasional toko** | > **24 jam** dari *order date* — **dihitung hanya pada jam operasional toko** | > **2 jam** dari *order date* |
| **Delay Booking (24 Hours After Booking)** | > **24 jam** dari *booking start date* — **tanpa memandang jam operasional toko** | > **24 jam** dari *order date* — **tanpa memandang jam operasional toko** | > **2 jam** dari *order date* |

> **Catatan arsitektur:** perbedaan "dihitung hanya pada jam operasional toko" vs "tanpa memandang jam operasional" berarti sistem membutuhkan fungsi *business-hours elapsed time* yang membaca `store_hours`. Ini bukan pengurangan timestamp biasa, dan wajib menjadi unit terpisah yang ditest sendiri (lihat TC-CRN-02).

### 1.2.17 Integrasi Pihak Ketiga

| ID | Pihak ketiga | Fungsi | Sumber |
|---|---|---|---|
| REQ-INT-01 | **Xendit** (sandbox) | Payment gateway; webhook status transaksi. Legacy memakai Midtrans; diganti per | hal. 52 |
| REQ-INT-02 | **Go-Send (Gojek)** | Kurir instant & same day; webhook `receiveGosendDeliveryStatus` | hal. 52, 58 |
| REQ-INT-03 | **Deliveree** | Kurir armada besar; webhook `receiveDelivereeDeliveryStatus` | hal. 52 |
| REQ-INT-04 | **Salvus** | Asuransi barang tanpa operator | hal. 24, 58 |
| REQ-INT-05 | ~~Twilio~~ → **stub** | OTP verifikasi telepon. Tidak free-tier | hal. 62 |
| REQ-INT-06 | ~~SendGrid~~ → **Resend** | Email transaksional. Template ID milik Raggam **tidak dipakai** (§0.1); template dibuat sendiri | hal. 52–53 |
| REQ-INT-07 | **WhatsApp Business API** | Notifikasi berbasis template (`#template_25` s/d `#template_33`) | hal. 54 |
| REQ-INT-08 | **Dukcapil** | Verifikasi identitas kependudukan | hal. 59 |
| REQ-INT-09 | **Push provider** (implisit dari tabel `devicetoken`) | Mobile push notification | Appendix 6 |
| REQ-INT-10 | **Google Tag Manager** `GTM-5772H7D` + **Google Analytics** `UA-173651875-1` (prod), `UA-173651875-2` (staging) | Analytics | hal. 47–48 |
| REQ-INT-11 | **AWS S3** | Penyimpanan gambar & sitemap | hal. 51 |
| REQ-INT-12 | Social login: **Facebook**, **Google**, **Apple** | Autentikasi | hal. 7, 60 |

### 1.2.18 Notifikasi

Dokumen memuat matriks notifikasi lengkap di hal. 52–56.

| ID | Requirement | Sumber |
|---|---|---|
| REQ-NTF-01 | **Email (SendGrid)** dengan Template ID eksplisit: verifikasi email pendaftaran (`d-c7805fa292f2…`), lupa password (`d-86d5b164425b…`), create/cancel/update order (`d-be36204507cf…`), pesan baru (`d-291909c7f792…`), ID Verification diterima (`d-e1a4931f576f…`), ID Verification ditolak (`d-8b7cc74e57e7…`) | hal. 52–53 |
| REQ-NTF-02 | Email "Create Order" dan "Update Status Order" berstatus **Disabled on 17 Sep 2020** | hal. 52–53 |

> Template ID SendGrid yang tercantum di atas adalah milik Raggam dan **direkam hanya sebagai catatan sumber** — tidak dipakai di rentme (§0.1). Yang diwarisi adalah **daftar kondisi yang memicu notifikasi**, yang justru bagian paling berharga dari matriks ini.
| REQ-NTF-03 | **WhatsApp** — 9 template bernomor, dengan isi berbeda untuk user dan vendor. Kondisi: Confirmed Order, Declined Order, Order on Delivery, Today's Due Date, Overdue Rental Period, Create Dispute by User, Create Dispute by Vendor, Paid Order, New Inbox, Pending Verification Order | hal. 54–55 |
| REQ-NTF-04 | **Push notification ke Renter** — 15 kondisi, masing-masing dengan judul & pesan baku; nama item dipotong **maksimal 20 karakter** | hal. 55–56 |
| REQ-NTF-05 | **Push notification ke Vendor** — 10 kondisi dengan pola `{Judul} - {Order ID}` | hal. 56 |
| REQ-NTF-06 | Sebagian notifikasi juga membuat **entry di halaman Notification** (kolom *Create Notif Page Entry* pada matriks) | hal. 55–56 |

### 1.2.19 Non-Functional: Service Level Agreement

| Kelas | Resolution Period | Cakupan | Sumber |
|---|---|---|---|
| **Production Down** | 1–3 jam | — | hal. 6 |
| **Urgent** | 1 hari kerja | Bug fixing | hal. 6 |
| **Major** | 2–5 hari kerja | Bug fixing | hal. 6 |
| **Minor** | 7–10 hari kerja | Bug fixing, Additional Minor Feature | hal. 6 |

SLA ini melekat pada **kontrak maintenance bulanan** dan menjadi acuan §5.7.

### 1.2.20 Error Code Contract

Appendix 5 [hal. 58–63] mendefinisikan **43 kode error** dengan struktur `{code, key, message, detail}`. Ini adalah **kontrak API yang harus dipertahankan**, terutama bila aplikasi mobile legacy masih beredar. Rekap per HTTP code:

| HTTP | Jumlah | Contoh key |
|---|---|---|
| 400 | 37 | `uploadFailed_notification`, `ownrent_notification`, `sameSku_notificaton`, `dailyLimitUsage_notif` |
| 401 | 1 | `endSession_notification` |
| 403 | 2 | `wrongToken_message`, `No Data Found` |
| 404 | 3 | `Verification Not Found`, `emailav_notification`, `twilioError_notif` |
| tanpa code | 2 | `canceldeliveree_notification`, `cancelgosend_notification` |

> **Catatan:** dokumen memuat inkonsistensi penempatan HTTP code — `emailav_notification` ("Email sudah terdaftar") diletakkan di bawah 404 padahal semantiknya adalah konflik/validasi. Lihat.

---

### 1.2.21 Aturan yang Menggantikan atau Melengkapi Dokumen Legacy

Bagian ini memuat aturan yang **menggantikan atau melengkapi** dokumen legacy. Bila terjadi pertentangan, yang berlaku adalah bagian ini.

#### A. Ketersediaan berbasis kalender

| ID | Requirement |
|---|---|
| **REQ-AVL-01** | Ketersediaan dihitung **per tanggal**, bukan per counter global. Jika pada suatu tanggal masih ada unit tersisa dari total stok, renter lain **tetap boleh** menyewa pada tanggal itu |
| **REQ-AVL-02** | Unit terpakai pada suatu rentang = jumlah kuantitas seluruh reservasi berstatus `held` atau `active` yang rentangnya bersinggungan. Tersedia = `items.quantity` − unit terpakai puncak |
| **REQ-AVL-03** | Batas rentang memakai semantik `[)` — sewa yang berakhir pukul X dan sewa yang dimulai pukul X **tidak** dianggap bentrok, karena tidak ada buffer |

> Rancangan `item_reservations` **terkonfirmasi tepat** dan diteruskan tanpa perubahan struktur.

#### B. Booking type hanya mengatur tenggat

| ID | Requirement |
|---|---|
| **REQ-ORD-24** | `booking_type` **tidak** mengubah jalur status. **Seluruh** order — Instant, Standard, maupun Delay 24h — tetap melewati `awaitingConfirmation` dan tetap menunggu konfirmasi vendor |
| **REQ-ORD-25** | Satu-satunya efek `booking_type` adalah **ambang waktu auto-cancel**, persis sesuai matriks §1.2.16 |

> Ini menghapus percabangan state machine yang sempat diduga perlu. Konsekuensinya positif: state machine menjadi **satu jalur untuk semua booking type**, sehingga jumlah kombinasi yang harus ditest turun drastis.

#### C. Jam buka & hari libur vendor

| ID | Requirement |
|---|---|
| **REQ-ADDR-08** | Vendor mengatur **hari & jam buka** per hari dalam seminggu. Tersedia **toggle "buka 24 jam"** yang menghilangkan input jam |
| **REQ-ADDR-09** | Vendor mengatur **hari libur** lewat kalender, **terpisah** dari pengaturan jam buka. Hari libur bersifat tanggal spesifik (mis. 17 Agustus), bukan pola mingguan |
| **REQ-ADDR-10** | Libur nasional **belum dipertimbangkan** — vendor mengisinya manual bila perlu |
| **REQ-ORD-26** | Bila tanggal pengiriman awal **atau** tanggal pengembalian jatuh pada hari libur vendor, sistem **memberi peringatan** kepada renter saat memilih tanggal. Peringatan **tidak memblokir** — renter tetap boleh melanjutkan |
| **REQ-ORD-27** | Renter berhak atas **penambahan hari sewa tanpa biaya**, sebanyak jumlah hari libur vendor yang tercakup dalam periode sewanya. Kompensasi ini bersifat hak, bukan otomatis mengubah tanggal |
| **REQ-ORD-28** | Bila vendor bersedia melayani di hari liburnya (hasil komunikasi manual di luar sistem), order berjalan normal tanpa penyesuaian |

> **Catatan desain:** REQ-ADDR-09 sengaja memisahkan hari libur dari jam buka karena keduanya menjawab pertanyaan berbeda. Jam buka adalah **pola berulang** yang dipakai menghitung `businessHoursElapsed` untuk auto-cancel Standard Booking. Hari libur adalah **pengecualian bertanggal** yang memengaruhi pengiriman dan hak kompensasi renter. Menggabungkannya ke satu tabel akan memaksa perhitungan auto-cancel ikut memindai kalender libur — pekerjaan yang tidak diminta dan memperlambat cronjob yang berjalan tiap jam.
>

#### D. Keterlambatan pengembalian & negosiasi

| ID | Requirement |
|---|---|
| **REQ-ORD-20** | Barang yang melewati tanggal pengembalian memicu notifikasi **email + WhatsApp** kepada renter |
| **REQ-ORD-21** | Notifikasi menawarkan **penjadwalan mundur 24 jam**. Renter **setuju** → tanggal order diubah otomatis. Renter **tidak setuju** → order dibatalkan |
| **REQ-ORD-22** | Perubahan tanggal hasil persetujuan ini tercatat di `order_period_histories` dengan tipe `overdue_negotiation`, agar terbedakan dari reschedule sukarela |
| **REQ-ORD-31** | Renter yang menolak, melebihi 2× negosiasi (REQ-ORD-33), atau tidak mampu membayar `overdue_charge` (deposit + saldo tidak cukup) → status **`forfeited`**. Biaya sewa tidak dikembalikan; dispute **otomatis** dibuat (`raised_by_type = system`, langsung `escalated_to_raggam`); `users.forfeit_count` bertambah |
| **REQ-ORD-32** | Tambahan 24 jam **berbayar** dengan tarif harian normal, dicatat sebagai `overdue_charge` di ledger. Penagihan mengikuti kaskade: **deposit ditahan → saldo (sampai lantai Rp 0)**; bila keduanya tidak cukup → REQ-ORD-31. Dibedakan dari reschedule sukarela |
| **REQ-ORD-33** | Negosiasi mundur maksimum **2 kali**; percobaan ke-3 langsung `forfeited` |
| **REQ-ORD-34** | Jalur keluar `forfeited` **bercabang menurut pemicu**: **(a)** vendor menandai selesai → **`completed` langsung**, tanpa denda; **(b)** renter membayar denda tertunggak → **`completed` langsung**; **(c)** cron 2 hari tanpa penyelesaian → **`dispute`** dengan `dispute_origin = 'forfeit'`, denda = tertunggak + tarif 2 hari ke `balance_cents`|
| **REQ-ORD-37** | `dispute` berasal-`forfeit` ditutup **otomatis** ke `completed` dengan deposit dialokasikan **penuh ke vendor** (`deposit_forfeit_to_vendor`, tanpa potongan service fee), tanpa menunggu Admin. Rekaman tetap ada untuk audit & koreksi Fase 2 |
| **REQ-ORD-38** | `order_lines.dispute_origin` (`damage` \| `forfeit`) diisi saat masuk `dispute`. Transisi `dispute → returned` **hanya sah** bila `origin = 'damage'` |
| **REQ-ORD-35** | Saat `forfeited` tercapai → **`outstanding_quantity -= quantity`**. Ini **satu-satunya** efek samping stok otomatis untuk `forfeited`, dan menggantikan aturan sebelumnya yang "tanpa logika stok". `items.quantity` master **tidak** berubah otomatis. Saat order akhirnya `completed`, **tidak ada pemulihan otomatis** — efek samping baku `* → completed` **tidak berlaku** pada jalur ini (mencegah pengurangan ganda) |
| **REQ-ORD-36** | Kapasitas efektif = `quantity − lost_quantity − (unit keluar melewati jadwal)`. Unit "keluar melewati jadwal" = reservasi `active` yang periodenya sudah lewat pada orderline berstatus `overdueNegotiation`, `forfeited`, **atau** `dispute` dengan `dispute_origin = 'forfeit'` (§2.5.1)|
| **REQ-ORD-39** | `items.lost_quantity` naik otomatis saat order masuk `forfeited`; **hanya vendor** yang dapat menurunkannya, dan penurunan itu sekaligus menurunkan `items.quantity` |

#### E. Fase `returned` dan dampak dispute pada antrean

| ID | Requirement |
|---|---|
| **REQ-ORD-23** | Alur menyertakan `returned` → `completed`. Fase `returned` adalah **waktu vendor menginspeksi barang**, **tanpa buffer** waktu tambahan pada perhitungan ketersediaan |
| **REQ-ORD-29** | Renter berikutnya yang mengantre diberi notifikasi **tepat dua kali**: **PERINGATAN** saat `renting → overdueNegotiation`, dan **FINAL** saat `→ forfeited`. Transisi `forfeited → dispute` **tidak** memicu notifikasi tambahan. Ditegakkan `idempotency_key` berpola `queue_notice:{tingkat}:{orderline_antrean}:{orderline_bermasalah}` |
| **REQ-ORD-30** | Renter berikutnya yang membatalkan karena barang bermasalah berhak **refund 100%**, terlepas dari cancellation policy item tersebut |

> **Catatan desain — ini konsekuensi yang perlu disadari sejak awal.** REQ-ORD-29 berarti sistem harus mampu menjawab pertanyaan "siapa saja yang mengantre untuk item ini setelah tanggal sekarang". Dengan `item_reservations` yang sudah berbasis rentang waktu, pertanyaan itu murah dijawab. Tanpanya, pertanyaan ini mustahil. Ini memperkuat keputusan.
>
> REQ-ORD-30 juga berarti **refund 100% dapat terjadi pada item ber-policy `no_cancellation`**. Jalur refund karena "barang bermasalah" harus dibedakan dari jalur refund biasa di level kode, bukan sekadar mengoper persentase berbeda — jika tidak, aturan policy akan menimpanya.

#### F. Deposit & saldo platform

| ID | Requirement |
|---|---|
| **REQ-FIN-11** | Deposit masuk ke **saldo platform milik user** saat order `completed` **tanpa riwayat status dispute** |
| **REQ-FIN-12** | Order yang **pernah** berstatus dispute tidak melepas deposit otomatis; penyelesaiannya lewat pembagian deposit oleh Admin (REQ-FIN-06) |
| **REQ-FIN-13** | Saldo platform milik user dapat **ditarik (withdraw)** atau **dipakai membayar penyewaan berikutnya**, baik **penuh maupun sebagian** |
| **REQ-FIN-14** | Saat checkout, user dapat memilih memakai sebagian saldo; sisa tagihan dibayar lewat payment gateway |
| **REQ-FIN-15** | Deposit per unit `clamp(item_value × deposit_rate, min_deposit, max_deposit)`; untuk kuantitas > 1: `total = min(deposit_per_unit × quantity, max_deposit)`. Parameter dari `deposit_policies`, dipilih berdasarkan kategori **dan** `operator_included`; hasil **dibekukan** ke `order_lines.deposit_cents` |
| **REQ-FIN-16** | Saldo renter **boleh negatif hanya** pada denda `forfeited` jalur cron (REQ-ORD-34c); di seluruh jalur lain ditegakkan non-negatif di level aplikasi, **bukan** `CHECK` database |
| **REQ-FIN-17** | Saldo negatif **wajib dilunasi penuh** pada order berikutnya: `amount_payable = grand_total − balance_used + debt_settled`. Pelunasan bersifat otomatis dan menyeluruh, bukan sebagian |
| **REQ-FIN-18** | Withdraw **ditolak** bila `balance_cents <= 0`. Membuat order baru **tetap diizinkan**; toggle pakai-saldo **tidak ditampilkan** saat saldo negatif; peran vendor **tidak dibatasi** |
| **REQ-FIN-19** | Saldo toko **tidak pernah** otomatis melunasi utang renter. User dapat memilih **set-off manual** lewat `POST /me/balance/offset`, dibatasi toko miliknya dan tidak melebihi saldo toko maupun nilai utang |
| **REQ-FIN-20** | `overdue_charge` (rutin maupun denda `forfeited`) masuk ke `vendor_balance` **dikurangi service fee vendor** sesuai `service_fee_vendor_rate` yang dibekukan; potongannya ke `platform_revenue` |

> **Kenapa "tanpa riwayat status dispute" dan bukan "tanpa dispute aktif"?** Karena keduanya berbeda dan konsekuensinya nyata. Order yang sempat dispute lalu ditutup tetap perlu keputusan Admin soal deposit — mungkin ada kerusakan yang sudah disepakati ganti ruginya. Memeriksa hanya "dispute aktif" akan melepas deposit penuh ke user pada order yang kerusakannya baru saja disepakati. Karena itu pemeriksaannya menyentuh **riwayat**, dan `order_status_histories` adalah tabel yang menjawabnya.

#### G. Cancellation policy ( sebagian terjawab)

| Policy | Cutoff | Refund sewa **sebelum** cutoff | Refund sewa **setelah** cutoff |
|---|---|---|---|
| `no_cancellation` | **0 jam** | — | **0%** |
| `immediate_14_days` | H-14 (336 jam) | **100%** | **0%** |
| `immediate_7_days` | H-7 (168 jam) | **50%** | **0%** |
| `last_minute` | H-24 jam | **25%** | **0%** |

**Tombol Cancel selalu tersedia**, termasuk setelah cutoff dan untuk `no_cancellation` — perbedaannya hanya pada persentase refund, bukan pada ketersediaan tombol.

| ID | Requirement |
|---|---|
| **REQ-CNL-06** | Persentase refund di atas berlaku **hanya atas biaya sewa** (`rent_amount`), dan **hanya sebelum cutoff**; setelah cutoff selalu 0% |
| **REQ-CNL-07** | **Deposit dikembalikan 100%** pada setiap pembatalan sebelum barang diserahkan — deposit adalah jaminan, bukan pembayaran, dan barang belum pernah berpindah tangan |
| **REQ-CNL-08** | **Ongkir dikembalikan 100%** bila pengiriman belum berjalan |
| **REQ-CNL-09** | Service fee **non-refundable** — tidak pernah dikembalikan pada pembatalan apa pun, dinyatakan eksplisit di Terms of Use |
| **REQ-CNL-10** | Pembatalan setelah cutoff (termasuk `no_cancellation`) selalu `cancelled_by = user` dan **tidak** membebani cancel counter vendor/sistem |

> REQ-CNL-07 dan REQ-CNL-08 **tidak tertulis di dokumen sumber**; keduanya adalah konsekuensi logis yang saya nyatakan eksplisit agar tidak diputuskan diam-diam saat implementasi. Bila pemilik proyek menghendaki perlakuan lain, ini titik yang perlu dikoreksi.

#### H. Ongkir in-house

| ID | Requirement |
|---|---|
| **REQ-DLV-12** | Ongkir in-house dihitung dengan formula: `(berat_kg × biaya_berat) + (ukuran_cm × biaya_ukuran) + biaya_zona(range_jarak)` |
| **REQ-DLV-13** | **Seluruh komponen** (`biaya_berat`, `biaya_ukuran`, dan tabel `biaya_zona` per range jarak) ditentukan **oleh vendor**, bukan platform |

>
>

#### I. Pembayaran

| ID | Requirement |
|---|---|
| **REQ-INT-13** | Payment gateway: **Xendit sandbox** |
| **REQ-INT-14** | **Seluruh metode pembayaran** yang tersedia di sandbox ditampilkan kepada user |
| **REQ-INT-15** | Integrasi memakai anti-corruption layer sehingga penggantian gateway tidak menyentuh domain |

#### J. Integrasi pihak ketiga

| ID | Requirement |
|---|---|
| **REQ-INT-16** | Seluruh pihak ketiga (kurir dan lainnya) memakai **sandbox** |
| **REQ-INT-17** | **Alur bisnis identik dengan produksi**; hanya response status yang dipetakan ulang ke status internal marketplace |

#### K. Peran & status entitas

| ID | Requirement |
|---|---|
| **REQ-AUTH-11** | Renter **dapat memiliki toko** dan menjadi vendor, sebagaimana marketplace pada umumnya. Peran melekat pada **kepemilikan store**, bukan pada tipe akun |
| **REQ-CMS-09** | Status kategori dan entitas master serupa hanya punya **dua state: `active` / `inactive`** |
| **REQ-CMS-10** | Hak akses admin per modul bersifat **on/off** (turunan dari + REQ-CMS-09) |

#### L. Review

| ID | Requirement |
|---|---|
| **REQ-RVW-01** | Fitur review **aktif** dan masuk lingkup |
| **REQ-RVW-02** | Review **dua arah**: renter → item & toko (**publik**), vendor → renter (**visibilitas terbatas**, lihat REQ-RVW-06) |
| **REQ-RVW-03** | Review hanya dari order berstatus **`completed`**. Pada order yang pernah `forfeited`, **hanya `subject_type = user` yang ditolak** — renter tetap boleh menilai `item` dan `store`. Wanprestasi tercatat lewat `users.forfeit_count`, bukan lewat review |
| **REQ-RVW-04** | **Double-blind reveal** — tampil setelah kedua pihak menulis, atau setelah jendela **14 hari** berakhir |
| **REQ-RVW-05** | Admin dapat menyembunyikan review yang melanggar; agregat dihitung ulang |
| **REQ-RVW-06** | Rating renter **dan** `forfeit_rate` hanya terlihat oleh **vendor dengan order aktif/tertunda** dari renter tersebut, pada saat keputusan konfirmasi order — bukan basis data reputasi terbuka |
| **REQ-RVW-07** | Saat `awaitingConfirmation`, vendor melihat **`forfeit_rate`** renter. Di **atas ambang** `platform_settings.forfeit_rate_warning_threshold` → tombol **"Konfirmasi dengan kesadaran risiko"** + peringatan; di bawah ambang atau 0 → tombol biasa; **0 order `renting`** → tombol biasa + label **"Renter Baru"**. **Ambang hanya peringatan UX — tidak pernah memblokir** renter memesan maupun vendor mengonfirmasi |
| **REQ-RVW-08** | Rekam jejak ditampilkan sebagai **persentase**, bukan angka mentah. **Penyebut `forfeit_rate` = jumlah orderline yang pernah berstatus `renting`** — hanya transaksi yang benar-benar menyerahkan barang. Renter tanpa order `renting` berlabel **"Renter Baru"**, bukan 0%. Counter mentah permanen |

#### M. Kontrak error

| ID | Requirement |
|---|---|
| **REQ-ERR-01** | Kode error **boleh disesuaikan** mengikuti standar HTTP sesuai konteks; tidak terikat penempatan di Appendix 5 |
| **REQ-ERR-02** | Daftar 43 error di Appendix 5 tetap dipakai sebagai **katalog kasus kegagalan yang harus tertangani**, meski kode HTTP-nya dinormalisasi |

> Ini menghilangkan beban kompatibilitas mundur yang sempat mengikat, karena tidak ada klien mobile legacy yang perlu dijaga. Nilai Appendix 5 tetap tinggi: ia adalah **daftar periksa kasus kegagalan** yang lengkap dan lahir dari sistem produksi nyata — sesuatu yang mahal untuk disusun dari nol.

---

## 1.3 Pemetaan MVP

### 1.3.1 Kriteria

Masuk MVP bila memenuhi salah satu: **K1** tanpa ini transaksi tidak terjadi · **K2** tanpa ini uang salah hitung · **K3** tanpa ini data rusak permanen · **K4** kewajiban kepercayaan/legal · **K5** dituntut constraint lintas-fase §0.4.

Ditunda bila bersifat *growth*, *convenience*, optimasi operasional, atau punya jalan manual yang layak.

### 1.3.2 MVP — Rilis 1

| Modul | Requirement | Kriteria | Alasan |
|---|---|---|---|
| Autentikasi | REQ-AUTH-01 (email/password), 04–08, 11 | K1 | Pintu masuk semua aktor |
| Verifikasi telepon | REQ-AUTH-03 | K4 | Dokumen menegaskan 3 verifikasi wajib. **Provider → ** |
| KYC | REQ-KYC-01, 02, 03, 05, 06, 08, 09 | K4 | Gerbang `pendingVerification` |
| Alamat | REQ-ADDR-01, 02, 07 | K1 | Primary address wajib untuk menyewa |
| Toko + jam buka + hari libur | REQ-ADDR-03, 04, 06, 08, 09, 10 | K1 | `store_hours` dibutuhkan auto-cancel sejak hari pertama |
| Item | REQ-ITEM-01 s/d 17 | K1 | Inti katalog |
| Pencarian | REQ-SRC-01, 03, 04 | K1, K5 | Tanpa filter lokasi hasil tidak dapat ditransaksikan; juga fondasi SEO (C3) |
| Ketersediaan kalender | REQ-AVL-01, 02, 03 | K3 | **Risiko teknis tertinggi** |
| Cart & Checkout | REQ-CART-01, 02, 03, 05 | K1 | — |
| Saldo sebagai alat bayar | REQ-FIN-13, 14 | K2 | Bagian dari checkout, bukan tambahan |
| Order lifecycle | REQ-ORD-01 s/d 30 | K1, K3 | Jantung sistem |
| Reschedule | REQ-RES-01 s/d 06 | K1 | Terjalin erat dengan state machine |
| Pembatalan & policy | REQ-CNL-01 s/d 09 | K2 | — |
| Cancel counter vendor | REQ-FEE-03, 04, 05 | K2 | Memengaruhi fee |
| Harga & service fee | REQ-FEE-01, 02, REQ-PRC-01, 02 | K2 | — |
| Deposit | REQ-FIN-11, 12 + | K2 | Muncul di formula harga |
| Pembayaran Xendit | REQ-INT-13, 14, 15 | K1, K3 | — |
| Pengiriman pickup + in-house | REQ-ORD-08, 09, 10, REQ-DLV-12, 13 | K1 | Tidak butuh integrasi eksternal |
| Keuangan & withdrawal | REQ-FIN-01 s/d 05, 07, 09, 10 | K2 | — |
| Cronjob inti | REQ-CRN-01, 04, 06, 08 | K3 | Tanpa ini stok terkunci selamanya |
| Return, inspeksi, dispute | REQ-ORD-15, 17, 23, 29, 30, REQ-COM-02 s/d 08 | K1 | Menutup siklus |
| Review | REQ-RVW-01, 02 | K4 | Kepercayaan dua sisi; menyatakan aktif |
| CMS + access control | REQ-CMS-01, 03–06, 08, 09, 10 | K1, K4 | Admin adalah aktor dalam alur |
| Notifikasi email | REQ-NTF-01 | K1 | Minimum agar verifikasi berfungsi |
| **Halaman legal & konten SEO** | C3, C4 | **K5** | Terms, Privacy, blog, footer — constraint wajib |
| **Seeder lengkap** | C9 | **K5** | — |
| **Panduan interaktif** | C10 | **K5** | Fitur, bukan pelengkap |

### 1.3.3 Ditunda

| Modul | Requirement | Alasan | Fase |
|---|---|---|---|
| Social login | REQ-AUTH-01 (FB/Google/Apple), REQ-INT-12 | Email/password cukup; 3 OAuth provider memperbesar permukaan bug auth | 2 |
| Go-Send & Deliveree | REQ-DLV-01 s/d 11, REQ-CRN-02, REQ-INT-02, 03 | Pickup + in-house sudah menutup alur; sandbox kurir menambah dependensi | 2 |
| Combine Delivery | REQ-CART-04 | Bergantung kurir online | 3 |
| Promo Code | REQ-PRM-01 s/d 10 | *Growth*. Logika refund pro-rata sudah final — penundaan murni karena bukan prasyarat transaksi, bukan lagi karena aturan belum jelas | 3 |
| Asuransi Salvus (provider nyata) | REQ-ORD-12, REQ-CRN-03, REQ-CMS-02 | Tidak ada sandbox publik →. Hanya *provider*-nya yang tertunda — port `InsuranceProvider` dan pencatatan `insurance_policies` sudah aktif sejak **S8 (MVP)** lewat adapter no-op `skipped` | 2 |
| Dukcapil | REQ-KYC-07 | API pemerintah, tidak publik → | 2 |
| OCR | REQ-KYC-04 | Dokumen menandai **[DISABLED]** | — |
| WhatsApp notif | REQ-NTF-03, REQ-CRN-05, 07, 11, 14 | WA Business API tidak free-tier →. **Kecuali** REQ-ORD-20 (overdue) yang masuk MVP lewat email + WA mock tercatat | 2 |
| Mobile push & app | REQ-NTF-04, 05, 06, REQ-INT-09 | ** — keluar dari roadmap** | — |
| Wishlist | REQ-SRC-05 | Convenience | 2 |
| Recent/Popular Location | REQ-SRC-02 (sesi 3, 4) | Pinpoint sudah cukup | 2 |
| Inbox / messaging | REQ-COM-01, 09 | Dispute sudah punya pesan sendiri | 2 |
| Deposit split | REQ-FIN-06 | Volume dispute demo rendah; admin manual| 2 |
| Banned user | REQ-AUTH-09 | Admin nonaktifkan manual | 2 |

## 1.4 Aktor & Access Matrix

### 1.4.1 Aktor

| Aktor | Definisi | Sumber |
|---|---|---|
| **Guest** | Belum login. Menelusuri katalog, menyimpan alamat di local storage; **tidak** dapat membuat order | hal. 16, 60 |
| **Renter** | Akun terdaftar yang menyewa | hal. 6 |
| **Vendor** | **Renter yang memiliki toko**. Bukan tipe akun terpisah — peran melekat pada kepemilikan store lewat `store_users` | hal. 13, |
| **Admin** | Pengelola CMS dengan hak per-modul on/off (REQ-CMS-10) | hal. 40, 45 |
| **Sistem** | Aktor eksplisit di swimlane — cronjob, webhook, transisi otomatis | hal. 19–20 |
| **Pihak ketiga** | Xendit, kurir — lewat API & webhook sandbox | |

> **Konsekuensi otorisasi dari:** karena peran vendor melekat pada kepemilikan store, otorisasi **tidak boleh** dibangun sebagai kolom `role` di tabel user. Yang benar adalah pemeriksaan kepemilikan per-resource: "apakah user ini anggota `store_users` dari store yang memiliki orderline ini". Satu akun dapat berperan sebagai renter pada satu order dan vendor pada order lain **secara bersamaan**.

### 1.4.2 Access Matrix — Marketplace

**C** Create · **R** Read · **U** Update · **D** Delete · **—** tidak ada akses · **○** bersyarat

| Resource | Guest | Renter | Vendor (pemilik store) | Admin | Batasan |
|---|---|---|---|---|---|
| Katalog / detail item | R | R | R | R | Terfilter wilayah (REQ-SRC-01) |
| Registrasi | C | — | — | — | — |
| Profil sendiri | — | R, U | R, U | R, U | — |
| Alamat sendiri | ○ | CRUD | CRUD | R | Guest hanya local storage |
| Dokumen identitas | — | C, R | C, R | R, U | **Hanya Admin** mengubah status verifikasi |
| Store | — | C | R, U | R, U | Buka toko wajib terverifikasi (REQ-KYC-08) |
| Jam buka & hari libur | — | — | C, R, U, D | R | REQ-ADDR-08, 09 |
| Item | — | R | CRUD | R, U, D | Vendor hanya atas store miliknya; publish diblokir REQ-ITEM-15 |
| Kategori | R | R | R | CRUD | Master data Admin; state active/inactive |
| Cart | ○ | CRUD | CRUD | — | **Tidak boleh** memuat item milik sendiri (REQ-ITEM-17) |
| Order (sebagai penyewa) | — | C, R | C, R | R, U | Hanya ordernya sendiri |
| Order (sebagai penerima) | — | — | R, ○U | R, U | Hanya transisi yang jadi haknya (§1.4.3) |
| Reschedule | — | C, ○D | ○U | R | Renter buat & batalkan selama belum bayar; vendor konfirmasi |
| Pembatalan | — | ○C | ○C | C | Renter tunduk policy; vendor lewat Decline |
| Persetujuan mundur 24 jam | — | ○U | — | R | **Hanya renter** yang menyetujui (REQ-ORD-21) |
| Pengiriman | — | — | C, U | R | Hanya vendor memicu |
| Konfirmasi terima | — | C | — | — | Hanya penyewa |
| Return | — | C | — | — | Tombol milik penyewa |
| Inspect & Finish | — | — | C | — | Hanya vendor |
| Dispute | — | C, R, ○U | C, R, ○U | R, U | Masing-masing hanya mengedit laporannya sendiri |
| Review | — | ○C, R | ○C, R | R, D | Hanya atas order `completed` — detail |
| Saldo & ledger | — | R | R | R | — |
| Bank info | — | CRU | CRU | R | Wajib sebelum withdraw |
| Withdrawal | — | C, R | C, R | R, **U** | **Persetujuan mutlak Admin** |
| Deposit split | — | R | R | C, U | Hanya Admin |

### 1.4.3 Otorisasi Transisi Status

Setiap transisi **wajib** divalidasi ulang di server, bukan hanya di UI.

| Transisi | Aktor sah | Prasyarat |
|---|---|---|
| `→ awaitingPayment` | Sistem | Order dibuat |
| `awaitingPayment → pendingVerification` | Sistem | Bayar sukses, ID belum terverifikasi |
| `awaitingPayment → awaitingConfirmation` | Sistem | Bayar sukses, ID terverifikasi |
| `pendingVerification → awaitingConfirmation` | Sistem | Setelah Admin menyetujui ID |
| `pendingVerification → cancelled` | Sistem | **24 jam** sejak masuk status tanpa verifikasi identitas selesai (REQ-ORD-05, REQ-CNL-02, REQ-CRN-08) |
| `awaitingConfirmation → waitingForDelivery/Pickup` | **Vendor** | Pemilik store orderline. **Berlaku untuk semua booking type** (REQ-ORD-24) |
| `awaitingConfirmation → declined` | **Vendor** | Menaikkan cancel counter |
| `awaitingConfirmation → cancelled` | **Renter** | Sesuai cancellation policy |
| `awaitingConfirmation → awaitingReschedulePayment` | **Renter** | — |
| `awaitingReschedulePayment → rescheduled` | Sistem | Bayar selisih sukses |
| `rescheduled → awaitingConfirmation` | **Vendor** | Konfirmasi reschedule |
| `waitingForPickup → renting` | **Vendor** lalu **Renter** | Start Rental + konfirmasi ambil |
| `waitingForDelivery → outForDelivery` | **Vendor** | Input driver / webhook kurir |
| `outForDelivery → renting` | **Renter** atau Sistem | Konfirmasi terima, atau otomatis 24 jam |
| `renting → overdueNegotiation` | Sistem | Lewat tanggal kembali, Return belum ditekan (REQ-ORD-20) |
| `overdueNegotiation → renting` | **Renter** | Menyetujui mundur 24 jam **dan** kaskade penagihan berhasil (REQ-ORD-21/32) |
| **`overdueNegotiation → forfeited`** | Sistem | Renter menolak, batas 2× negosiasi habis, atau dana tidak cukup (REQ-ORD-31, B) |
| **`forfeited → completed`** (a) | **Vendor** | Menandai selesai secara kekeluargaan — tanpa denda (REQ-ORD-34a) |
| **`forfeited → completed`** (b) | **Renter** | Membayar denda tertunggak (REQ-ORD-34b) |
| **`forfeited → dispute`** (c) | Sistem | Cron 2 hari tanpa penyelesaian; set `dispute_origin = 'forfeit'` (REQ-ORD-34c, REQ-CRN-15) |
| **`dispute → completed`** (`origin = forfeit`) | Sistem | **Otomatis** — deposit penuh ke vendor, tanpa menunggu Admin |
| `renting → returned` | **Renter** | Tombol Return |
| `returned → dispute` | **Vendor** | Menemukan kerusakan saat inspeksi |
| `dispute → returned` | **Vendor** / Admin | Guard: hanya sah bila **`dispute_origin = 'damage'`**. Pada asal `forfeit` transisi ini ditolak |
| `returned → completed` | **Vendor** | Inspect & Finish |
| **`returned → completed`** (otomatis) | Sistem | 48 jam sejak `returned` tanpa Inspect & Finish — REQ-ORD-16 **dipindahkan** ke sini dari `renting` |
| `* → cancelled` otomatis | Sistem | Matriks §1.2.16 |
| `* → *` override | **Admin** | Wajib tercatat dengan alasan |

### 1.4.4 Modul CMS

Hak akses **on/off per modul** (REQ-CMS-10):

| Modul | Kemampuan | MVP |
|---|---|---|
| Admin Access Control | CRUD admin user, set modul, flag Blocked | ✅ |
| ID Verification | Lihat dokumen, isi nomor identitas, Verifikasi/Tolak | ✅ |
| Item Category | Kelola kategori & subkategori (active/inactive) | ✅ |
| Item Management | Kelola item vendor | ✅ |
| Order Management | Lihat & override status | ✅ |
| Resolution Center | Tangani dispute eskalasi | ✅ |
| User Withdrawal | Setujui pencairan renter | ✅ |
| Vendor Withdrawal | Setujui pencairan vendor | ✅ |
| Review Moderation | Hapus review melanggar | ✅ |
| Member | Kelola data member | ✅ |
| Dashboard | Ringkasan operasional | ✅ |
| Deposit History | Bagi deposit renter/vendor | Fase 2 |
| Chat | Percakapan admin | Fase 2 |
| Master Promo Code | CRUD promo | Fase 3 |
| Promo Code Usage | Pantau pemakaian | Fase 3 |

## 1.5 Prioritas Fase Awal

Urutan **nilai bisnis** (urutan pengerjaan teknis ada di §3.2):

| # | Feature | Alasan prioritas |
|---|---|---|
| **P0** | Identitas & KYC | Gerbang mutlak untuk menyewa |
| **P1** | Katalog & tarif berjenjang | Tanpa barang, tidak ada yang disewa |
| **P2** | Pencarian berbasis lokasi + SEO | Barang diambil/diantar fisik; sekaligus fondasi C3 |
| **P3** | Ketersediaan kalender | Satu kegagalan merusak kepercayaan dua sisi sekaligus |
| **P4** | Cart & checkout multi-toko | Menentukan bentuk seluruh model data |
| **P5** | Pembayaran Xendit + webhook | Titik masuk uang; wajib idempoten |
| **P6** | Order state machine | Mesin yang menjalankan seluruh operasi |
| **P7** | Pengiriman pickup & in-house | Menutup serah-terima tanpa dependensi eksternal |
| **P8** | Reschedule & negosiasi overdue | Terjalin erat dengan state machine |
| **P9** | Pembatalan, policy, cancel counter | Melindungi kedua sisi |
| **P10** | Harga, fee, deposit, saldo | Kebenaran uang |
| **P11** | Cronjob inti | Tanpa ini order menggantung, stok terkunci |
| **P12** | Return, inspeksi, dispute | Menutup siklus, mengembalikan stok |
| **P13** | Withdrawal & persetujuan admin | Vendor harus bisa menarik uangnya |
| **P14** | Review | Kepercayaan dua sisi |
| **P15** | CMS + access control | Admin adalah aktor dalam alur |
| **P16** | Panduan interaktif & seeder | Yang membuat proyek ini terbaca sebagai portofolio |

## 1.6 Di Luar Lingkup

Tidak ditemukan di dokumen sumber dan **tidak** direncanakan: program loyalitas/poin · langganan otomatis · negosiasi harga · multi-currency · referral · pengembalian dana langsung ke kartu/rekening (dokumen menetapkan refund ke saldo platform, REQ-FIN-10) · aplikasi mobile.
