# Prototipe Visual — rentme

*Status: 42/42 halaman berstatus "prototipekan penuh" di [PAGE-LIST.md](PAGE-LIST.md) sudah dibuat sebagai HTML/CSS statis. **Seluruh 29 temuan audit sudah diterapkan** — 18 dari putaran 1, dua koreksi atasnya, dan 11 dari putaran 2 (AUD-19 s.d. AUD-29); lihat [AUDIT-FINDINGS.md](prototypes/AUDIT-FINDINGS.md). Ini adalah prototipe untuk validasi visual, bukan komponen produksi — dirujuk saat sprint frontend (S0 dst.) dieksekusi, bukan dipakai langsung sebagai kode aplikasi.*

## Cara membuka

Buka file `.html` mana pun langsung di browser — tidak ada build step, tidak ada dependency Node. Mulai dari [prototypes/public/homepage.html](prototypes/public/homepage.html) atau [prototypes/public/panduan.html](prototypes/public/panduan.html) untuk melompat ke tiap peran lewat tautan "Coba sebagai siapa".

Satu-satunya panggilan jaringan adalah Google Fonts (Inter + JetBrains Mono, sesuai §6.2.2) — selebihnya sepenuhnya offline.

## Struktur folder

```
docs/design/
├── PAGE-LIST.md          — daftar cakupan halaman (sumber kebenaran scope)
├── README.md             — dokumen ini
└── prototypes/
    ├── AUDIT-FINDINGS.md — 29 temuan audit + 2 koreksi, semua ✅ diterapkan (putaran 1 §D · putaran 2 §G)
    ├── assets/
    │   ├── tokens.css      — §6.2 apa adanya + blok PELENGKAP (token baru)
    │   └── components.css  — §6.2.4 + shell, pola bersama, responsive
    ├── public/    (12 halaman)
    ├── renter/    (13 halaman)
    ├── vendor/    (11 halaman)
    └── admin/     (6 halaman)
```

---

## Tiga kerangka bernama (shell)

Setiap halaman memakai **tepat satu** shell. Ini keputusan yang tercatat, bukan kebetulan.

| Shell | Dipakai di | Isi navigasi |
|---|---|---|
| **`shell-public`** | 16 halaman publik | Header penuh **atau** ramping (lihat di bawah) + footer 4 kolom |
| **`shell-app`** | 27 halaman renter/vendor/admin + `cart` | Sidebar kanonik + `app-topbar` ber-`<h1>` |
| **`shell-focus`** | `renter/checkout.html` saja | **Dua** jalan keluar yang disengaja: (1) *kontekstual* — "Kembali ke Keranjang", langkah sebelumnya; (2) *logo sebagai jalan pulang universal*. Tanpa ikon keranjang, lonceng, menu, sidebar, atau footer |

**Header publik punya dua varian:**

| Varian | Halaman | Search |
|---|---|---|
| **Penuh** | homepage, item-list, item-detail, store-detail | Search bar dominan + filter lokasi |
| **Ramping** | terms, faq, blog-index, blog-article, panduan | Ikon search yang membuka **`SearchOverlay`** — tidak dihilangkan |

**Kriteria (dipertajam pada koreksi 21 Agu 2026):** yang menentukan bukan ada/tidaknya data sewa di halaman, melainkan **dapat/tidaknya data itu ditelusuri**.

- **Penuh** — halaman menampilkan **inventaris** yang dapat dicari, difilter wilayah, dan dipesan. Di sinilah search dominan berguna.
- **Ramping** — halaman baca. Data sewa boleh muncul selama ia **spesimen bernilai tetap** (contoh order, tabel ledger, kutipan status), karena spesimen tidak dapat dicari atau dipesan.

`panduan.html` diputuskan **ramping** dengan kriteria ini: order demo `#RM-20260814-0032` dan tabel ledger di dalamnya adalah spesimen mekanisme — sekelas dengan contoh order yang dikutip `blog-article.html` — bukan inventaris. Dua alasan pendukung: halaman itu tur linear 5 menit (C10) yang search dominannya akan bersaing dengan CTA "Masuk sebagai …" miliknya sendiri, dan lebar baca 72ch (§6.2.2) berlaku di sana seperti di halaman baca lain.

Kedua varian membawa keranjang & lonceng ber-badge, jadi search tidak pernah hilang — hanya tidak selalu mendominasi.

> `checkout.html` hanya dicapai dari tombol checkout di `cart.html`, bukan URL langsung. Ia juga **satu-satunya** halaman yang tidak mendapat sticky CTA mobile.

### Penjaga keluar (`#exit-guard`) — AUD-25

Dua jalan keluar tetap ada, tetapi **tidak diam-diam**. Selama pembayaran belum selesai, jalan keluar mana pun — logo, tombol kembali, menu sidebar, tautan apa pun di halaman — memunculkan konfirmasi lebih dulu:

| Halaman | Shell | Yang dijaga | Yang dikecualikan |
|---|---|---|---|
| `renter/checkout.html` | `shell-focus` | "Kembali ke Keranjang", logo, tautan Terms | CTA bayar (`data-allow-exit`), skip-link |
| `renter/reschedule.html` | **`shell-app`** | seluruh 12 menu sidebar + logo | CTA "Bayar Selisih" |

`reschedule.html` sengaja **tetap `shell-app`**, bukan `shell-focus`: membayar selisih adalah lanjutan pengelolaan order yang sudah ada, bukan alur checkout baru, sehingga sidebar renter tetap bermakna. Yang dipinjam dari checkout bukan shell-nya melainkan penjaganya.

Mekanismenya satu: penangan `onclick` di pembungkus shell menangkap klik tautan, dan dialognya memakai atribut `hidden` yang sama dengan modal konfirmasi dan `SearchOverlay`.

---

## Kamus Status — sumber tunggal (AUD-CON-01 · AUD-22 · AUD-23)

Kamus **tidak** diorganisasi menurut keluarga badge, melainkan menurut **mesin status**. Ini koreksi AUD-23: versi sebelumnya hanya mengikat keluarga `.badge-*`, sehingga status yang AUD-CMP-01 pindahkan ke `.badge-attr` lepas dari kendali dan `pendingVerification` kembali punya lima varian label.

