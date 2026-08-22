# 7. SEEDER & PANDUAN INTERAKTIF (C9, C10)

*Bagian dari [Software Development Plan — rentme](README.md).*

## 7.1 Seeder (C9)

### 7.1.1 Tujuan

`npm run seed` atas database kosong harus menghasilkan sistem yang **langsung dapat dijelajahi penuh** — tidak ada halaman kosong, tidak ada fitur yang perlu diisi manual lebih dulu.

Ini bukan kenyamanan pengembang. Untuk proyek portofolio, halaman kosong adalah kegagalan komunikasi: pengunjung yang membuka halaman order dan melihat "belum ada data" **tidak akan mengisi form** untuk melihat cara kerjanya — mereka akan pergi.

### 7.1.2 Cakupan data

| Domain | Data yang dibangkitkan |
|---|---|
| **Pengguna** | 1 admin super; 3 admin dengan **kombinasi izin modul berbeda** (mendemokan §1.4.4); 15 renter dengan status verifikasi beragam (unverified, pending, verified, rejected); 8 di antaranya **juga vendor** |
| **KYC** | Dokumen **sintetis bertanda air jelas**; mencakup individual & company; ada yang pending, verified, rejected beserta alasan |
| **Wilayah** | Kota & kecamatan nyata di Indonesia (data publik) |
| **Toko** | 8 toko; variasi jam buka (termasuk `is_open_24h`), **hari libur terisi**, tarif ongkir & zona berbeda; 1 toko `closed`; 1 toko featured |
| **Kategori** | 6 kategori × 3–5 subkategori; sebagian `inactive` |
| **Item** | 60+ item; **seluruh kombinasi** booking type × cancellation policy × rental unit × operator; tarif berjenjang bervariasi; foto nyata berlisensi bebas; `item_value` realistis |
| **Ketersediaan** | Reservasi tersebar sehingga kalender **terlihat hidup** — ada tanggal penuh, sebagian, dan kosong |
| **Order** | Minimal **2 order pada setiap status** dari 16 status §2.3.1 — termasuk `overdueNegotiation`, `forfeited`, dan **`dispute` pada kedua `dispute_origin`** (`damage` dan `forfeit`) |
| **Stok & kehilangan** | Beberapa item dengan `lost_quantity` > 0 agar dampaknya pada kapasitas terlihat; satu item dengan `outstanding_quantity` **dan** `lost_quantity` sama-sama > 0 untuk menunjukkan keduanya terpisah |
| **Reputasi** | Renter dengan `forfeit_rate` di bawah ambang, di atas ambang, dan **tanpa order `renting`** (label "Renter Baru") — agar ketiga varian tombol konfirmasi vendor dapat didemokan |
| **Riwayat** | `order_status_histories` yang koheren dengan stempel waktu masuk akal |
| **Keuangan** | `ledger_entries` konsisten; saldo renter & vendor bukan nol; withdrawal pada berbagai status |
| **Dispute** | Beberapa dispute pada tahap berbeda, dengan pesan & lampiran |
| **Review** | Review dua arah; sebagian sudah terbuka, sebagian **masih dalam jendela double-blind** |
| **Notifikasi** | `notification_deliveries` terisi, termasuk **WA mock** agar §7.2 dapat menampilkannya |

### 7.1.3 Aturan seeder

| Aturan | Alasan |
|---|---|
| **Deterministik** — seed acak tetap (mis. `faker.seed(42)`) | Screenshot dan e2e test tidak berubah setiap kali dijalankan |
| **Idempoten** — dapat dijalankan ulang | `npm run seed:reset` membersihkan lalu mengisi ulang |
| **Melewati jalur domain yang sama**, bukan `INSERT` mentah | Seeder yang menulis langsung ke tabel akan menghasilkan **state yang mustahil dicapai lewat aplikasi** — mis. order `renting` tanpa reservasi `active`. Data seperti itu menyembunyikan bug dan merusak demo |
| **Tanggal relatif terhadap hari ini** | Order "berakhir besok" harus tetap besok, kapan pun seeder dijalankan |
| **Seluruhnya sintetis** | — tidak ada data client, tidak ada data pribadi nyata |
| **Kredensial demo terdokumentasi** | Ditampilkan di panduan §7.2 agar pengunjung dapat langsung masuk |

> Aturan ketiga adalah yang paling sering dilanggar dan paling mahal akibatnya. Seeder yang menyuntik baris langsung akan menghasilkan demo yang tampak benar tetapi tidak konsisten secara internal — dan ketidakkonsistenan itu baru terlihat ketika seseorang mengklik tombol yang seharusnya tidak tersedia.

### 7.1.4 Akun demo

