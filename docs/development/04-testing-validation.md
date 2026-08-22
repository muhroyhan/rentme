# 4. TESTING & VALIDATION PLAN

*Bagian dari [Software Development Plan — rentme](README.md).*

## 4.1 Piramida & Cakupan

| Lapisan | Cakupan | Alat | Target |
|---|---|---|---|
| **Unit** | `domain/` — state machine, pricing, availability, cancellation, businessHours, ledger | **Jest** | **Cakupan cabang ≥ 90%** pada `domain/` |
| **Integration** | Endpoint + database nyata + constraint | **Jest + Supertest + Testcontainers** | Seluruh endpoint mutasi |
| **Concurrency** | Ketersediaan & ledger di bawah paralelisme | Jest + PostgreSQL nyata | **Wajib lulus, tanpa toleransi** |
| **E2E** | Alur pengguna lintas peran di browser | **Playwright** | 10 alur §4.6 |
| **Contract** | Payload webhook & bentuk error | Fixture provider | Xendit + katalog error §2.4.12 |
| **Security** | Kontrol §2.5.9 | Jest + Playwright + gerbang CI | Setiap baris §2.5.9 punya test |
| **Performa** | Anggaran §2.5.10 | Jest (penghitung query) + Lighthouse CI | Setiap angka target diukur otomatis |

> **Uji konkurensi tidak boleh memakai database in-memory atau mock.** Yang diuji justru perilaku penguncian PostgreSQL. Mengujinya tanpa PostgreSQL berarti menguji mock, bukan sistem. Inilah alasan **Testcontainers** wajib ada di stack.

> **Kenapa cakupan hanya diwajibkan pada `domain/`?** Karena mengejar angka cakupan global mendorong penulisan test untuk kode yang tidak menyimpan keputusan — controller, DTO, mapper. `domain/` adalah tempat seluruh aturan bisnis berada, tidak punya I/O, dan karenanya dapat diuji tuntas dengan murah. Cakupan 90% di sana bermakna; 90% global tidak.
## 4.2 Skenario Kritis — Validasi Tanggal Sewa & Anti-Double-Booking

Ini adalah bagian pengujian dengan prioritas tertinggi. Setiap kasus di bawah **wajib** ada sebagai test otomatis, bukan pemeriksaan manual.

### 4.2.1 Batas rentang tanggal

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-AVL-01 | Item stok 1. Booking A: 10–15 Mei. Booking B: 12–14 Mei | B **ditolak** — tertanam penuh di dalam A |
| TC-AVL-02 | Item stok 1. A: 10–15 Mei. B: 8–12 Mei | B **ditolak** — tumpang tindih di awal |
| TC-AVL-03 | Item stok 1. A: 10–15 Mei. B: 13–20 Mei | B **ditolak** — tumpang tindih di akhir |
| TC-AVL-04 | Item stok 1. A: 10–15 Mei. B: 5–20 Mei | B **ditolak** — mencakup penuh A |
| TC-AVL-05 | Item stok 1. A: 10–15 Mei. B: 15–20 Mei | B **diterima** — bersinggungan tepat di batas, semantik `[)` |
| TC-AVL-06 | Item stok 1. A: 10–15 Mei. B: 5–10 Mei | B **diterima** — bersinggungan tepat di batas |
| TC-AVL-07 | Item stok 1. A: 10–15 Mei. B: 16–20 Mei | B **diterima** — terpisah jelas |
| TC-AVL-08 | Unit `hours`. A: 10 Mei 09:00–12:00. B: 10 Mei 12:00–15:00 | B **diterima** |
| TC-AVL-09 | Unit `hours`. A: 10 Mei 09:00–12:00. B: 10 Mei 11:00–14:00 | B **ditolak** |
| TC-AVL-10 | Item stok 3. Tiga booking berbeda pada rentang identik | Ketiganya **diterima** |
| TC-AVL-11 | Item stok 3, tiga booking aktif. Booking keempat pada rentang sama | **Ditolak** — kapasitas habis |
| TC-AVL-12 | Item stok 3. A: 2 unit 10–15 Mei. B: 2 unit 12–14 Mei | B **ditolak** — puncak pemakaian 4 melebihi 3 |
| TC-AVL-13 | Item stok 3. A: 2 unit 10–15 Mei. B: 1 unit 12–14 Mei | B **diterima** — puncak tepat 3 |

### 4.2.2 Validasi masukan tanggal

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-DTE-01 | `rental_end_at` < `rental_start_at` | Ditolak, tidak pernah tersimpan |
| TC-DTE-02 | `rental_end_at` = `rental_start_at` | Ditolak — durasi nol |
| TC-DTE-03 | Tanggal mulai di masa lalu | Ditolak |
| TC-DTE-04 | Durasi < `min_rent_duration` item | Ditolak |
| TC-DTE-05 | Kuantitas < `min_rent_quantity` item | Ditolak |
| TC-DTE-06 | Unit `hours`, jam mulai sebelum `earliest_time_to_rent` | Ditolak (REQ-ITEM-05) |
| TC-DTE-07 | Unit `hours`, jam selesai setelah `latest_time_to_rent` | Ditolak |
| TC-DTE-08 | Durasi melintasi batas dua jenjang tarif | Harga dihitung dari jenjang yang benar; hasil deterministik |
| TC-DTE-09 | Durasi melampaui `duration_to` jenjang tertinggi | Memakai jenjang tanpa batas atas; bila tidak ada, ditolak dengan pesan jelas |
| TC-DTE-10 | Sewa melintasi pergantian tahun | Durasi & harga benar |
| TC-DTE-11 | Sewa melintasi 29 Februari tahun kabisat | Durasi benar |
| TC-DTE-12 | Klien mengirim tanggal dalam zona waktu berbeda dari server | Tersimpan sebagai instant yang sama; batas hari dievaluasi pada zona toko (§2.5.8) |

### 4.2.3 Konkurensi — inti anti-double-booking