Tiap baris punya tiga kolom yang mengikat:

- **Label netral** — dipakai di CMS, email, daftar, dan setiap rujukan lintas-aktor.
- **Label aktor** — hanya pada permukaan aktor yang harus bertindak. Bila kosong, pakai label netral.
- **Kelas badge** — **tunggal per status**, berlaku untuk label netral *dan* label aktornya. Ini koreksi AUD-22: kamus lama mengizinkan dua label, dan celah itu terbaca sebagai izin untuk dua warna juga.

**Tiga aturan penulisan** berlaku di seluruh tabel: bahasa Indonesia (kecuali istilah domain yang memang dipakai apa adanya — *Instant Booking*, *Immediate 14 Days*); **tanpa prefiks di dalam badge** (bukan "Identitas: Pending" melainkan konteks di luar badge + badge "Menunggu Tinjauan Admin"); dan kapitalisasi Judul Setiap Kata.

### Mesin 1 — Order (16 status) · keluarga `.badge-*`

| Status internal | Label netral | Label renter | Label vendor | Kelas badge | Tahap |
|---|---|---|---|---|---|
| `awaitingPayment` | Menunggu Pembayaran | — | — | `badge-menunggu` | 1 |
| `pendingVerification` | Menunggu Verifikasi Identitas | — | — | `badge-menunggu` | 1 |
| `awaitingConfirmation` | Menunggu Konfirmasi Vendor | — | **Menunggu Konfirmasimu** | `badge-menunggu` | 2 |
| `rescheduled` | Reschedule Disetujui | — | — | `badge-berjalan` | 2 |
| `awaitingReschedulePayment` | Menunggu Pembayaran Reschedule | — | — | `badge-menunggu` | 2 |
| `waitingForPickup` | Menunggu Diambil | **Siap Kamu Ambil** | — | `badge-menunggu` | 3 |
| `waitingForDelivery` | Menunggu Pengiriman | — | **Menunggu Kamu Kirim** | `badge-menunggu` | 3 |
| `outForDelivery` | Dalam Pengiriman | — | — | `badge-berjalan` | 3 |
| `renting` | Sedang Disewa | — | — | `badge-berjalan` | 4 |
| `overdueNegotiation` | Negosiasi Keterlambatan | — | — | `badge-perhatian` | 4 |
| `forfeited` | Wanprestasi | — | — | `badge-perhatian` | 4 |
| `dispute` | Dispute | — | — | `badge-perhatian` | 4 |
| `returned` | Menunggu Inspeksi | — | **Menunggu Inspeksimu** | `badge-perhatian` | 4 |
| `completed` | Selesai | — | — | `badge-selesai` | 5 |
| `declined` | Ditolak Vendor | — | — | `badge-negatif` | keluar jalur |
| `cancelled` | Dibatalkan | — | — | `badge-negatif` | keluar jalur |

Dua kelas badge berubah saat kamus digabung, dan alasannya perlu dicatat:

- **`returned` : `badge-selesai` → `badge-perhatian`.** Hijau pada status yang menurut definisinya belum selesai — barang kembali tetapi belum diinspeksi, deposit masih ditahan — membuat renter menyimpulkan urusannya beres sementara vendor melihat pekerjaan yang menunggu.
- **`forfeited` : `badge-negatif` → `badge-perhatian`.** Kelompok kelima §6.2.1 adalah *Berakhir negatif*; wanprestasi tidak **mengakhiri** order, ia menahannya di tahap 4 lalu berlanjut ke penyelesaian. Yang berakhir negatif hanya `declined` dan `cancelled`.

### Mesin 2 — Verifikasi (KYC pengguna & toko) · keluarga `.badge-attr`

| Status internal | Label netral | Kelas badge |
|---|---|---|
| `unverified` | Belum Diverifikasi | `badge-attr` |
| `pendingReview` | Menunggu Tinjauan Admin | `badge-attr` |
| `verified` | Terverifikasi | `badge-attr badge-attr-ok` |
| `rejected` | Ditolak | `badge-attr badge-attr-alert` |

Sebelumnya `pendingReview` ditulis lima cara: "Identitas: Pending" · "Status: Menunggu Tinjauan Admin" · "Menunggu tinjauan Admin" · "Menunggu Tinjauan" · "Menunggu Review Admin". Tanda centang `✓` juga dilepas dari label `verified` — ia ditulis dua cara (`✓` mentah dan `&#10003;`) dan tidak menambah apa pun di atas `badge-attr-ok`.

### Mesin 3 — Withdrawal · keluarga `.badge-attr`

| Status internal | Label netral | Kelas badge |
|---|---|---|
| `requested` | Menunggu Persetujuan | `badge-attr` |
| `approved` | Disetujui | `badge-attr badge-attr-strong` |
| `paid` | Dana Dikirim | `badge-attr badge-attr-ok` |
| `rejected` | Ditolak | `badge-attr badge-attr-alert` |

### Mesin 4 — Dispute · keluarga `.badge-attr`

| Status internal | Label netral | Kelas badge |
|---|---|---|
| `open` | Terbuka | `badge-attr badge-attr-alert` |
| `inReview` | Sedang Ditinjau | `badge-attr badge-attr-strong` |
| `closed` | Ditutup | `badge-attr` |

### Mesin 5 — Publikasi item · keluarga `.badge-attr`

| Status internal | Label netral | Kelas badge |
|---|---|---|
| `draft` | Draf | `badge-attr` |
| `pendingReview` | Menunggu Tinjauan Admin | `badge-attr` |
| `published` | Tayang | `badge-attr badge-attr-ok` |
| `blocked` | Tidak Dapat Tayang | `badge-attr badge-attr-alert` |

### Di luar kamus

`badge-attr` juga dipakai untuk **atribut**, bukan status: booking type (*Instant Booking*, *Standard Booking*, *24 Jam Setelah Booking*), cancellation policy (*Immediate 14 Days*, *Immediate 7 Days*, *Last Minute*, *No Cancellation*), penanda alamat *Utama*, penanda *Hari ini*, dan tabel kejujuran simulasi di `panduan.html` (*Stub*, *Mock tercatat*, *Adapter no-op*, *Sandbox nyata*). Semuanya istilah domain yang ditetapkan di [PAGE-LIST.md](PAGE-LIST.md), bukan mesin status — jadi tidak diterjemahkan dan tidak masuk kamus. Pembedanya: **mesin status punya transisi; atribut tidak.**