| Peran | Email | Untuk mendemokan |
|---|---|---|
| Renter | `renter@rentme.demo` | Menyewa, saldo, review, dispute |
| Renter + Vendor | `vendor@rentme.demo` | **Satu akun dua peran** |
| Vendor sibuk | `toko@rentme.demo` | Banyak order masuk pada berbagai status |
| Admin penuh | `admin@rentme.demo` | Seluruh modul CMS |
| Admin terbatas | `admin-kyc@rentme.demo` | **Hanya modul ID Verification** — mendemokan izin per modul |

## 7.2 Panduan Interaktif (C10)

### 7.2.1 Kenapa ini fitur, bukan dokumentasi

Sasarannya adalah pengunjung yang **tidak akan membaca README** dan hanya punya beberapa menit: recruiter, engineer lain, atau siapa pun yang membuka tautan. Panduan ini harus membuat mereka memahami cara kerja sistem **sambil menggunakannya**.

Pendekatannya mewarisi sikap dari muhroyhan.my.id: **elemen interaktif yang menjelaskan, bukan menghias** (§6.1.1).

### 7.2.2 Struktur — di `/panduan`

| Bagian | Isi | Bentuk |
|---|---|---|
| **1. Apa ini** | rentme adalah replika desain fungsional marketplace rental. **Pernyataan jelas bahwa pembayaran memakai sandbox** | Teks singkat + kartu ringkasan teknologi |
| **2. Coba sebagai siapa** | Pilih peran: Renter · Vendor · Admin. Menekan tombol **langsung masuk** dengan akun demo | Tiga kartu, satu klik |
| **3. Alur sewa** | Tur berpandu: pilih item → tanggal → checkout → bayar (sandbox) → konfirmasi vendor → renting → return | **Tur bertahap** dengan sorotan pada elemen nyata di aplikasi |
| **4. Yang membuatnya sulit** | Tiga hal yang menjelaskan kompleksitas sesungguhnya: **anti-double-booking**, **state machine 16 status**, **ledger keuangan** | Bagian interaktif — lihat §7.2.3 |
| **5. Lihat sendiri** | Tautan ke Swagger, ERD, repositori, dan **dokumen ini** | Daftar tautan |
| **6. Simulasi** | Daftar bagian yang disimulasikan (WA, asuransi, Dukcapil, OTP) beserta alasannya | Tabel jujur |

### 7.2.3 Tiga demo interaktif — inti dari panduan

Ini yang membedakan panduan dari sekadar tur produk. Masing-masing mendemokan satu keputusan teknis yang sulit, dengan cara yang **dapat dicoba langsung**.

**Demo A — Anti-double-booking**
Pengunjung menekan satu tombol yang mengirim **20 permintaan checkout paralel** untuk item dengan stok 1. Hasilnya ditampilkan langsung: **1 berhasil, 19 ditolak**, lengkap dengan waktu respons masing-masing.
> Ini menjelaskan §2.5.1 dalam lima detik, dengan cara yang tidak bisa dilakukan paragraf mana pun. Ia juga membuktikan bahwa jaminannya **nyata**, bukan klaim.

**Demo B — State machine order**
Diagram 16 status yang **dapat diklik**. Memilih status menampilkan: siapa yang boleh memicu transisi keluar, apa efek sampingnya, dan requirement mana yang mendasarinya. Pengunjung dapat menjalankan order demo maju satu langkah dan melihat riwayat status bertambah.
> Menjelaskan §2.3 tanpa memaksa siapa pun membaca tabel transisi.

**Demo C — Ledger keuangan**
Satu order ditampilkan bersama **seluruh entri ledger** yang dihasilkannya: fee platform, deposit ditahan, dana vendor, pelepasan deposit. Pengunjung dapat memicu pembatalan dan melihat entri penyeimbang muncul, dengan saldo tetap konsisten.
> Menjelaskan §2.2.6 dan mengapa ledger append-only lebih benar daripada kolom saldo.

### 7.2.4 Aturan pelaksanaan

| Aturan | Alasan |
|---|---|
| Dapat diselesaikan dalam **< 5 menit** | Batas perhatian pengunjung yang realistis |
| **Tidak butuh registrasi** | Satu klik untuk masuk sebagai akun demo |
| Dapat dilewati kapan saja | Tur yang memaksa akan ditinggalkan |
| Bekerja di perangkat mobile | Sebagian besar tautan dibuka dari ponsel |
| Demo A dibatasi rate-limit | Mencegah panduan menjadi alat uji beban tak sengaja |
| **Menyatakan yang disimulasikan** | Kejujuran soal batas sistem lebih meyakinkan daripada menyembunyikannya |
| Diuji sebagai **E2E-10** | Panduan yang rusak lebih buruk daripada tidak ada panduan |

> Aturan terakhir bukan formalitas. Panduan interaktif menyentuh banyak bagian sistem sekaligus, sehingga ia adalah bagian yang **paling mudah rusak diam-diam** ketika modul lain berubah. Menjadikannya test e2e memastikan kerusakan itu tertangkap CI, bukan oleh pengunjung.