| ID | Skenario | Ekspektasi |
|---|---|---|
| **TC-CON-01** | Item stok 1. **50 permintaan checkout paralel** pada rentang identik | **Tepat 1 sukses, 49 ditolak.** Tidak ada deadlock, tidak ada timeout. Diulang 20 kali berturut-turut tanpa kegagalan |
| TC-CON-02 | Item stok 5. 20 permintaan paralel, masing-masing 1 unit, rentang identik | Tepat 5 sukses |
| TC-CON-03 | Item stok 5. 10 permintaan paralel dengan kuantitas bervariasi (1–3 unit) | Total kuantitas yang lolos **tidak pernah** melebihi 5 |
| TC-CON-04 | Dua checkout paralel, masing-masing menyentuh item A dan B dalam urutan berlawanan | **Tidak ada deadlock** — membuktikan penguncian berurutan `item_id` menaik |
| TC-CON-05 | Checkout paralel dengan reschedule pada item yang sama | Konsistensi terjaga; tidak ada reservasi yatim |
| TC-CON-06 | Vendor menurunkan `items.quantity` bersamaan dengan checkout masuk | Salah satu gagal dengan pesan jelas; `outstanding_quantity` tidak pernah melebihi `quantity` |
| TC-CON-07 | Webhook Xendit tiba bersamaan dengan auto-cancel timeout untuk order yang sama | Hanya satu yang berlaku; status akhir konsisten; histori mencatat keduanya |
| TC-CON-08 | Dua permintaan withdrawal paralel melebihi saldo | Hanya satu lolos; saldo tidak pernah negatif akibat withdrawal |

> **TC-CON-01 dan TC-CON-04 adalah gerbang rilis.** Bila keduanya belum lulus, S5 belum selesai dan S6 tidak boleh dimulai.

### 4.2.4 Konsistensi stok sepanjang siklus hidup

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-STK-01 | Order sampai `renting` | `outstanding_quantity += quantity` (REQ-ORD-14) |
| TC-STK-02 | Order sampai `completed` | `outstanding_quantity -= quantity` (REQ-ORD-18) |
| TC-STK-03 | Order dibatalkan saat `awaitingPayment` | Reservasi `released`; `outstanding_quantity` **tidak berubah** — barang belum pernah keluar |
| TC-STK-04 | Order ditolak vendor saat `awaitingConfirmation` | Reservasi `released`; `outstanding_quantity` tidak berubah |
| TC-STK-05 | Order melewati `dispute` lalu `completed` | `outstanding_quantity` tetap kembali ke nilai semula |
| TC-STK-06 | Reschedule memperpanjang saat `renting` | Reservasi diperluas; **tidak boleh** bentrok dengan booking berikutnya |
| TC-STK-07 | Reschedule memperpendek | Reservasi menyusut; slot yang dilepas dapat dipesan penyewa lain |
| TC-STK-08 | Siklus penuh 100 order berurutan atas satu item | `outstanding_quantity` kembali tepat ke 0 |
| TC-STK-09 | Reservasi `held` melewati `expires_at` | Dibersihkan; slot kembali tersedia |
| TC-STK-10 | Barang overdue (lewat end date, belum `returned`) | `outstanding_quantity` **tetap terhitung** — barang masih di luar. Efek pada booking berikutnya: **[]** |

## 4.3 Skenario Edge Case Lain dari Dokumen

### 4.3.1 Auto-cancel per booking type — sembilan sel matriks §1.2.16

| ID | Booking type | Kondisi | Ekspektasi |
|---|---|---|---|
| TC-CRN-01a | Instant | `waitingForDelivery` 59 menit dari booking start | **Tidak** dibatalkan |
| TC-CRN-01b | Instant | `waitingForDelivery` 61 menit dari booking start | Dibatalkan |
| TC-CRN-01c | Instant | `awaitingConfirmation` 61 menit dari order date | Dibatalkan |
| TC-CRN-01d | Instant | `awaitingPayment` 119 menit | **Tidak** dibatalkan |
| TC-CRN-01e | Instant | `awaitingPayment` 121 menit | Dibatalkan |
| **TC-CRN-02a** | Standard | `awaitingConfirmation` 30 jam **kalender**, tetapi toko tutup 12 jam di antaranya (18 jam operasional) | **Tidak** dibatalkan |
| **TC-CRN-02b** | Standard | `awaitingConfirmation` 30 jam kalender, seluruhnya jam operasional | Dibatalkan |
| TC-CRN-02c | Standard | Order dibuat Sabtu, toko tutup Minggu | Jam Minggu **tidak** dihitung |
| TC-CRN-03a | Delay 24h | `awaitingConfirmation` 25 jam kalender, toko tutup sebagian | **Dibatalkan** — jam operasional diabaikan |
| TC-CRN-03b | Delay 24h | `waitingForDelivery` 23 jam dari booking start | **Tidak** dibatalkan |

> TC-CRN-02a dan TC-CRN-03a adalah **pasangan pembeda**: keduanya memakai durasi kalender yang sama tetapi menghasilkan keputusan berlawanan. Bila keduanya memberi hasil sama, fungsi `businessHoursElapsed` tidak terpasang dengan benar.

### 4.3.2 Auto-update status

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-CRN-04 | `outForDelivery` selama 23 jam | Tetap `outForDelivery` |
| TC-CRN-05 | `outForDelivery` selama 25 jam | Menjadi `renting`; `outstanding_quantity` naik; polis Salvus dibuat bila tanpa operator |
| TC-CRN-06 | `renting`, 47 jam setelah end date | Tetap `renting` |
| TC-CRN-07 | `returned`, 49 jam sejak masuk status tanpa Inspect & Finish | Menjadi `completed` otomatis (REQ-ORD-16 dipindahkan ke `returned`) |
| TC-CRN-07b | `renting`, 49 jam setelah end date, Return **belum** ditekan | Menjadi `overdueNegotiation` — **tidak pernah** langsung `completed` dari `renting` |
| TC-CRN-08 | User menekan Return pada jam ke-47 | Menjadi `returned`; cronjob **tidak** menimpanya menjadi `completed` |
| TC-CRN-09 | `pendingVerification` 25 jam | Menjadi `cancelled` |
| TC-CRN-10 | Admin memverifikasi ID pada jam ke-23 | Menjadi `awaitingConfirmation`; **tidak** dibatalkan cronjob |
| TC-CRN-11 | Seluruh cronjob dijalankan dua kali berturut-turut | Hasil identik dengan satu kali jalan |
| TC-CRN-12 | Cronjob gagal di tengah lalu dijalankan ulang | Tidak ada efek ganda |