---

## Peta Aksi → Toast — sumber tunggal (AUD-20)

Sejajar dengan Kamus Status: satu tabel, tidak ada judul Toast yang boleh diciptakan di luarnya. Sebelumnya **28 dari 42** halaman memakai judul yang sama — "Perubahan tersimpan" — termasuk di halaman baca dan pada aksi tolak/ajukan/hapus. Kini **0**.

**Tiga aturan mengikat.**

1. **Setiap Toast punya pemicu.** Toast dipasang `hidden` dan dimunculkan oleh tombol aksinya. Toast yang selalu tampil sejak halaman dimuat tidak pernah diumumkan `aria-live` — jadi yang lama bukan hanya keliru isinya, wiring-nya juga salah.
2. **Halaman tanpa aksi tulis tidak punya Toast aksi.** Cakupan bukan ukuran keberhasilan (lihat §H AUDIT-FINDINGS). Enam halaman daftar/baca kehilangan Toast-nya: `admin/order-list`, `renter/order-list`, `vendor/order-list`, `vendor/item-list`, `vendor/dispute-list`, `vendor/item-calendar`, plus empat halaman konten publik yang hanya menyimpan Toast lonceng Fase 2.
3. **Judul menamai hasil, bukan mekanisme.** "Dispute diajukan", bukan "Tersimpan".

### Toast sistem (tanpa aksi pengguna)

| Halaman | Pemicu | Jenis | Judul |
|---|---|---|---|
| `public/login.html` | tiba di halaman setelah sesi habis | `warning` | Sesi berakhir |
| seluruh header publik | ikon lonceng | `warning` | Notifikasi *(Fase 2)* |

### Toast respons aksi

| Aksi (tombol) | Halaman | Jenis | Judul | Isi |
|---|---|---|---|---|
| Simpan (admin baru) | `admin/admin-users` | `success` | Admin ditambahkan | peran + undangan email |
| — gagal | idem | `danger` | Email sudah dipakai | alamat sudah terdaftar |
| Jalankan Ulang | `admin/dashboard` | `success` | Job dijalankan ulang | masuk antrean BullMQ |
| ✓ Verifikasi | `admin/id-verification-detail` | `success` | Identitas disetujui | order tertahan dilanjutkan |
| ✕ Tolak | idem | `danger` | Identitas ditolak | alasan dikirim ke penyewa |
| Terapkan Override | `admin/order-detail` | `warning` | Override diterapkan | tercatat permanen (REQ-ORD-19) |
| Ya, Setujui *(modal)* | `admin/withdrawal` | `success` | Penarikan disetujui | tidak dapat dibatalkan |
| Tandai Dana Dikirim | idem | `success` | Ditandai Dana Dikirim | maks. 2×24 jam (REQ-FIN-08) |
| Cari / ubah wilayah | `homepage`, `store-detail` | `success` | Wilayah diperbarui | REQ-SRC-01 |
| Tambah ke Keranjang | `item-detail` | `success` | Ditambahkan ke keranjang | item + tanggal + unit |
| — gagal | idem | `danger` | Tanggal tidak lagi tersedia | unit terakhir baru dipesan |
| Hapus Filter Wilayah | `item-list` | `success` | Filter diperbarui | hasil mencakup seluruh kota |
| Lanjutkan ke verifikasi | `register` | `danger` | Email sudah terdaftar | masuk atau pakai email lain |
| Kirim ulang kode | `verify-phone-otp` | `success` | Kode terkirim | berlaku 5 menit |
| — gagal | idem | `danger` | Kode salah | tidak cocok / kedaluwarsa |
| Kirim 20 checkout paralel | `panduan` | `success` | Demo dijalankan | 1 × 201, 19 × 409 |
| Simpan alamat | `renter/addresses` | `success` | Alamat disimpan | disimpan sebagai utama |
| Hapus alamat | idem | `success` | Alamat dihapus | *(tanpa konfirmasi — dapat dibuat ulang)* |
| Lunasi tunggakan | `renter/balance` | `success` | Tunggakan dilunasi | penarikan terbuka kembali |
| Ubah kuantitas | `renter/cart` | `success` | Keranjang diperbarui | total dihitung ulang |
| Hapus item | idem | `success` | Item dihapus | *(tanpa konfirmasi)* |
| Ganti alamat | `renter/checkout` | `success` | Alamat diperbarui | ongkir dihitung ulang |
| — bayar gagal | idem | `danger` | Pembayaran gagal | Xendit menolak, saldo tak berubah |
| Kirim Laporan | `renter/dispute-create` | `success` | Dispute diajukan | vendor 2×24 jam |
| Kirim Balasan | `renter/dispute-detail` | `success` | Balasan terkirim | tercatat di kronologi |
| Kirim untuk verifikasi | `renter/identification` | `success` | Dokumen terkirim | maks. 1×24 jam |
| — gagal | idem | `danger` | Berkas ditolak sistem | ukuran/format |
| Batalkan Order | `renter/order-detail` | `warning` | Order dibatalkan | refund sesuai policy |
| Konfirmasi Barang Diterima | idem | `success` | Penerimaan dikonfirmasi | masa sewa berjalan |
| Simpan Perubahan | `renter/profile` | `success` | Profil disimpan | email & telepon tak berubah |
| Batalkan Pengajuan | `renter/reschedule` | `warning` | Pengajuan reschedule dibatalkan | tanggal lama berlaku |
| Kirim Review | `renter/review-form` | `success` | Ulasan terkirim | tayang setelah moderasi |
| Ajukan Penarikan | `renter/withdrawal` | `success` | Penarikan diajukan | masuk antrean Admin |
| — gagal | idem | `danger` | Penarikan tidak dapat diajukan | saldo ≤ Rp0 (REQ-FIN-18) |
| Simpan Pengaturan | `vendor/delivery-settings` | `success` | Pengaturan pengiriman disimpan | order berjalan pakai tarif beku |
| Ya, Hapus *(modal)* | idem | `success` | Zona ongkir dihapus | penyewa di zona itu kehilangan opsi antar |
| Lanjut → | `vendor/item-wizard` | `success` | Draf item tersimpan | langkah 1 dari 4 |
| Terbitkan Item | idem | `success` | Item tayang | tampil di katalog |
| Konfirmasi dengan Kesadaran Risiko | `vendor/order-detail` | `success` | Order dikonfirmasi | pindah ke Menunggu Kamu Kirim |
| Tolak Order | idem | `danger` | Order ditolak | cancel counter +1 (REQ-CNL-04) |
| Simpan / Akui Unit Hilang | `vendor/stock-management` | `success` | Stok diperbarui | kalender dihitung ulang |
| — gagal | idem | `danger` | Stok tidak dapat dikurangi | di bawah pemakaian puncak |
| Buka Toko | `vendor/store-create` | `danger` | Belum dapat membuka toko | KYC harus Terverifikasi |
| + Tambah | `vendor/store-holidays` | `success` | Hari libur ditambahkan | peringatan, bukan blokir (REQ-ORD-26) |
| Ya, Hapus *(modal)* | idem | `success` | Hari libur dihapus | kembali jadi hari operasional |
| Simpan Jam Operasional | `vendor/store-hours` | `success` | Jam operasional disimpan | berlaku hari ini |

> **Afordans khusus prototipe.** Varian `danger` tidak punya pemicu alami di halaman statis — tidak ada tombol yang bisa "gagal". Tujuh halaman karena itu punya tombol kecil bergaris putus-putus **"Lihat contoh gagal"** (`.demo-fail`) di sebelah aksi utamanya. Ia hanya alat baca prototipe dan tidak ikut ke produksi.

---

## Dua keluarga badge (AUD-CMP-01)

Kesalahan yang diperbaiki: warna status §6.2.1 sebelumnya dipinjam untuk 7 konsep non-status, sehingga "Instant Booking" tampil hijau seperti order selesai.

| Keluarga | Kelas | Dibedakan oleh | Untuk |
|---|---|---|---|
| **Status** | `.badge` + `.badge-menunggu/-berjalan/-perhatian/-selesai/-negatif` | **Warna** + titik | **Hanya** status order §6.2.1 |
| **Atribut** | `.badge-attr` (+ `-strong` / `-ok` / `-alert`) | **Bentuk** — outline tipis, tanpa titik, latar transparan | Booking type, cancellation policy, penanda "Utama"/"Hari ini" — **dan** mesin status non-order (verifikasi, withdrawal, dispute, publikasi) |

Penegasan di keluarga atribut mengubah **garis**, bukan meminjam warna status.

> **Batas jangkauan yang perlu dinyatakan** (pelajaran AUD-23). Keluarga badge menentukan **bentuk**; ia tidak menentukan apakah sesuatu punya label kanonik. Empat mesin status memakai `.badge-attr` **dan tetap terikat Kamus Status** — karena kamus diorganisasi menurut mesin status, bukan menurut keluarga badge. Pembedanya: *mesin status punya transisi, atribut tidak.* Sebelum aturan ini ditulis, memindahkan badge ke keluarga lain diam-diam melepaskannya dari kamus.

---

## Daftar 42 halaman

### Public — 12 halaman
| Halaman | File | Header |
|---|---|---|
| Beranda | [public/homepage.html](prototypes/public/homepage.html) | Penuh |
| Daftar item | [public/item-list.html](prototypes/public/item-list.html) | Penuh |
| Detail item | [public/item-detail.html](prototypes/public/item-detail.html) | Penuh |
| Detail toko | [public/store-detail.html](prototypes/public/store-detail.html) | Penuh |
| Masuk | [public/login.html](prototypes/public/login.html) | — (kartu auth) |
| Daftar akun | [public/register.html](prototypes/public/register.html) | — (kartu auth) |
| Verifikasi OTP telepon | [public/verify-phone-otp.html](prototypes/public/verify-phone-otp.html) | — (kartu auth) |
| Terms of Use | [public/terms.html](prototypes/public/terms.html) | Ramping |
| FAQ | [public/faq.html](prototypes/public/faq.html) | Ramping |
| Blog — daftar | [public/blog-index.html](prototypes/public/blog-index.html) | Ramping |
| Blog — artikel | [public/blog-article.html](prototypes/public/blog-article.html) | Ramping |
| Panduan interaktif | [public/panduan.html](prototypes/public/panduan.html) | Ramping |

### Renter — 13 halaman
| Halaman | File | Catatan |
|---|---|---|
| Profil | [renter/profile.html](prototypes/renter/profile.html) | PII tersamar + "Ubah" (pola Shopee) |
| Alamat | [renter/addresses.html](prototypes/renter/addresses.html) | — |
| Identitas (KYC) | [renter/identification.html](prototypes/renter/identification.html) | — |
| Keranjang | [renter/cart.html](prototypes/renter/cart.html) | `shell-app` · qty stepper · empty + skeleton |
| Checkout | [renter/checkout.html](prototypes/renter/checkout.html) | **`shell-focus`** · `#exit-guard` |
| Order Saya | [renter/order-list.html](prototypes/renter/order-list.html) | Tab berfungsi 6/3/1/2 · empty + skeleton |
| Detail order | [renter/order-detail.html](prototypes/renter/order-detail.html) | OrderStepper **reaktif** · 16 status |
| Reschedule | [renter/reschedule.html](prototypes/renter/reschedule.html) | `shell-app` + `#exit-guard` |
| Saldo Saya | [renter/balance.html](prototypes/renter/balance.html) | Ledger = tabel (pengecualian numerik) |
| Penarikan | [renter/withdrawal.html](prototypes/renter/withdrawal.html) | — |
| Buat laporan dispute | [renter/dispute-create.html](prototypes/renter/dispute-create.html) | — |
| Detail dispute | [renter/dispute-detail.html](prototypes/renter/dispute-detail.html) | — |
| Tulis review | [renter/review-form.html](prototypes/renter/review-form.html) | — |