### 4.3.3 Cancel counter vendor

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-CNC-01 | Vendor Decline ke-1, 2, 3 | Service fee vendor = 0 (REQ-FEE-03)|
| ~~TC-CNC-02~~ | ~~Vendor Decline ke-4 → toko auto-closed~~ | **DIHAPUS** — REQ-FEE-05 dicabut; toko tetap aktif berapa pun jumlah pembatalan |
| ~~TC-CNC-03~~ | ~~Vendor membuka toko auto-closed~~ | **DIHAPUS** — tidak ada penutupan otomatis |
| TC-CNC-04 | Auto-cancel sistem 2× + Decline vendor 2× | Keduanya tercatat (REQ-FEE-04). Tidak ada lagi ambang yang memicu sanksi |
| ~~TC-CNC-05~~ | ~~Cronjob reset tahunan 1 Januari~~ | **DIHAPUS** — REQ-CRN-04 dicabut; counter permanen |
| ~~TC-CNC-06~~ | ~~`cancel_counter_year` mencegah counter basi~~ | **DIHAPUS** — kolom dihapus bersama reset tahunan |
| ~~TC-CNC-07~~ | ~~Decline lintas pergantian tahun~~ | **DIHAPUS** — tidak ada lagi batas tahun |
| **TC-CNC-08** | Vendor melakukan 50 pembatalan | Toko **tetap aktif**; tidak ada verifikasi ulang paksa; hanya `cancel_rate` yang naik |
| **TC-CNC-09** | `cancel_rate` toko dengan 3 batal dari 10 order vs 3 batal dari 1.000 order | Menghasilkan persentase yang jauh berbeda — angka mentah tidak ditampilkan (REQ-RVW-08) |
| **TC-CNC-10** | Vendor Decline ke-3 dalam 12 bulan terakhir | Service fee = 0 |
| **TC-CNC-11** | Vendor Decline ke-4 dalam 12 bulan terakhir | Service fee **berlaku normal**; toko **tetap aktif** |
| **TC-CNC-12** | Vendor punya 5 Decline, hanya 2 dalam 12 bulan terakhir | Service fee = 0 — jendela bergulir, bukan counter permanen |

### 4.3.4 Reschedule

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-RSC-01 | Reschedule saat `awaitingConfirmation` | Status → `awaitingReschedulePayment` |
| TC-RSC-02 | User batalkan reschedule sebelum bayar | Kembali ke status semula, periode asli utuh (REQ-RES-04) |
| TC-RSC-03 | User coba batalkan reschedule **setelah** bayar | **Ditolak** |
| TC-RSC-04 | Harga item naik setelah order dibuat, lalu user reschedule | Selisih dihitung dari **harga sewa pertama** (REQ-RES-06) |
| TC-RSC-05 | Perpanjangan bentrok dengan booking penyewa lain | **Ditolak** sebelum pembayaran diminta |
| TC-RSC-06 | Vendor menolak/tidak merespons reschedule | Order kembali ke keadaan sebelum reschedule |
| TC-RSC-07 | Perpendek masa sewa | Reservasi menyusut; refund selisih **[]** |
| TC-RSC-08 | Dua reschedule berurutan | Riwayat periode mencatat keduanya |

### 4.3.5 Pembatalan & refund

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-CNL-01 | Item `no_cancellation`, renter coba batalkan | Tombol Cancel **tidak muncul**, endpoint menolak|
| TC-CNL-07 | Item `last_minute`, batal H-30 jam | Refund sewa **25%** + deposit 100% + ongkir 100% |
| TC-CNL-08 | Item `immediate_14_days`, batal H-20 hari | Refund sewa **100%** |
| TC-CNL-09 | Deposit pada setiap pembatalan sebelum serah-terima | Selalu **100%**, apa pun policy (REQ-CNL-07) |
| TC-CNL-02 | Item `immediate_7_days`, batal 8 hari sebelum sewa | Refund sewa **50%** + deposit 100% + ongkir 100% |
| TC-CNL-03 | Item `immediate_7_days`, batal 3 hari sebelum sewa (lewat cutoff H-7) | Refund sewa **0%**; deposit 100%; ongkir 100%; tombol Cancel **tetap tersedia**; `cancelled_by = user` |
| TC-CNL-04 | Order 3 orderline, 1 dibatalkan | Dua orderline lain **tidak terpengaruh**; `orders.cancellation_counter` naik |
| TC-CNL-05 | Order ditolak vendor | Dana kembali ke **Saldo Raggam**, bukan ke rekening (REQ-FIN-10) |
| TC-CNL-06 | Seluruh orderline dibatalkan satu per satu | Order berakhir konsisten; seluruh reservasi terlepas |

### 4.3.6 Webhook

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-WHK-01 | Payload Xendit identik dikirim 5× | 1 perubahan status; 4 tercatat sebagai duplikat |
| TC-WHK-02 | Signature tidak valid | Ditolak; `signature_valid = false`; domain tidak tersentuh |
| TC-WHK-03 | Webhook untuk order yang sudah dibatalkan | Tidak mengubah status; dicatat sebagai anomali |
| TC-WHK-04 | Webhook tiba tidak berurutan (`completed` sebelum `in_progress`) | State machine menolak transisi mundur |
| TC-WHK-05 | Webhook untuk order yang tidak dikenal | `ordernotfound_notification`; payload tetap tersimpan |
| TC-WHK-06 | Timeout saat memproses | Sudah membalas `200`; pemrosesan diulang tanpa efek ganda |

### 4.3.7 Kurir *(Fase 2, disiapkan sejak awal)*

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-DLV-01 | Go-Send Instant, berat 21 kg | Opsi **tidak tersedia** (REQ-DLV-01) |
| TC-DLV-02 | Go-Send Same Day, berat 6 kg | Opsi **tidak tersedia** (REQ-DLV-02) |
| TC-DLV-03 | Driver Go-Send batal saat `Out For Pickup` | Find Driver **aktif kembali** (REQ-DLV-05) |
| TC-DLV-04 | Go-Send Same Day `Rejected` | Find Driver aktif kembali |
| TC-DLV-05 | Deliveree `location_driver_timeout` | Find Driver **tetap nonaktif** (REQ-DLV-08) |
| TC-DLV-06 | Deliveree `cancelled` | Find Driver aktif kembali (REQ-DLV-07) |
| TC-DLV-07 | Barang 4.500 kg | Armada dipilih berdasarkan **berat** — Fuso Ringan (5.000 kg), bukan CDD Box (4.000 kg) |
| TC-DLV-08 | Combine Delivery, salah satu dari 5 syarat tidak terpenuhi | Penggabungan ditolak dengan alasan spesifik (REQ-CART-04) |

### 4.3.8 Promo *(Fase 3)*

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-PRM-01 | Total cart di bawah `min_transaction` | `lowTotalCart_notif` |
| TC-PRM-02 | Promo dipakai melebihi `max_usage_per_account` dalam periode | `dailyLimitUsage_notif` |
| TC-PRM-03 | Promo sebelum `start_date` | `beforeDatePromo_notif` |
| TC-PRM-04 | Promo setelah `end_date` | `afterDatePromo_notif` |
| TC-PRM-05 | Promo khusus store A dipakai untuk item store B | `notForSelected_notification` |
| TC-PRM-06 | Promo tanpa kategori terpilih | Berlaku untuk semua kategori (REQ-PRM-03) |
| TC-PRM-07 | **Kasus `????` dokumen hal. 36 — kini terjawab** — order 10rb/10rb/5rb, min promo 25rb diskon 10rb, orderline 1 (10rb) dibatalkan | Alokasi pro-rata: promo Rp 10rb dibagi sebanding nilai → orderline 1 dapat alokasi Rp 4.000 (10rb/25rb × 10rb). Refund orderline 1 = **10.000 − 4.000 = Rp 6.000**. Sisa dua orderline tetap memakai alokasi promonya masing-masing, **tidak dihitung ulang** ( Opsi A) |
| TC-PRM-08 | *(dihapus)* | ~~Refund menghasilkan saldo negatif~~ — **tidak mungkin terjadi** dengan alokasi pro-rata; REQ-PRM-08/09 dihapus dari lingkup |

### 4.3.9 Otorisasi

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-AUT-01 | Vendor A mencoba konfirmasi orderline milik vendor B | 403 `wrongToken_message` |
| TC-AUT-02 | User mencoba menekan Inspect & Finish | 403 — hanya vendor |
| TC-AUT-03 | Vendor mencoba menekan Return | 403 — hanya penyewa |
| TC-AUT-04 | User mencoba menyewa barangnya sendiri | `ownrent_notification` |
| TC-AUT-05 | Admin tanpa izin modul Withdrawal mengakses endpoint-nya | 403 |
| TC-AUT-06 | Admin ter-block mencoba login | Ditolak |
| TC-AUT-07 | User belum verifikasi ID membuat order | Order masuk `pendingVerification`, bukan langsung ditolak (REQ-ORD-02) |
| TC-AUT-08 | User melihat order milik orang lain | 403 `No Data Found` |
| TC-AUT-09 | Vendor mencoba mengedit dispute yang dibuat user | Ditolak (REQ-COM-06, 08) |
| **TC-AUT-10** | Vendor A mengelola toko / item / jam buka / hari libur / zona ongkir milik vendor B | 403 — diperiksa lewat `store_users`, bukan lewat prefiks route |
| **TC-AUT-11** | User yang bukan pihak pada suatu order membaca `driver_phone` order itu | 403 / field tidak ada pada respons (REQ-ORD-09) |

### 4.3.10 Publikasi item

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-PUB-01 | Item tanpa alamat, toko punya alamat | Publish ditolak, alasan "item tanpa alamat" |
| TC-PUB-02 | Item `use_store_address`, toko tanpa alamat | Publish ditolak, alasan "toko tanpa alamat" |
| TC-PUB-03 | Toko berstatus `closed` | Publish ditolak, alasan "toko tutup" |
| TC-PUB-04 | Ketiga kondisi terpenuhi | Publish berhasil |
| TC-PUB-05 | Toko `closed` tanpa primary address dicoba dibuka | Ditolak (REQ-ADDR-06) |
| TC-PUB-06 | SKU duplikat dalam satu toko | `sameSku_notificaton` |
| TC-PUB-07 | Tarif berjenjang tumpang tindih | Ditolak oleh constraint database |

### 4.3.11 Autentikasi & siklus token

Ditambahkan untuk S1 dan S2b: §3.3 menuntut "token kedaluwarsa ditolak" dan "duplikat menghasilkan 409", tetapi TC-AUT-* di §4.3.9 menguji **otorisasi**, bukan autentikasi.

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-TOK-01 | Token verifikasi email dipakai pada hari ke-6 | Berhasil, akun `verified` (REQ-AUTH-04) |
| TC-TOK-02 | Token verifikasi email dipakai pada hari ke-8 | **401**, akun tetap `unverified` |
| TC-TOK-03 | Token verifikasi email dipakai dua kali | Pemakaian kedua ditolak — token sekali pakai |
| TC-TOK-04 | Token reset password dipakai 2 jam 1 menit setelah terbit | **401** (REQ-AUTH-05, §2.4.12) |
| TC-TOK-05 | Token reset password dipakai dua kali | Pemakaian kedua ditolak; password lama tidak berlaku lagi |
| TC-TOK-06 | Refresh token lama dipakai setelah rotasi | **401**; seluruh sesi turunan dicabut |
| TC-TOK-07 | Dump tabel `users` / penyimpanan refresh token | Tidak memuat nilai token mentah — hanya hash |
| TC-TOK-08 | OTP telepon: kode salah, kode kedaluwarsa (> 5 menit), kode benar | Dua yang pertama ditolak; yang ketiga menandai telepon terverifikasi (REQ-AUTH-03) |
| TC-TOK-09 | Registrasi dengan nomor telepon yang sudah dipakai | **409 Conflict** (§2.4.12) — pasangan TC-SEC-09 untuk email |

### 4.3.12 Notifikasi & pengiriman asinkron

Ditambahkan untuk S2b: §3.3 menuntut "pengiriman ganda dicegah idempotency key" dan "kegagalan masuk retry lalu dead letter", yang belum punya TC.

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-NTF-01 | Dua permintaan kirim dengan `idempotency_key` sama | Satu baris `notification_deliveries`, satu email terkirim (REQ-NTF-06) |
| TC-NTF-02 | Adapter email gagal berturut-turut sampai batas retry | Retry dengan backoff, lalu masuk **dead letter** + alert; status delivery `failed`, tidak hilang diam-diam |
| TC-NTF-03 | Endpoint yang memicu notifikasi dipanggil | Respons tidak menunggu adapter — spy membuktikan pemanggilan terjadi di worker BullMQ, bukan di jalur request |
| TC-NTF-04 | Isi email verifikasi & reset password | Tidak memuat data sensitif (nomor identitas, rekening); tautan sekali pakai (lihat TC-TOK-03) |

### 4.3.13 Katalog, pencarian & SEO

Ditambahkan untuk S4b: §3.3 menuntut "item di luar wilayah tidak muncul", "structured data lolos validator", dan "tanggal awal terisi dari tarif terendah" — ketiganya belum punya TC.

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-SRC-01 | Filter kota / kecamatan diterapkan | Item di luar wilayah terpilih tidak muncul (REQ-SRC-01) |
| TC-SRC-02 | Item berstatus `draft` / `blocked` | Tidak muncul di hasil pencarian maupun di sitemap |
| TC-SRC-03 | Harga pada kartu item | Sama dengan tarif jenjang **terendah** pada tanggal awal (REQ-PRC-01) |
| TC-SRC-04 | JSON-LD tiap halaman publik | `Product`+`Offer`+`AggregateRating` (detail item) · `ItemList`+`BreadcrumbList` (daftar) · `LocalBusiness` (toko) · `WebSite`+`Organization`+`SearchAction` (beranda) · `Article`, `FAQPage`, `HowTo` — seluruhnya lolos validator (§6.3.2) |
| TC-SRC-05 | URL dengan kombinasi filter | `noindex`; canonical menunjuk URL tanpa parameter (§6.3.1) |
| TC-SRC-06 | `sitemap.xml` dan `robots.txt` | Sitemap memuat seluruh item & toko aktif dan hanya itu; robots memblokir `/admin` dan `/api` |