### Vendor — 11 halaman
| Halaman | File | Catatan |
|---|---|---|
| Buka toko | [vendor/store-create.html](prototypes/vendor/store-create.html) | Sidebar **renter** (belum punya toko) |
| Jam operasional | [vendor/store-hours.html](prototypes/vendor/store-hours.html) | — |
| Hari libur | [vendor/store-holidays.html](prototypes/vendor/store-holidays.html) | 3 modal konfirmasi hapus |
| Pengaturan ongkir | [vendor/delivery-settings.html](prototypes/vendor/delivery-settings.html) | 3 modal konfirmasi hapus |
| Item toko | [vendor/item-list.html](prototypes/vendor/item-list.html) | Empty state |
| Wizard item (4 langkah) | [vendor/item-wizard.html](prototypes/vendor/item-wizard.html) | — |
| Manajemen stok | [vendor/stock-management.html](prototypes/vendor/stock-management.html) | — |
| Kalender stok | [vendor/item-calendar.html](prototypes/vendor/item-calendar.html) | — |
| Order masuk | [vendor/order-list.html](prototypes/vendor/order-list.html) | Tab berfungsi 4/2/1/1 · label aktor |
| Detail order | [vendor/order-detail.html](prototypes/vendor/order-detail.html) | OrderStepper **reaktif** · label aktor |
| Resolution Center | [vendor/dispute-list.html](prototypes/vendor/dispute-list.html) | Tab komponen · empty state |

### Admin (CMS) — 6 halaman
| Halaman | File | Catatan |
|---|---|---|
| Dashboard | [admin/dashboard.html](prototypes/admin/dashboard.html) | Shell CMS |
| Order Management | [admin/order-list.html](prototypes/admin/order-list.html) | Tabel · empty state |
| Detail order + override | [admin/order-detail.html](prototypes/admin/order-detail.html) | OrderStepper **statis** (tanpa state-switcher) · audit override |
| ID Verification | [admin/id-verification-detail.html](prototypes/admin/id-verification-detail.html) | — |
| Withdrawal | [admin/withdrawal.html](prototypes/admin/withdrawal.html) | **Satu** menu sidebar · tab User/Vendor 2/2 · modal konfirmasi · empty state |
| Admin Access Control | [admin/admin-users.html](prototypes/admin/admin-users.html) | Matriks izin · empty state |