## 4.4 Uji Kebenaran Uang

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-FIN-01 | Sewa 333.333, fee user 5% | Pembulatan konsisten; hasil identik pada setiap pemanggilan |
| TC-FIN-02 | Item with operator | Fee vendor 3% (REQ-FEE-02) |
| TC-FIN-03 | Item without operator | Fee vendor 10% |
| TC-FIN-04 | Order 3 orderline campuran with/without operator | Setiap orderline memakai rate-nya sendiri |
| TC-FIN-05 | Total sisi user | = rent + fee user + delivery + deposit (REQ-PRC-01) |
| TC-FIN-06 | Total sisi vendor | = rent − fee vendor + paid in-house delivery (REQ-PRC-02) |
| TC-FIN-07 | Siklus penuh satu order | `SUM(ledger_entries)` per akun = perubahan saldo yang tercatat |
| TC-FIN-08 | Pembagian deposit oleh Admin | `to_user + to_vendor` = deposit orderline, dijamin CHECK |
| TC-FIN-09 | Entri ledger dengan idempotency key sama disisipkan 2× | Yang kedua ditolak database |
| TC-FIN-10 | Rekonsiliasi harian setelah 1.000 transaksi | Selisih cache vs ledger = 0 |

## 4.5 Skenario Baru dari Klarifikasi Tambahan

### 4.5.1 Hari libur vendor

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-HOL-01 | Tanggal pengiriman awal jatuh pada hari libur vendor | **Peringatan** ditampilkan; checkout **tidak diblokir** (REQ-ORD-26) |
| TC-HOL-02 | Tanggal pengembalian jatuh pada hari libur vendor | Peringatan ditampilkan |
| TC-HOL-03 | Periode sewa 10 hari mencakup 2 hari libur vendor | `free_holiday_days = 2`; `item_reservations.period` **mencakup** sampai hari ke-12; harga tetap tarif jenjang 10 hari |
| TC-HOL-09 | Renter berikutnya memesan hari ke-11 setelah TC-HOL-03 | **Ditolak** — reservasi asli sudah mencakup sampai hari ke-12, tidak ada celah double booking |
| TC-HOL-10 | Vendor menandai seluruh hari sebagai libur | Jam operasional efektif = 0; `businessHoursElapsed` tidak pernah berakumulasi; auto-cancel Standard Booking **tidak pernah tercapai** — perilaku yang diharapkan dan konsisten dengan (toko yang sepenuhnya libur memang tidak semestinya di-auto-cancel) |
| TC-HOL-04 | Periode sewa tidak mencakup hari libur | `free_holiday_days = 0` |
| TC-HOL-05 | Vendor menambah hari libur **setelah** order dibuat | Order berjalan **tidak terpengaruh** — `free_holiday_days` sudah dibekukan |
| TC-HOL-06 | Toko `is_open_24h` pada hari tertentu | `businessHoursElapsed` menghitung 24 jam penuh untuk hari itu |
| TC-HOL-07 | Toko `is_closed` pada hari tertentu | Jam hari itu **tidak** dihitung |
| TC-HOL-08 | Hari libur bertepatan dengan perhitungan auto-cancel Standard Booking | Sesuai — bila dikecualikan, order tidak dibatalkan |

### 4.5.2 Keterlambatan & negosiasi

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-OVD-01 | Lewat `rental_end_at`, belum `returned` | Status → `overdueNegotiation`; email + WA (mock) terkirim |
| TC-OVD-02 | Renter menyetujui mundur 24 jam | `rental_end_at` +24 jam; reservasi diperluas; tercatat di `order_period_histories`; `overdue_negotiation_count` naik |
| TC-OVD-03 | Perluasan bentrok dengan booking renter berikutnya | Renter berikutnya menerima notifikasi antrean (REQ-ORD-29) |
| TC-OVD-04 | Renter menolak | Status → `forfeited`; deposit **ditahan**; sesuai |
| TC-OVD-05 | Renter menyetujui, lalu terlambat lagi | Siklus berulang sampai batas, lalu `forfeited` |
| TC-OVD-06 | Renter mengembalikan barang saat `overdueNegotiation` | Status → `returned` normal |
| TC-OVD-07 | Deposit `deposit_holding` cukup menutup `overdue_charge` | Debit **hanya dari deposit**; saldo `balance_cents` **tidak tersentuh** |
| TC-OVD-08 | Negosiasi ke-3 | **Ditolak** — batas 2 kali, langsung `forfeited` |
| TC-OVD-09 | `renting` lewat tanggal kembali, renter **belum** menekan Return | → `overdueNegotiation` **segera** (tidak menunggu 48 jam) — ambang 48 jam kini milik `returned → completed`, bukan `renting` |
| **TC-OVD-10** | Deposit habis, sisa `overdue_charge` **cukup** ditutup saldo | Debit deposit penuh + sisa dari `balance_cents`; **saldo tidak melewati nol**; negosiasi berhasil, → `renting` |
| **TC-OVD-11** | Deposit habis, saldo **tidak cukup** menutup sisa | Transisi **gagal menjadi `renting`**; order langsung **`forfeited`** (jalur iii, B); saldo **tidak** didebit sama sekali (tidak melewati nol pada jalur ini) |
| **TC-OVD-12** | Order masuk `forfeited` (jalur mana pun) | Dispute **otomatis** dibuat: `raised_by_type = system`, `status = escalated_to_raggam` langsung; `users.forfeit_count += 1` |
| **TC-OVD-13** | Vendor menekan "Tandai Selesai" saat `forfeited` | → **`completed` langsung**, tidak lewat `dispute`; tidak ada debit tambahan|
| **TC-OVD-14** | Renter membayar denda tertunggak via tombol UI, sebelum cron 2 hari | → **`completed` langsung**; denda = **hanya** tertunggak (tanpa tambahan 2 hari)|
| **TC-OVD-15** | Cron berjalan setelah 2 hari tanpa penyelesaian (a)/(b) | → `dispute` (`origin = 'forfeit'`), denda = tertunggak **+ tarif 2 hari** ke `balance_cents` (**boleh negatif**), lalu **otomatis** → `completed` dengan deposit **penuh ke vendor** |
| **TC-OVD-16** | Cron dijalankan dua kali berturut-turut pada order `forfeited` yang sama | Tidak menggandakan denda — idempoten berdasarkan state `forfeited` saat ini |
| **TC-OVD-17** | `outstanding_quantity` sepanjang `renting → overdueNegotiation → forfeited → dispute → completed` | Naik +1 saat `renting`; **turun −1 saat masuk `forfeited`**; **tidak berubah lagi** di `dispute` maupun `completed`. Total tepat satu pengurangan, tidak pernah negatif |
| **TC-OVD-19** | Vendor menurunkan `items.quantity` setelah order `forfeited` | **Berhasil** — `outstanding_quantity` sudah 0, `CHECK` tidak lagi memblokir ( sisi b) |
| **TC-OVD-20** | Order `forfeited` mencapai `completed` | Deposit **tidak** lepas otomatis — order pernah berstatus `dispute`, REQ-FIN-12 berlaku |
| **TC-OVD-21** | Denda `forfeited` dicatat di ledger | `vendor_balance` +(denda × (1 − rate fee)), `platform_revenue` +(denda × rate fee); jumlah debit = jumlah kredit |
| **TC-OVD-18** | `items.quantity` master selama seluruh alur `forfeited` | **Tidak pernah berubah otomatis** — hanya berubah bila vendor mengedit manual |

### 4.5.3 Dispute & antrean renter berikutnya

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-QUE-01 | Dispute terjadi, ada renter mengantre item sama | Renter berikutnya **menerima notifikasi** pilihan tunggu/batal (REQ-ORD-29) |
| TC-QUE-02 | Renter berikutnya memilih **batal** | **Refund 100%**, meski item ber-policy `no_cancellation` (REQ-ORD-30) |
| TC-QUE-03 | Renter berikutnya memilih **tunggu**, dispute selesai tepat waktu | Order berjalan normal |
| TC-QUE-04 | Renter berikutnya memilih tunggu, dispute belum selesai saat tanggal tiba | Order dibatalkan sistem dengan **refund 100%** |
| TC-QUE-05 | Dispute terjadi, **tidak ada** yang mengantre | Tidak ada notifikasi terkirim |
| TC-QUE-06 | `cancel_reason = item_unavailable_due_to_dispute` | Jalur refund 100% dipakai, **bukan** jalur policy |

> TC-QUE-02 dan TC-QUE-06 adalah **pasangan penjaga**. Keduanya memastikan refund karena barang bermasalah benar-benar melewati jalur kode yang berbeda dari refund biasa. Bila keduanya lolos lewat jalur yang sama, `no_cancellation` akan menimpanya dan renter yang tidak bersalah kehilangan uangnya.

### 4.5.4 Deposit & saldo platform

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-DEP-01 | Order `completed` **tanpa** riwayat dispute | Deposit masuk saldo renter (`deposit_release_to_user`, REQ-FIN-11) |
| TC-DEP-02 | Order `completed` yang **pernah** dispute | Deposit **tidak** dilepas otomatis; menunggu Admin (REQ-FIN-12) |
| TC-DEP-03 | Order dibatalkan sebelum serah-terima | Deposit kembali **100%** apa pun policy-nya (REQ-CNL-07) |
| TC-DEP-04 | `item_value` Rp 10.000.000 | Deposit = 20% = **Rp 2.000.000**, dibekukan ke orderline |
| TC-DEP-11 | `item_value` Rp 100.000 | 20% = Rp 20.000 → **di-clamp ke `min_deposit` Rp 50.000**|
| TC-DEP-12 | `item_value` Rp 100.000.000 | 20% = Rp 20jt → **di-clamp ke `max_deposit` Rp 5.000.000** |
| TC-DEP-13 | Kategori punya `deposit_policies` sendiri | Kebijakan kategori menang atas kebijakan global |
| TC-DEP-14 | `item_value` Rp 500.000, kuantitas 5 | `deposit_per_unit` = 20% × 500rb = Rp 100.000; `total = min(100rb × 5, 5jt)` = **Rp 500.000** |
| TC-DEP-15 | `item_value` Rp 10.000.000, kuantitas 10 | `deposit_per_unit` = 20% × 10jt = Rp 2.000.000; `2jt × 10` = Rp 20jt, **di-clamp ulang ke `max_deposit`** = **Rp 5.000.000** |
| TC-DEP-16 | Kategori barang murah, `item_value` Rp 80.000 | `deposit_policies` kategori memakai `min_deposit_cents` lebih rendah dari default global |
| TC-DEP-17 | Item `operator_included = true` | `deposit_policies` baris `applies_to_operator_included = with_operator` dipakai, rate lebih rendah dari baris `without_operator` |
| TC-DEP-05 | Vendor mengubah `item_value` setelah order | Deposit order berjalan **tidak berubah** |
| TC-DEP-06 | Saldo dipakai **penuh** membayar order | `amount_payable = 0`; tidak ada transaksi gateway |
| TC-DEP-07 | Saldo dipakai **sebagian** | `amount_payable = grand_total − balance_used`; sisanya lewat gateway |
| TC-DEP-08 | Saldo dipakai melebihi saldo tersedia | Ditolak oleh **validasi aplikasi di dalam transaksi terkunci**. Tidak ada lagi backstop database — `CHECK` pada `balance_cents` dicabut, dan `CHECK` pada `balance_used` hanya menjamin `≤ grand_total`, **bukan** `≤ saldo user` |
| TC-DEP-09 | Dua checkout paralel memakai saldo yang sama | Hanya satu lolos; saldo tidak pernah negatif |
| TC-DEP-10 | Withdraw saldo hasil pelepasan deposit | Berhasil setelah persetujuan Admin |
| **TC-DEP-18** | Withdraw saat `balance_cents <= 0` | **Ditolak** eksplisit (REQ-FIN-18), bukan mengandalkan kebetulan matematis |
| **TC-DEP-19** | Checkout dengan saldo −Rp 200.000, order Rp 500.000 | Toggle pakai-saldo **tidak muncul**; `debt_settled = 200.000`; `amount_payable = 700.000`; saldo kembali 0 setelah bayar |
| **TC-DEP-20** | Pelunasan sebagian | **Ditolak** — `debt_settled` wajib penuh (REQ-FIN-17) |
| **TC-DEP-21** | `balance_used` dan `debt_settled` sama-sama > 0 | **Ditolak database** — `CHECK (balance_used = 0 OR debt_settled = 0)` |
| **TC-DEP-22** | Set-off manual dari saldo toko | Berhasil hanya untuk toko milik sendiri, ≤ saldo toko dan ≤ utang; `entry_type = balance_offset` |
| **TC-DEP-23** | Saldo toko **tidak** otomatis menutup utang renter | Terverifikasi tidak ada mutasi otomatis (REQ-FIN-19) |
| **TC-DEP-24** | Vendor bersaldo-negatif-sebagai-renter menerima order | **Diizinkan** — peran vendor tidak dibatasi (REQ-FIN-18) |