**24 halaman berstatus "skip"** di PAGE-LIST.md sengaja tidak dibuat — polanya sudah terwakili. Lihat kolom **Delta** di [PAGE-LIST.md §C](PAGE-LIST.md#c-daftar-halaman-per-aktor).

---

## Token §6.2 — dipakai di mana

Seluruh nilai berasal dari `assets/tokens.css`. **§6.2 dilengkapi, tidak direvisi** — tidak ada satu pun nilai dokumen yang diubah; blok `PELENGKAP` menambah token untuk kebutuhan yang §6.2 belum cakup.

### Token §6.2 apa adanya

| Token | Nilai | Dipakai paling menonjol di |
|---|---|---|
| `--color-primary` `#2563EB` | Aksi utama, tautan | Tombol bayar, harga di kartu item, badge status "Berjalan", tab aktif, sidebar aktif |
| `--color-warning` `#D97706` | Peringatan hari libur, overdue | Peringatan libur di item-detail & cart, badge "Negosiasi Keterlambatan", **tahap 4 OrderStepper** |
| `--color-danger` `#DC2626` | Batal, dispute, kesalahan | Decline/Reject, badge "Wanprestasi", panel override admin, **badge hitung** keranjang/lonceng |
| `--color-success` `#059669` | Berhasil, selesai | Badge "Selesai", `.badge-attr-ok`, entri ledger positif, tahap OrderStepper terlampaui |
| `--color-info` `#0891B2` | Netral, menunggu | Badge kelompok "Menunggu" |
| Pemetaan 5 kelompok status | §6.2.1 | `.badge-menunggu/-berjalan/-perhatian/-selesai/-negatif` — **kini hanya untuk status order** |
| `Inter` | Judul & isi | Seluruh halaman |
| `JetBrains Mono` | Angka & kode | `.mono`/`.money`/`.order-id` — nominal, ledger, `.qty-val`, `.tab-count`, badge hitung |
| `--text-xs` … `--text-4xl` | 12–36px | Skala `h1`–`h6` + kelas `.h1`–`.h6`. **Tidak ada lagi `font-size` di luar skala** |
| `--space-1` … `--space-8` | 4–64px | Seluruh padding/margin/gap |
| `--radius-sm/md/lg` | 6/10/16px | Tombol & input · kartu & modal · hero |
| `--shadow-sm` / `--shadow-md` | 2 tingkat | `.card-clickable` & `.list-row:hover` · `.modal` & drawer |
| `--measure` 72ch | Lebar baca | terms, blog-article |

### Token PELENGKAP (baru)

| Token | Kenapa perlu | Dipakai di |
|---|---|---|
| `--color-surface-inverse` `#111827` | §6.2.1 tidak menyediakan warna permukaan gelap; sidebar dibangun setelah palet ditetapkan | Latar `.app-sidebar` |
| `--color-surface-inverse-raised` `#1F2937` | Hover di atas permukaan gelap | `.app-sidebar nav a:hover` |
| `--color-border-inverse` `#2A3441` | Sebelumnya hardcoded **27×** | Pemisah sidebar, `.sidebar-sep` |
| `--color-fg-inverse` / `-muted` / `-subtle` | Teks di atas gelap; `#8B95A6` sebelumnya hardcoded 6× | Menu sidebar, judul kelompok, tag CMS |
| `--color-accent-inverse` `#60A5FA` | Aksen brand agar kontras di atas gelap | `.brand .dot` di sidebar |
| `--motion-fast` 120ms · `--motion-base` 200ms · `--motion-ease` | §6.2 tidak mengatur gerak sama sekali | Seluruh transisi & animasi |
| `--display-1` 44px | Headline hero — **bukan** teks bacaan, jadi sengaja di luar skala §6.2.2 | `homepage` hero |
| `--glyph-md/lg/xl` 32/40/64px | Glyph dekoratif (emoji ikon), bukan teks. Dipisahkan agar tidak menarik skala teks ikut membesar | `empty-icon`, thumbnail, `star-input` |
| `--z-sticky/drawer/modal/toast` | Urutan tumpukan sebelumnya ditebak per halaman | Header, drawer, modal, toast |
| `--motion-slow` 1400ms · `--motion-pulse` 1000ms | **AUD-26.** `fast`/`base` mengukur seberapa cepat satu keadaan berganti; dua ini mengukur seberapa lama sebuah isyarat berlangsung — beda hal, jadi dipisah | Denyut `.skeleton`, kilat `price-flash` |
| `--color-{info,success,warning,danger}-border` + `-fg` (8 token) | **AUD-26.** §6.2.1 menyediakan `-tint` untuk latar tetapi tidak menyediakan pasangan border & teks alert; kekurangan itu sebelumnya ditambal 8 hex hardcoded | `.alert-*`, `.footer-sandbox-badge` |
| `--color-scrim` · `--color-scrim-soft` | **AUD-26.** Sebelumnya `rgba(17,24,39,…)` ditulis tiga kali — yakni `--color-fg` dalam angka | `.modal-overlay`, `.drawer-backdrop`, bayangan `.sticky-cta` |
| `--color-primary-tint-hover` · `--color-danger-hover` · `--color-skeleton-sheen` | **AUD-26.** Tiga hex terakhir yang tersisa di `components.css` | `.loc-btn:hover`, `.btn-danger:hover`, gradien skeleton |

> Seluruh gerak tunduk pada satu guard `@media (prefers-reduced-motion: reduce)` di `tokens.css`.

---

## Komponen (§6.2.4) — status pemakaian

Enam belas komponen §6.2.4 **semuanya terpakai nyata**, ditambah komponen baru dari temuan audit.

**Satu mekanisme untuk seluruh lapisan mengambang** (AUD-27): `Modal` konfirmasi, `SearchOverlay`, penjaga keluar, dan `Toast` semuanya tampil/sembunyi lewat atribut **`hidden`** — tidak ada `style="display:none"` tersisa di 42 halaman. `components.css` menegakkannya dengan `.modal-overlay[hidden], .toast-stack[hidden] { display: none; }` agar `hidden` tidak kalah oleh `display:flex`.

| Komponen | Dipakai di | Catatan |
|---|---|---|
| `Modal` | **10** dialog di 5 halaman | 6 konfirmasi hapus tak-terpulihkan · persetujuan withdrawal · Xendit · 2 penjaga keluar |
| `SearchOverlay` (baru) | 5 halaman header ramping | Dibangun di atas `.modal-overlay`; menepati janji AUD-NAV-02 |
| `Toast` | **57** toast di 36 halaman | Semuanya `hidden` + punya pemicu; 6 halaman daftar/baca sengaja tanpa toast aksi |

| Komponen | Halaman |
|---|---|
| `Toast` | **42** (bell → "Fase 2"; sisanya umpan balik create/update/delete) |
| `Badge` (2 keluarga) | 26 |
| `Alert` | 19 |
| `PriceBreakdown` | 8 |
| `EmptyState` | **10** |
| `Timeline` | 6 |
| `Tabs` | 4 (panel nyata, angka cocok isi) |
| `RatingStars` | 5 |
| `DatePicker` | 3 |
| `Table` | CMS + ledger |
| `Modal` | 3 |
| `Pagination` | 2 |
| `Skeleton` | 2 |
| `StepWizard` | 1 |
| **`OrderStepper`** (baru) | 3 |
| **`QtyStepper`** (baru) | 2 |
| **`Drawer`** (baru) | 27 (≤860px) |
| **`.sticky-cta`** (baru) | 2 (≤860px, **kecuali** `shell-focus`) |

### OrderStepper — 5 tahap tetap

`Bayar → Konfirmasi → Serah-terima → Sewa → Selesai`

| Tahap | Status yang tercakup |
|---|---|
| 1 Bayar | `awaitingPayment`, `pendingVerification` |
| 2 Konfirmasi | `awaitingConfirmation`, `rescheduled`, `awaitingReschedulePayment` |
| 3 Serah-terima | `waitingForPickup`, `waitingForDelivery`, `outForDelivery` |
| **4 Sewa** | `renting` (primary) · `overdueNegotiation`, `forfeited`, `dispute`, `returned` (warning) |
| 5 Selesai | `completed` saja |

`cancelled` & `declined` tidak menempati tahap; keduanya memakai `.stepper-offtrack`. `Timeline` tetap ada sebagai riwayat lengkap (REQ-ORD-19) — stepper meringkas posisi, timeline mencatat jejak.

**Stepper tidak punya pemetaan warnanya sendiri.** Tone tiap tahap adalah **proyeksi kolom `kelas_badge`** di Kamus Status di atas — satu sumber kebenaran, dua mekanisme CSS:

| `kelas_badge` | Tone tahap berjalan |
|---|---|
| `badge-menunggu` · `badge-berjalan` · `badge-selesai` | `.is-current` — **primary** |
| `badge-perhatian` | `.is-current-warn` — **warning** |
| `badge-negatif` | tanpa tahap; banner `.stepper-offtrack` |

Karena itu tahap 4 tidak seragam: `renting` (`badge-berjalan`) tampil primary, sementara `overdueNegotiation`, `forfeited`, `dispute`, dan `returned` (semuanya `badge-perhatian`) tampil warning. Menandai seluruh tahap 4 `warning` — seperti penerapan pertama — membuat setiap sewa yang berjalan wajar terbaca seolah bermasalah.

### Stepper reaktif (AUD-29)

Di `renter/order-detail` dan `vendor/order-detail`, stepper **ikut berganti** saat status dipilih di `state-switcher`, sehingga ia tidak lagi bertentangan dengan panel di bawahnya. Mekanismenya CSS murni:

```css
.app-content:has([id$="-renting"]:checked) .order-stepper li:nth-child(4) { … }
```

`:has()` memilih dari **atas**, jadi stepper boleh tetap di puncak halaman meski radionya berada di bawah. Selektor `[id$="-status"]` membuat satu blok melayani halaman renter (`s-renting`) dan vendor (`vs-renting`) tanpa menebak prefiks — konvensi id `<prefiks>-<status>` adalah bagian dari kontrak komponen.

`admin/order-detail` tidak punya `state-switcher`, jadi steppernya tetap statis dengan kelas `.is-done`/`.is-current-warn` di markup — selektor `:has()` tidak menemukan radio dan tidak ikut campur.

> **Dukungan browser:** `:has()` adalah CSS Selectors L4 (Chrome/Edge 105+, Safari 15.4+, Firefox 121+). Bila mesin tidak mendukungnya, stepper tetap terbaca sebagai lima tahap netral — tidak ada informasi yang hilang, hanya penandanya.

---

## Aturan render daftar (AUD-LAY-02)

| Area | Pola | Kelas |
|---|---|---|
| Renter & Vendor | Kartu-baris | `.list-row` |
| CMS (Admin) | Tabel padat | `.table` |
| **Pengecualian** | Ledger & daftar bernilai numerik → **selalu tabel**, di area mana pun | `.table` + `.mono` |

Alasan pengecualian: kolom angka perlu sejajar (§6.2.2), dan itu tidak tercapai pada kartu.

---

## Responsive — tiga ambang

**Satu keluarga kelas tata letak, dipakai semua halaman** (AUD-19). Sebelumnya 12 halaman menulis grid dua kolomnya sendiri di blok `<style>`, dan karena namanya `.layout` — bukan `.layout-rail` — tidak satu pun ikut runtuh di bawah 860px. Sekarang tidak ada lagi grid dua kolom yang didefinisikan per halaman:

| Kelas | Kolom | Dipakai di |
|---|---|---|
| `.layout-rail` | `1fr 340px` | cart, admin/order-detail, admin/id-verification-detail, vendor/store-holidays, store-detail |
| `.layout-rail-wide` | `1fr 380px` | checkout, renter/order-detail, vendor/order-detail |
| `.layout-rail-narrow` | `1fr 300px` | renter/dispute-detail, vendor/item-calendar |
| `.layout-rail-fluid` (baru) | `1.5fr 1fr` | item-detail — railnya proporsional, bukan lebar tetap |
| `.layout-aside-left` | `260px 1fr` | item-list, terms |
| `.rail-sticky` | — | buy-box, filter-panel, toc, rail cart |

`renter/checkout.html` sebelumnya menimpa kelasnya dengan atribut `style` inline, yang mengalahkan seluruh `@media` dan membuatnya satu-satunya halaman yang **tidak dapat** runtuh di lebar apa pun. Atribut itu dihapus.

| Ambang | Yang berubah |
|---|---|
| ≤1200px | Rail kanan menyempit ke 300px (termasuk `-fluid`), KPI jadi 2 kolom |
| ≤860px | Rail runtuh ke satu kolom · **sidebar jadi drawer** (hamburger + backdrop) · `.sticky-cta` muncul · search bar pindah baris |
| ≤640px | Grid jadi satu kolom · `field-row` menumpuk · `data-row` menumpuk · label stepper hanya tampil pada tahap aktif · toast melebar penuh |

---

## Keputusan teknis prototipe

1. **State pakai radio + CSS sibling selector, tanpa JavaScript.** Berlaku untuk 16 status order, 8 status vendor, 4 langkah wizard, dan `Tabs`. Untuk `Tabs`, aturan tampil-panel kini ada di `components.css` (slot `t1`–`t4`) — bukan ditambal per halaman seperti sebelumnya. **Radio wajib mendahului `.tabs` dan `.tab-panels` dalam urutan DOM.**
2. **Sedikit `onclick` inline** dipakai untuk membuka/menutup lapisan mengambang: modal konfirmasi, `SearchOverlay`, penjaga keluar, dan seluruh `Toast`. Semuanya memakai **satu** mekanisme — atribut `hidden` — sehingga hanya ada satu hal untuk dipelajari dan satu hal untuk diganti saat implementasi Next.js memakai state React. Tidak ada `<script>` blok di 42 halaman.
3. **Penjaga keluar memakai satu penangan terdelegasi.** `#exit-guard` di `checkout` dan `reschedule` menangkap klik tautan di pembungkus shell, bukan dengan menempelkan `onclick` ke belasan menu sidebar satu per satu. Tautan yang bukan jalan keluar ditandai `data-allow-exit`.
4. **Drawer & sticky CTA hanya CSS.** Drawer memerlukan JS untuk toggle kelas `drawer-open` dan penanganan fokus/`Esc` saat implementasi — di prototipe tombolnya ada dan tergaya, tetapi belum menggerakkan state.
5. **Header/sidebar masih diduplikasi di tiap file** — wajar untuk HTML statis tanpa templating. Saat implementasi menjadi `<AppShell>`, `<PublicHeader variant="full|slim">`, dan `<FocusHeader>`.
6. **Data contoh konsisten lintas halaman**: order `#RM-20260810-0055` identik di `renter/order-detail`, `admin/order-detail`, dan `admin/order-list`.
7. **Ikon memakai emoji** sebagai HTML entity, seluruhnya `aria-hidden="true"` karena dekoratif.

---

## Yang belum diverifikasi

Jujur soal batas, agar tidak dianggap selesai lebih dari yang benar:

- **Kontras WCAG AA belum diukur alat.** Palet §6.2.1 dipakai apa adanya; verifikasi otomatis Playwright adalah pekerjaan S14. Token pelengkap permukaan gelap (`#C3CAD6` di atas `#111827`) belum diuji rasio kontrasnya.
- **Drawer belum berfungsi** (lihat no. 4 di atas) — hanya kerangka CSS-nya yang siap.
- **`prefers-reduced-motion` belum diuji** pada perangkat nyata.
- **Lintas-browser** hanya diperiksa secara statis; `:focus-within`, `nth-of-type` pada `.tab-panel`, `<details>` sebagai grup nav, dan kini **`:has()` pada stepper reaktif** belum diuji di Safari/Firefox. `:has()` yang gagal hanya menghilangkan penanda tahap, bukan informasinya — tetapi itu asumsi yang belum dilihat langsung.
- **Sticky CTA belum diuji** bersamaan dengan keyboard mobile terbuka.
- **Dialog belum punya perangkap fokus.** `Modal`, `SearchOverlay`, dan `#exit-guard` sudah seragam mekanismenya (`hidden`) tetapi belum menahan `Tab` di dalam dialog, belum menutup dengan `Esc`, dan belum mengembalikan fokus ke pemicunya. Ketiganya pekerjaan implementasi, bukan CSS — dan akan menjadi temuan aksesibilitas bila terlewat.
- **`#exit-guard` tidak menangkap navigasi non-tautan.** Ia mencegat klik pada `<a>`; tombol *back* peramban, penutupan tab, dan `location.href` dari skrip lain lewat begitu saja. Di produksi ini butuh `beforeunload` atau pencegat router Next.js.
- **Runtutan tab pada Toast belum ditinjau.** 57 toast kini `hidden` saat halaman dimuat, jadi tidak lagi mengganggu urutan fokus — tetapi perilaku fokus **saat** toast muncul belum ditentukan.

---

## Audit putaran 2 — 11 temuan, seluruhnya diterapkan

Audit kedua atas 42 halaman yang sama, dijalankan setelah 18 temuan putaran 1 diterapkan. Pertanyaannya bukan "apa yang menyimpang dari pola marketplace", melainkan **penyimpangan apa yang lahir dari 18 keputusan itu sendiri** — tujuh dari sebelas temuan hanya mungkin ada karena salah satu keputusan diterapkan. Rincian, bukti, dan opsi yang tidak dipilih ada di [AUDIT-FINDINGS.md §G](prototypes/AUDIT-FINDINGS.md#g-audit-lanjutan--temuan-baru-21-agu-2026).

| ID | Opsi | Yang berubah | Bukti sesudah |
|---|---|---|---|
| **AUD-22 + AUD-23** | gabungan | Kamus Status ditulis ulang per **mesin status** (order/verifikasi/withdrawal/dispute/publikasi), tiap baris mengikat label netral + label aktor + **satu** kelas badge. `returned` dan `forfeited` pindah ke `badge-perhatian` | 20 label status, **0** yang punya lebih dari satu kelas badge; **0** istilah Inggris tersisa; `pendingVerification` dari 5 varian → 1 |
| **AUD-21** | A | `<label for>` + `id` dipasangkan; 27 `aria-label` yang menimpa label terlihat dihapus; sisanya diberi nama yang benar | **103/103** kontrol bernama, **0** tanpa nama, **0** `aria-label` yang menimpa, **0** id duplikat |
| **AUD-19** | B | 12 salinan grid lokal + 3 sticky lokal + 1 atribut inline diganti keluarga `.layout-rail*`; `.layout-rail-fluid` ditambahkan untuk rail proporsional | **0** `.layout` lokal, **0** `position:sticky` per halaman; semua halaman dua kolom kini runtuh di ≤860px |
| **AUD-26** | A | 8 token alert + 2 scrim + 2 durasi + 3 hex sisa dinaikkan ke §6.2 sebagai **pelengkap**; 11 heading inline → `.h3`/`.h5` | `components.css`: **0** hex, **0** `rgba()`, **0** durasi mentah. **0** variabel tak terdefinisi di seluruh proyek |
| **AUD-20** | A | Peta aksi → Toast di README; setiap Toast `hidden` + punya pemicu; varian `danger` untuk aksi yang bisa gagal; halaman baca kehilangan Toast aksinya | **0** judul "Perubahan tersimpan" (dari 28); 57 toast, **48 judul unik**, **0** tanpa pemicu |
| **AUD-27** | A | 6 modal konfirmasi untuk hapus tak-terpulihkan (3 hari libur + 3 zona ongkir); 4 hapus terpulihkan tanpa konfirmasi; `style="display:none"` dihapus | **10** dialog, seluruhnya `hidden`; **0** `display:none` untuk lapisan mengambang |
| **AUD-24** | A | `SearchOverlay` dibangun di atas `.modal-overlay` dan dipasang di 5 halaman header ramping | **5/5** tombol search kini punya `#search-overlay`; sebelumnya memanggil `null` |
| **AUD-25** | B | Aturan dikoreksi jadi "kontekstual + logo sebagai jalan pulang universal"; `reschedule` **tetap `shell-app`**; ditambah `#exit-guard` | Penjaga aktif di 2 halaman, menangkap setiap jalur keluar; CTA bayar dikecualikan |
| **AUD-29** | A | `OrderStepper` reaktif lewat `:has()`, tone tiap tahap **diproyeksikan dari `kelas_badge`** | 16/16 status cocok antara kamus dan stepper (diperiksa mekanis) |
| **AUD-28** | A | Sidebar admin memakai **satu** menu *Withdrawal*; pemisahan user/vendor tetap sebagai tab | 6/6 halaman admin punya 1 tautan withdrawal; PAGE-LIST.md dikoreksi |

**Dua pelajaran yang dibawa ke depan.** *Pertama*, tujuh temuan lahir di **celah antar-keputusan**, bukan dari keputusan yang salah — AUD-23 paling jelas: AUD-CMP-01 memindahkan badge ke keluarga baru, AUD-CON-01 membangun kamus untuk keluarga lama, keduanya benar secara terpisah. Penangkalnya sekarang tertanam: Kamus Status diorganisasi menurut **mesin status**, bukan menurut keluarga badge, sehingga memindahkan badge antar keluarga tidak lagi melepaskan labelnya. *Kedua*, **cakupan dapat dipenuhi tanpa isi** — "Toast di 42/42 halaman" benar tetapi kosong. Peta Aksi → Toast menggantikan hitungan cakupan dengan hitungan yang berarti: berapa aksi tulis yang punya baris di tabel.

---

## Rujukan

- Cakupan & alasan tiap halaman: [PAGE-LIST.md](PAGE-LIST.md)
- Temuan audit putaran 1 (18) + 2 koreksi: [prototypes/AUDIT-FINDINGS.md §D](prototypes/AUDIT-FINDINGS.md#d-detail-temuan)
- Temuan audit putaran 2 (11): [AUDIT-FINDINGS.md §G](prototypes/AUDIT-FINDINGS.md#g-audit-lanjutan--temuan-baru-21-agu-2026)
- Sumber token & prinsip desain: [06-design-system-seo.md](../development/06-design-system-seo.md)
- Elemen §6.1.2 wajib per halaman transaksional: [PAGE-LIST.md §E](PAGE-LIST.md#e-elemen-612-wajib-tampak--per-halaman-transaksional)