### 4.5.5 Ongkir in-house

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-SHP-01 | Barang 5 kg, P+L+T 100 cm, jarak 3 km | `(5 × biaya_berat) + (100 × biaya_ukuran) + zona(0–5km)`; `size_metric = sum_of_sides` |
| TC-SHP-08 | Renter menambah alamat tanpa mengonfirmasi pin peta | **Ditolak** — `latitude`/`longitude` NOT NULL; form tidak dapat disimpan tanpa koordinat |
| TC-SHP-02 | Jarak tepat pada batas zona (5 km) | Masuk zona berikutnya — batas eksklusif, deterministik |
| TC-SHP-03 | Alamat di luar seluruh zona vendor | Opsi in-house **tidak ditampilkan** |
| TC-SHP-04 | Vendor membuat zona tumpang tindih | **Ditolak database** (exclusion constraint) |
| TC-SHP-05 | Vendor mengubah tarif setelah order dibuat | Ongkir order berjalan **tidak berubah** (dibekukan) |
| TC-SHP-06 | `size_metric` berbeda (`sum_of_sides` vs `longest_side`) | Hasil berbeda sesuai setelan |
| TC-SHP-07 | Rincian ongkir tersimpan | `delivery_calc_snapshot` memuat komponen yang dapat ditelusuri |

### 4.5.6 Review

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-RVW-01 | Review dari order `completed` | Diterima |
| TC-RVW-10 | Vendor menulis review renter | Tersimpan dengan `subject_type = user`; **tidak tampil publik** |
| TC-RVW-11 | Vendor menulis review **terhadap renter** pada order yang pernah `forfeited` | **Ditolak** — hanya `subject_type = user` yang diblokir ( Opsi a) |
| **TC-RVW-13** | Renter menulis review **item/toko** pada order yang pernah `forfeited` | **Diterima** — hanya review terhadap renter yang diblokir |
| **TC-RVW-14** | Vendor konfirmasi order dari renter ber-`forfeit_rate` > 0 tanpa `risk_acknowledged` | **Ditolak** — wajib memakai "Konfirmasi dengan kesadaran risiko" (REQ-RVW-07) |
| **TC-RVW-15** | Pilihan konfirmasi sadar risiko | Tercatat di `order_status_histories` sebagai konteks bagi Admin |
| **TC-RVW-16** | Renter tanpa order `renting` | Label **"Renter Baru"**; tombol konfirmasi **biasa**; bukan 0% |
| **TC-RVW-17** | Renter 1 forfeit dari 20 order `renting` (5%), ambang 10% | Di bawah ambang → tombol **biasa** |
| **TC-RVW-18** | Renter 3 forfeit dari 20 order `renting` (15%), ambang 10% | Di atas ambang → tombol **"Konfirmasi dengan kesadaran risiko"** |
| **TC-RVW-19** | Renter ber-`forfeit_rate` 90% membuat order | **Tetap diizinkan** — ambang hanya peringatan UX, tidak pernah memblokir |
| **TC-RVW-20** | Admin mengubah ambang lewat `/admin/platform-settings` | Berlaku tanpa deploy; tercatat `updated_by_admin_id` |
| **TC-RVW-21** | Penyebut `forfeit_rate` | Hanya orderline yang **pernah** berstatus `renting`; order batal sebelum serah-terima **tidak** dihitung |
| TC-RVW-12 | Vendor B (tanpa order aktif/tertunda dari renter X) mencoba melihat rating/`forfeit_count` renter X | **Ditolak/kosong** — visibilitas terbatas vendor dengan order aktif/tertunda (REQ-RVW-06) |
| TC-RVW-02 | Review tanpa transaksi / order belum `completed` | **Ditolak** |
| TC-RVW-03 | Hanya renter yang menulis | Review **belum tampil** (`is_visible = false`) |
| TC-RVW-04 | Kedua pihak menulis | Kedua review tampil **bersamaan** |
| TC-RVW-05 | Jendela 14 hari berakhir, hanya satu menulis | Review yang ada **tetap dibuka** |
| TC-RVW-06 | Review kedua untuk subjek sama pada orderline sama | **Ditolak** (unique constraint) |
| TC-RVW-07 | Admin menyembunyikan review | Hilang dari tampilan publik; agregat dihitung ulang |
| TC-RVW-08 | Agregat `rating_avg` / `rating_count` | Cocok dengan hitungan nyata dari review yang tampil |
| TC-RVW-09 | Rating renter | **Tidak tampil publik**; hanya terlihat vendor |

### 4.5.7 Booking type tidak mengubah jalur

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-BKT-01 | Order `instant` setelah bayar | Masuk `awaitingConfirmation` — **bukan** langsung dikonfirmasi (REQ-ORD-24) |
| TC-BKT-02 | Order `standard` setelah bayar | Masuk `awaitingConfirmation` |
| TC-BKT-03 | Order `delay_24h` setelah bayar | Masuk `awaitingConfirmation` |
| TC-BKT-04 | Ketiganya | Menempuh **jalur status yang identik**; hanya ambang auto-cancel berbeda |

## 4.6 Uji Security **(C1)**

Setiap baris §2.5.9 punya test yang dapat gagal.

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC-SEC-01 | Renter A membuka detail order renter B | **403/404**, tanpa membocorkan keberadaan data |
| TC-SEC-02 | Vendor A mengonfirmasi orderline vendor B | **403** |
| TC-SEC-03 | Klien mengirim `grand_total` yang dimanipulasi | **Diabaikan** — server menghitung ulang |
| TC-SEC-04 | Klien mengirim `balance_used` melebihi saldo | Ditolak |
| TC-SEC-05 | Panggilan API langsung ke transisi tanpa hak | **403** |
| TC-SEC-06 | Webhook tanpa signature sah | Ditolak; domain tidak tersentuh |
| TC-SEC-07 | Akses langsung URL objek dokumen KYC tanpa signed URL | **Ditolak** |
| TC-SEC-08 | Signed URL kedaluwarsa | Ditolak |
| TC-SEC-09 | **Login** dengan email tidak terdaftar vs. email terdaftar + password salah | Respons **identik** (401 `INVALID_CREDENTIALS`, pesan dan waktu respons sama) — keberadaan akun tidak terungkap. Idem `POST /auth/password/forgot`: selalu **202**, apa pun emailnya |
| TC-SEC-10 | 20 percobaan login gagal berturut-turut | Rate limit aktif |
| TC-SEC-11 | Payload berisi SQL injection | Tidak berefek; query terparameterisasi |
| TC-SEC-12 | Deskripsi item berisi `<script>` | Ter-sanitasi saat render |
| TC-SEC-13 | Upload file non-gambar bernama `.jpg` | Ditolak berdasarkan MIME sesungguhnya |
| TC-SEC-14 | Route baru tanpa dekorator otorisasi | **Test arsitektur gagal** |
| TC-SEC-15 | Withdraw ke bank info milik orang lain | Ditolak |

> **Revisi TC-SEC-09 (S1, 22 Agu 2026).** Semula berbunyi "Registrasi dengan email terdaftar → respons **tidak** mengungkap bahwa email sudah ada". Itu bertabrakan langsung dengan §2.4.12, KLR-M, dan REQ-AUTH-07 yang menuntut **409** untuk email/telepon duplikat, dengan TC-TOK-09 yang menyebut dirinya "pasangan TC-SEC-09 untuk email", serta dengan `public/register.html` yang menampilkan Toast "Email sudah terdaftar" + tautan "Masuk di sini?".
>
> Keputusan: **registrasi tetap 409 dan eksplisit**; jaminan non-enumerasi dipindahkan ke dua permukaan tempat enumerasi benar-benar menguntungkan penyerang — **login** dan **lupa password**. Alasannya: pendaftar yang sah wajib diberi tahu kenapa pendaftarannya gagal, sedangkan penyerang yang menebak email lewat registrasi tetap dibatasi rate limit (5/menit) dan tidak memperoleh apa pun yang tidak bisa ia peroleh dari halaman pendaftaran mana pun. Login tanpa perlindungan itu, sebaliknya, adalah orakel enumerasi gratis tanpa batas.
>
> Pada jalur login, keseragaman mencakup **waktu respons**: akun yang tidak ada tetap dikenai satu hash Argon2id palsu, sehingga tidak ada beda waktu antara "email tidak ada" dan "password salah".

## 4.7 Uji Performa **(C2)**

| ID | Skenario | Target |
|---|---|---|
| TC-PRF-01 | Query ketersediaan, 100k reservasi | **p95 < 50 ms** |
| TC-PRF-02 | `POST /checkout` | **p95 < 500 ms** |
| TC-PRF-03 | Daftar item 20 baris | **≤ 5 query** — test penghitung query |
| TC-PRF-04 | Daftar order 20 baris dengan orderline | **≤ 5 query** |
| TC-PRF-05 | Halaman detail item | **Lighthouse ≥ 90, LCP < 2,5 s** |
| TC-PRF-06 | Transaksi checkout | **Tidak memuat panggilan HTTP eksternal** — dibuktikan dengan spy pada adapter |
| TC-PRF-07 | Endpoint daftar tanpa `limit` | Server menegakkan batas default |
| TC-PRF-08 | 50 checkout paralel | Tidak ada deadlock; p95 tetap dalam anggaran |

## 4.8 Alur E2E (Playwright)

| ID | Alur | Cakupan |
|---|---|---|
| E2E-01 | Registrasi → OTP → verifikasi email → upload KYC → admin verifikasi → siap menyewa | S1, S2 |
| E2E-02 | Buka toko → atur jam buka & hari libur → atur tarif ongkir → tambah item 4 langkah → publish → muncul di pencarian | S3, S4, S4b |
| E2E-03 | Cari → pilih tanggal (dengan peringatan hari libur) → cart → checkout → bayar → vendor konfirmasi → pickup → renting → return → inspect & finish → review | S5–S13b |
| E2E-04 | Checkout dengan **in-house delivery** → renting → renter tekan Return → **auto-complete 48 jam tanpa Inspect & Finish** | S10, S11 |
| E2E-05 | Order → reschedule perpanjang → bayar selisih → vendor konfirmasi | S8 |
| E2E-06 | Order → vendor decline → refund ke saldo → **saldo dipakai order berikutnya** | S9, S13 |
| E2E-07 | Renting → lewat tanggal → negosiasi 24 jam → renter setuju → return | S8, S11 |
| E2E-08 | Renting → return → vendor buat dispute (`origin = damage`) → renter berikutnya diberi pilihan → batal dengan refund 100% | S12 |
| **E2E-11** | Renting → lewat tanggal → negosiasi ditolak → `forfeited` (`lost_quantity` +1, notifikasi FINAL) → cron 2 hari → `dispute(origin=forfeit)` → otomatis `completed` dengan deposit ke vendor | S8, S11, S12 |
| E2E-09 | Vendor request withdrawal → admin approve → mark paid | S13, S2b |
| E2E-10 | **Panduan interaktif** diselesaikan dari awal sampai akhir | S15 |

## 4.9 Gerbang Rilis

MVP **tidak dirilis** sebelum seluruhnya terpenuhi:

| Gerbang | Kriteria |
|---|---|
| **G1 — Anti-double-booking** | TC-CON-01 s/d 04 lulus, **diulang 20× tanpa kegagalan** |
| **G2 — Batas tanggal** | Seluruh TC-AVL & TC-DTE lulus |
| **G3 — Konsistensi stok** | TC-STK-08: 100 siklus mengembalikan `outstanding_quantity` tepat ke 0 |
| **G4 — Auto-cancel** | Sembilan sel matriks §1.2.16 lulus, termasuk pasangan pembeda TC-CRN-02a/03a |
| **G5 — Kebenaran uang** | TC-FIN-* dan TC-DEP-* lulus; rekonsiliasi ledger bersih |
| **G6 — Alur baru** | TC-HOL, TC-OVD, TC-QUE, TC-SHP, TC-RVW, TC-BKT lulus |
| **G7 — Security (C1)** | Seluruh TC-SEC lulus; gerbang CI keamanan hijau; tidak ada secret di repo |
| **G8 — Performa (C2)** | Seluruh TC-PRF memenuhi angka target |
| **G9 — Idempotensi** | TC-WHK dan TC-CRN-11/12 lulus |
| **G10 — SEO (C3)** | Lighthouse SEO ≥ 95; structured data lolos validator; sitemap & robots benar |
| **G11 — Konten (C4)** | Terms, Privacy, blog, footer terisi nyata — bukan placeholder |
| **G12 — Seeder (C9)** | `npm run seed` dari database kosong menghasilkan sistem yang dapat dijelajahi penuh |
| **G13 — Panduan (C10)** | E2E-10 lulus; orang asing menyelesaikan panduan tanpa bertanya |
| **G14 — Pemulihan** | Restore backup terbukti berhasil di lingkungan terpisah |
