# AUDIT FINDINGS — Prototipe Visual rentme

*Audit 42 halaman di [`docs/design/prototypes/`](.) terhadap pola desain marketplace. Bagian dari [Software Development Plan — rentme](../../development/README.md).*

**Status (21 Agu 2026):**

- **Putaran 1 — 18 temuan (§C–§D): seluruhnya diterapkan.** Opsi yang dipilih pemilik proyek ditandai ✅ pada tabel ringkasan §C dan pada blok status di tiap temuan §D. Opsi yang tidak dipilih sengaja dipertahankan apa adanya sebagai catatan pertimbangan.
- **Dua koreksi atas putaran 1: diterapkan.** Tone tahap 4 `OrderStepper` ([AUD-CMP-04](#aud-cmp-04--tidak-ada-stepper-status-horizontal-pada-detail-order)) dan penetapan header `panduan.html` ([AUD-NAV-02](#aud-nav-02--header-publik-punya-5-komposisi-search-hilang-di-halaman-konten)). Keduanya dicatat sebagai blok **KOREKSI DITERAPKAN** di dalam temuan asalnya, bukan sebagai temuan baru.
- **Putaran 2 — 11 temuan baru (§G): seluruhnya diterapkan.** Audit lanjutan atas 42 halaman yang sama, mencari penyimpangan yang lahir *dari* 18 keputusan itu sendiri. AUD-22 dan AUD-23 dikerjakan **sebagai satu pekerjaan** — keduanya memperluas Kamus Status dan opsi A masing-masing saling mengandaikan, persis seperti yang §H sarankan.

---

## A. Metodologi & Batas Bukti

Audit ini menggabungkan tiga kelas bukti yang **sengaja dibedakan** agar kekuatan setiap klaim dapat dinilai:

| Kelas | Sumber | Dipakai untuk |
|---|---|---|
| **[O] Observasi langsung** | Dua screenshot yang dilampirkan: halaman *Biodata Diri* Tokopedia dan *Profil Saya* Shopee | Pola halaman akun — bukti terkuat, dapat diperiksa ulang oleh siapa pun yang melihat lampiran yang sama |
| **[P] Pola mapan** | Pengetahuan umum atas pola yang stabil bertahun-tahun di Tokopedia, Shopee, Airbnb, Booking.com, Turo/Fat Llama | Pola lintas-halaman yang tidak tertangkap di dua screenshot (katalog, checkout, order tracking) |
| **[V] Terverifikasi web** | Pencarian Agustus 2026 | Hanya klaim yang benar-benar diverifikasi; ditandai eksplisit |
| **[K] Kode prototipe** | Pembacaan langsung 42 file + `assets/*.css`, dengan hitungan | Seluruh sisi "kondisi saat ini" — semuanya angka, bukan kesan |

> **Batas yang perlu diakui.** Riset ini **bukan** studi empiris baru atas Tokopedia/Shopee: saya tidak menelusuri seluruh alur produk mereka, dan pencarian web untuk pola UI spesifik marketplace Indonesia mengembalikan artikel logistik, bukan dokumentasi desain. Yang kuat di sini adalah **sisi kiri persamaan** — kondisi prototipe terukur dengan tepat. Sisi kanan (pembanding) kuat untuk pola yang terlihat di screenshot, dan bersifat *pola umum yang lazim* untuk sisanya. Temuan yang bergantung pada [P] karena itu **tidak pernah** ditempatkan di P0.

**Yang tidak diaudit:** kontras warna aktual (butuh alat ukur, bukan mata), performa/Core Web Vitals (butuh halaman ter-render di Next.js), perilaku lintas-browser di luar Chromium, dan kebenaran isi bisnis (sudah divalidasi di [PAGE-LIST.md](../PAGE-LIST.md)).

---

## B. Hasil Riset — Pola Pembanding

### B.1 Yang terbaca dari dua screenshot [O]

| Pola | Tokopedia | Shopee | Kesimpulan bersama |
|---|---|---|---|
| **Kerangka halaman akun** | Sidebar kiri persisten + konten kanan | Sidebar kiri persisten + kartu putih | Sidebar akun **tidak pernah hilang** di dalam area akun |
| **Isi sidebar** | Identik lintas halaman; berubah hanya pada penanda aktif. Ada bagian collapsible (`Kotak Masuk`, `Pembelian`) dan klaster dompet (GoPay, Saldo Rp81) | Identik lintas halaman; `Akun Saya` ter-expand, sub-item terindentasi, aktif berwarna oranye | **Komposisi menu tetap; hanya state aktif yang berubah** |
| **Header** | Logo · Kategori · search dominan · ikon keranjang **74** · lonceng **41** · pesan **3** · nama toko · avatar | Logo · search dominan + tombol · keranjang **21** · keyword tren di bawah search | Search dominan + ikon ber-badge angka, **persisten di semua halaman** |
| **Konteks pengiriman** | Bar tersendiri di bawah header: "📍 Dikirim ke **Rumah Muhammad Royhan** ⌄" | — | Tokopedia mengangkat alamat aktif ke level global |
| **Data profil** | **Read-only + tautan "Ubah"** per baris (Nama · Ubah, Tanggal Lahir · Ubah Tanggal Lahir) | Campuran: Nama & Nama Toko = input; Email & Telepon = **read-only + "Ubah"** | PII terverifikasi **tidak** disajikan sebagai input biasa |
| **Masking PII** | Email & nomor HP disamarkan | `mu***********@gmail.com`, `***********60`, `**/**/1996` | **Masking adalah default**, bukan opsi |
| **Penanda verifikasi** | Pill hijau `Terverifikasi` menempel pada email & no. HP | `✓ Terverifikasi` pada tanggal lahir | Status verifikasi ditempel **pada field-nya**, bukan di header halaman |
| **Ubah kata sandi** | Tombol terpisah `Ubah Kata Sandi`, bukan field | Menu sidebar `Ubah Password` | Kata sandi **tidak pernah** jadi field di form profil |
| **Unggah avatar** | Blok tersendiri: preview besar · `Pilih Foto` · teks batasan (10 MB, JPG/JPEG/PNG) | Blok tersendiri: preview · `Pilih Gambar` · batasan (1 MB, JPEG/PNG) | Pola identik di keduanya |
| **Aksi simpan** | Per-baris (inline `Ubah`) | Satu tombol `Simpan` di akhir form | Dua mazhab berbeda — keduanya sah |

### B.2 Pembanding rental/booking global [P], [V]

| Platform | Pola yang relevan untuk rentme |
|---|---|
| **Airbnb** | Kartu booking **sticky di rail kanan** berisi harga, pemilih tanggal, stepper tamu, CTA, dan rincian biaya; **di mobile berubah menjadi sticky bottom bar** [V]. Rincian harga dapat dibuka penuh termasuk service fee & pajak [V] — transparansi biaya sebagai pola, bukan fitur |
| **Booking.com** | Skor ulasan sebagai badge angka + label kualitatif; badge kebijakan (*Free cancellation*) diangkat ke kartu hasil pencarian, bukan disembunyikan di detail [P] |
| **Turo / Fat Llama** (peer-to-peer, paling dekat dengan rentme) | Kalender ketersediaan sebagai kontrol utama; verifikasi pemilik & tingkat respons ditampilkan sebagai sinyal kepercayaan; deposit/hold dijelaskan **sebelum** checkout [P] |
| **Tokopedia / Shopee** | Order tracking sebagai **stepper horizontal bertahap** di puncak halaman detail order; tab status order yang benar-benar memfilter daftar; stepper kuantitas `− n +` alih-alih dropdown [P] |

### B.3 Tiga prinsip yang muncul berulang

1. **Kerangka tidak bernegosiasi.** Header dan sidebar identik di seluruh halaman satu area; yang berubah hanya penanda aktif dan isi konten. Pengguna tidak pernah kehilangan jalan pulang.
2. **Status punya satu nama.** Satu status = satu label = satu warna, di seluruh permukaan (daftar, detail, notifikasi). Marketplace besar menjaga ini dengan kamus status terpusat.
3. **Ketiadaan data adalah keadaan yang dirancang.** Empty state, loading skeleton, dan konfirmasi aksi adalah layar berdesain — bukan celah yang ditambal belakangan.

---

## C. Ringkasan Temuan

18 temuan. Kolom **Memblokir** merujuk sprint di [§3.3](../../development/03-implementation-plan.md) yang akan salah arah bila temuan ini belum diputuskan.

| Prioritas | ID | Ringkas | Memblokir | Status |
|---|---|---|---|---|
| **P0** | AUD-NAV-01 | Komposisi sidebar berbeda di hampir setiap halaman — 8 varian renter, 7 vendor, 4 admin | S0, S2 | ✅ **Diterapkan — opsi B** |
| **P0** | AUD-CON-01 | Satu status order punya 2–5 label teks berbeda tergantung halaman | S8 | ✅ **Diterapkan — opsi B** |
| **P0** | AUD-CMP-01 | Warna status §6.2.1 dipakai untuk atribut non-status; semantiknya rusak | S0, S4 | ✅ **Diterapkan — opsi B** |
| **P0** | AUD-CMP-02 | `Toast`, `EmptyState`, `Skeleton` nol pemakaian — tidak ada loading/empty/feedback state | S0 | ✅ **Diterapkan — opsi B** |
| **P1** | AUD-LAY-01 | Tiga halaman keluar dari shell aktornya — sidebar hilang di tengah alur | S6, S3 | ✅ **Diterapkan — opsi B** |
| **P1** | AUD-NAV-02 | Header publik punya 5 komposisi; search menghilang di halaman konten | S4b | ✅ **Diterapkan — opsi B** |
| **P1** | AUD-NAV-03 | Keranjang hanya muncul di 1 dari 6 halaman publik; tidak ada badge hitung | S6 | ✅ **Diterapkan — opsi B** |
| **P1** | AUD-CMP-03 | Profil memakai form selalu-editable; referensi memakai read-only + "Ubah" + masking PII | S1 | ✅ **Diterapkan — opsi B** |
| **P1** | AUD-CMP-04 | Tidak ada stepper status horizontal; progres order hanya di `Timeline` sidebar | S8 | ✅ **Diterapkan — opsi A** |
| **P1** | AUD-LAY-02 | Entitas yang sama dirender dua cara — kartu-baris di renter/vendor, tabel di admin | S8, S13 | ✅ **Diterapkan — opsi A** |
| **P1** | AUD-CON-02 | ~500 baris `<style>` inline + 198 atribut `style=""` + hex/px hardcoded — melanggar §6.2 | S0 | ✅ **Diterapkan — opsi B** |
| **P1** | AUD-CMP-05 | Komponen `Tabs` tidak lengkap di CSS bersama; 2 halaman menambal sendiri, 2 halaman dekoratif | S0 | ✅ **Diterapkan — opsi A** |
| **P2** | AUD-LAY-03 | Satu breakpoint (860px); tidak ada sticky CTA mobile | — (C2) | ✅ **Diterapkan — opsi B** |
| **P2** | AUD-MOT-01 | Hanya 2 deklarasi `transition` di seluruh sistem; tanpa `prefers-reduced-motion` | — | ✅ **Diterapkan — opsi B** |
| **P2** | AUD-A11Y-01 | `outline:none` tanpa pengganti pada search; `11px` di bawah skala tipografi | — (C1) | ✅ **Diterapkan — opsi A** |
| **P2** | AUD-A11Y-02 | 30 dari 42 halaman tidak punya `<h1>` | — (C3) | ✅ **Diterapkan — opsi C** |
| **P2** | AUD-CMP-06 | Kuantitas memakai `<select>`, bukan stepper; urutan opsi tidak konsisten | — | ✅ **Diterapkan — opsi A** |
| **P2** | AUD-NAV-04 | Tidak ada bar konteks lokasi/alamat persisten | — | ✅ **Diterapkan — opsi B** |

---

## D. Detail Temuan

### AUD-NAV-01 — Komposisi sidebar berbeda di hampir setiap halaman

**Prioritas P0 · Memblokir S0 (AppShell), S2 (CMS Shell)**

> ✅ **DITERAPKAN — opsi B.** Satu komposisi menu kanonik per aktor, dikelompokkan `<details class="nav-group">` (Akun/Transaksi/Keuangan &middot; Toko/Katalog/Transaksi/Keuangan &middot; Pengguna/Katalog/Transaksi/Keuangan). Verifikasi: renter 1 komposisi &times; 12 halaman, vendor 1 &times; 10, admin 1 &times; 6.

**Temuan.** Sidebar seharusnya menjadi elemen paling stabil di area akun, tetapi di prototipe ia berubah isinya hampir setiap halaman. Hitungan aktual [K]:

| Area | Halaman ber-sidebar | Komposisi menu berbeda |
|---|---|---|
| Renter | 11 | **8** |
| Vendor | 10 | **7** |
| Admin | 6 | **4** |

Contoh konkret: `renter/review-form.html` hanya menampilkan 3 menu (Profil · Order · Keluar), sementara `renter/profile.html` menampilkan 11. Menu **Dispute** muncul di 5 halaman renter dan hilang di 6 lainnya. Menu **Penarikan** hanya ada di 2 halaman, padahal `balance.html` menautkannya. Di sisi vendor, **Kalender Stok** hanya muncul di 3 dari 10 halaman.

Untuk Admin dampaknya lebih serius daripada estetika: REQ-CMS-10 menetapkan sidebar CMS **menampilkan hanya modul yang diizinkan** bagi admin tersebut. Karena `admin/dashboard.html` dan `admin/order-list.html` menampilkan 10 modul sementara `admin/order-detail.html` menampilkan 4, prototipe secara tidak sengaja menyiratkan **izin admin berubah saat berpindah halaman** — persis kesalahpahaman yang tidak boleh sampai ke implementasi.

Kedua screenshot [O] menunjukkan hal sebaliknya: sidebar Tokopedia dan Shopee identik lintas halaman; hanya penanda aktif yang berpindah.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Satu daftar menu kanonik per aktor** | Tetapkan 1 komposisi final untuk Renter, Vendor, Admin. Seluruh halaman memuat daftar identik; hanya `is-active` berpindah. Untuk Admin, tambahkan catatan bahwa penyaringan modul terjadi di server berdasarkan izin, bukan per halaman | Paling sederhana dan paling mendekati referensi. **Biaya:** sidebar renter menjadi 11 item — cukup panjang untuk layar pendek, dan tidak semuanya relevan setiap saat |
| **B — Kanonik + pengelompokan collapsible** | Sama seperti A, tetapi menu dikelompokkan seperti Tokopedia [O]: *Akun* (profil, alamat, KYC, bank) · *Transaksi* (keranjang, order, dispute) · *Keuangan* (saldo, penarikan), masing-masing dapat dilipat | Menjaga daftar tetap lengkap tanpa terasa panjang; cocok bila menu tumbuh di Fase 2 (wishlist, inbox). **Biaya:** menambah state buka/tutup yang harus diingat antar halaman, dan satu komponen baru di luar daftar §6.2.4 |
| **C — Kanonik + klaster ringkasan** | Opsi A ditambah blok ringkas non-navigasi di puncak sidebar (saldo, status verifikasi), meniru klaster dompet Tokopedia [O] | Memberi informasi berulang yang memang sering dicari, sekaligus mengisi ruang atas sidebar. **Biaya:** menduplikasi data yang sudah ada di `balance.html` dan `profile.html`; menambah beban render di setiap halaman |

---

### AUD-CON-01 — Satu status order punya 2–5 label teks berbeda

**Prioritas P0 · Memblokir S8 (State Machine & UI Order)**

> ✅ **DITERAPKAN — opsi B.** Kamus dua kolom di `components.css` + README §Kamus Status. Label netral dipakai di CMS/daftar/lintas-aktor; label aktor hanya pada permukaan aktor yang harus bertindak (mis. vendor melihat &ldquo;Menunggu Konfirmasimu&rdquo;). 13 label menyimpang dinormalkan.

**Temuan.** Status yang sama ditulis berbeda-beda tergantung halaman [K]:

| Status internal | Label yang muncul di prototipe | Jumlah varian |
|---|---|---|
| `pendingVerification` | "Menunggu Verifikasi ID" · "Menunggu Verifikasi Identitas" · "Menunggu Tinjauan Admin" · "Menunggu Tinjauan" · "Menunggu Review Admin" | **5** |
| `waitingForDelivery` | "Menunggu Pengiriman" · "Menunggu Kirim" · "Menunggu Kamu Kirim" · "Menunggu Dikirim" | **4** |
| `awaitingConfirmation` | "Menunggu Konfirmasi Vendor" · "Menunggu Konfirmasi" · "Menunggu Konfirmasimu" | **3** |
| `returned` | "Sudah Dikembalikan" · "Dikembalikan" · "Dikembalikan — Perlu Inspeksi" | **3** |
| `waitingForPickup` | "Menunggu Diambil" · "Siap Diambil di Toko" | **2** |
| `awaitingReschedulePayment` | "Menunggu Pembayaran Reschedule" · "Menunggu Bayar Reschedule" | **2** |

Sebagian variasi ini **disengaja dan benar** — "Menunggu Konfirmasimu" di halaman vendor memang lebih jelas daripada "Menunggu Konfirmasi Vendor". Masalahnya bukan variasinya, melainkan bahwa variasi itu **tidak diatur**: tidak ada aturan yang menyatakan kapan label berubah menurut sudut pandang, sehingga `vendor/order-list.html` dan `vendor/order-detail.html` pun berbeda satu sama lain untuk status yang sama.

Ini P0 karena label status akan muncul di enam permukaan sekaligus — daftar order renter, detail order renter, daftar vendor, detail vendor, CMS, dan template email (REQ-NTF-01). Ketidakkonsistenan yang lolos ke tahap ini akan menyebar ke seluruhnya.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Kamus satu label per status** | Satu tabel `status → label` tunggal. "Menunggu Konfirmasi Vendor" dipakai di semua tempat, termasuk halaman vendor | Paling mudah dijaga benar; satu sumber, tidak mungkin menyimpang. **Biaya:** halaman vendor kehilangan ketegasan — vendor membaca "Menunggu Konfirmasi Vendor" untuk pekerjaan yang harus *ia* lakukan, yang membuang kesempatan §6.1.2 P1 |
| **B — Kamus dua kolom: label netral + label per sudut pandang** | Satu tabel dengan `label_netral` (dipakai CMS, email, daftar) dan `label_aktor` opsional (dipakai pada permukaan aktor yang harus bertindak). Contoh: netral "Menunggu Konfirmasi Vendor", vendor "Menunggu Konfirmasimu" | Menjaga ketegasan aksi tanpa membuka pintu improvisasi; masih satu sumber. **Biaya:** dua kolom berarti dua keputusan per status (16 status → hingga 32 label), dan aturan "kapan pakai yang mana" harus dinyatakan eksplisit agar tidak jadi celah baru |
| **C — Kamus label + kalimat aksi terpisah** | Badge selalu memakai label netral (Opsi A), tetapi setiap status juga punya *kalimat aksi* yang tampil di blok aksi: badge "Menunggu Konfirmasi Vendor" + judul blok "Konfirmasi order ini sebelum 15:40" | Memisahkan dua pekerjaan yang memang berbeda — badge menamai keadaan, kalimat menyuruh bertindak; paling dekat dengan cara marketplace besar menyusun halaman order [P]. **Biaya:** paling banyak konten yang harus ditulis dan dijaga (16 status × 2 aktor), dan menuntut layout blok aksi yang konsisten lebih dulu |

---

### AUD-CMP-01 — Warna status §6.2.1 dipakai untuk atribut non-status

**Prioritas P0 · Memblokir S0 (token & Badge), S4 (kartu item)**

> ✅ **DITERAPKAN — opsi B.** Dua keluarga badge. `.badge-*` (berwarna, bertitik) kini **hanya** status order; `.badge-attr*` (outline tipis, tanpa titik) untuk booking type, cancellation policy, verifikasi, publish, status withdrawal & dispute. 47 badge dikonversi.

**Temuan.** §6.2.1 menetapkan pemetaan warna badge sebagai **kamus status order**: lima kelompok (Menunggu → `info`, Berjalan → `primary`, Perhatian → `warning`, Selesai → `success`, Berakhir negatif → `danger`). Di prototipe, kelas-kelas itu dipinjam untuk minimal **tujuh konsep lain** [K]:

| Konsep non-status | Kelas yang dipakai | Akibat baca |
|---|---|---|
| Booking type | `badge-selesai` (Instant, 5×) · `badge-menunggu` (Standard, 3×) · `badge-perhatian` (24 Jam, 2×) | "Instant Booking" tampil **hijau seperti order selesai**; "24 Jam" tampil **kuning seperti peringatan**, padahal ketiganya netral dan setara |
| Status verifikasi | `badge-selesai` (✓ Terverifikasi, 4×) | — |
| Alamat utama | `badge-selesai` (Utama, 2×) | — |
| Status publish item | `badge-selesai` (Published) · `badge-negatif` (Tidak dapat dipublish) | — |
| Cancellation policy | `badge-neutral` (4 tingkat) | Empat tingkat kebijakan tampil identik — perbedaan yang justru penting bagi §6.1.2 P4 hilang |
| Status simulasi (panduan) | `badge-selesai` (Sandbox nyata) · `badge-neutral` (Stub) | — |
| Penanda "Hari ini" | `badge-berjalan` | — |
| Status withdrawal | `badge-menunggu`/`badge-berjalan`/`badge-selesai` | Mesin status berbeda meminjam warna mesin status order |

Konsekuensi terburuk ada pada booking type, karena ia muncul di kartu item — permukaan paling sering dilihat. Warna hijau di sana **tidak berarti apa-apa** tentang kualitas item, tetapi terbaca demikian.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Kunci warna status, netralkan sisanya** | `badge-menunggu/-berjalan/-perhatian/-selesai/-negatif` **hanya** untuk status order. Semua atribut lain (booking type, policy, publish, verifikasi) memakai `badge-neutral` | Menegakkan §6.2.1 apa adanya, tanpa token baru. **Biaya:** halaman jadi lebih datar — booking type dan cancellation policy kehilangan pembeda visual, padahal §6.1.2 P4 justru ingin policy terbaca cepat |
| **B — Dua keluarga badge: status vs atribut** | Pertahankan keluarga status. Tambah keluarga kedua `badge-attr-*` dengan gaya berbeda **bentuknya**, bukan warnanya — mis. outline tipis tanpa titik, latar transparan. Booking type & policy memakai keluarga ini | Atribut tetap dapat dibedakan satu sama lain tanpa menabrak makna warna status; bentuk mengerjakan tugas yang tadinya dibebankan ke warna. **Biaya:** satu komponen baru di luar §6.2.4, dan aturan "kapan pakai keluarga mana" wajib ditulis agar tidak berulang |
| **C — Status pakai warna, atribut pakai ikon + teks** | Keluarga status tetap. Atribut tidak lagi berbentuk badge sama sekali — ditulis sebagai baris ikon+teks (⚡ Instant Booking · ↩️ Immediate 14 Days) | Paling tegas memisahkan dua hal; sekaligus memberi ruang menjelaskan policy singkat, bukan sekadar menamainya. **Biaya:** memakan ruang vertikal lebih banyak di kartu item, dan kartu dalam grid jadi tidak sama tinggi bila jumlah atributnya berbeda |

---

### AUD-CMP-02 — `Toast`, `EmptyState`, `Skeleton` nol pemakaian

**Prioritas P0 · Memblokir S0 (komponen inti)**

> ✅ **DITERAPKAN — opsi B.** Empty state in-place di **10 halaman**: cart, order-list renter &amp; vendor, item-list, balance, vendor/item-list, dispute-list, admin/order-list, admin/withdrawal, admin/admin-users. Skeleton di cart &amp; order-list. **Toast di 42/42 halaman.**

**Temuan.** §6.2.4 mendaftarkan ketiganya sebagai komponen inti yang "dibangun di S0, dipakai seluruh sprint". Ketiganya **ada di `components.css` tetapi tidak dipakai satu halaman pun** [K]:

| Komponen | Halaman memakai (dari 42) |
|---|---|
| `Toast` | **0** |
| `EmptyState` | **0** |
| `Skeleton` | **0** |
| `Pagination` | 2 |
| `Modal` | 2 |
| `StepWizard` | 1 |

Akibatnya prototipe hanya menggambarkan **keadaan bahagia**: setiap daftar berisi data, setiap halaman selesai memuat, setiap aksi berhasil tanpa konfirmasi. Tidak ada satu pun layar yang menunjukkan keranjang kosong, order pertama yang belum ada, hasil pencarian nihil, saldo Rp0, atau notifikasi setelah aksi tersimpan.

Ini P0 bukan karena kosmetik, melainkan karena keadaan-keadaan itu **justru yang paling sering dilihat pengguna baru**. Akun demo yang baru dibuat di `/panduan` akan mendarat di layar-layar yang belum pernah didesain. Ia juga langsung menyentuh C10: panduan interaktif menjanjikan pengunjung memahami sistem dalam 5 menit, dan layar kosong tanpa arahan adalah titik berhenti paling umum.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Satu halaman katalog keadaan** | Buat 1 file `states.html` berisi seluruh varian: empty state per konteks, skeleton per layout, toast per jenis, error 409/403/500. Halaman produksi merujuk katalog ini | Murah (1 file), dan menjadi rujukan tunggal saat implementasi. **Biaya:** keadaan tidak terlihat *dalam konteks* — desainer tidak melihat bagaimana empty state duduk di dalam `order-list` yang sebenarnya |
| **B — Varian in-place pada halaman kunci** | Tambahkan blok keadaan langsung di halaman yang paling mungkin kosong: `cart`, `order-list` (renter & vendor), `item-list`, `balance`, `dispute-list`, `admin/*-list` — dengan pola pengalih seperti `state-switcher` yang sudah dipakai di `order-detail` | Keadaan terlihat dalam konteks aslinya, dengan tata letak yang benar. **Biaya:** menyentuh ~10 file dan menambah panjang tiap halaman; pengalih state bertambah satu lagi yang harus dipahami pembaca |
| **C — Katalog + in-place hanya untuk tiga halaman terpenting** | Opsi A sebagai rujukan lengkap, ditambah penerapan nyata hanya di `cart`, `order-list` renter, dan `item-list` — tiga layar yang pasti dilihat akun demo baru | Menutup risiko terbesar (C10) tanpa menyentuh 10 file. **Biaya:** keadaan di halaman lain tetap hanya "terdokumentasi", sehingga masih mungkin diimplementasikan berbeda-beda |

---

### AUD-LAY-01 — Tiga halaman keluar dari shell aktornya

**Prioritas P1 · Memblokir S6 (Cart & Checkout), S3 (Toko)**

> ✅ **DITERAPKAN — opsi B.** Tiga shell bernama. `cart` &rarr; `shell-app`; `checkout` &rarr; `shell-focus` dengan **satu** jalan keluar &ldquo;Kembali ke Keranjang&rdquo;, tanpa ikon keranjang/lonceng; `store-create` &rarr; `shell-app` dengan sidebar **renter** (diakses renter yang belum punya toko).

**Temuan.** 39 dari 42 halaman konsisten dengan shell-nya. Tiga tidak [K]:

| Halaman | Shell yang dipakai | Shell yang diharapkan |
|---|---|---|
| `renter/cart.html` | `site-header` publik + nav parsial | `app-shell` renter |
| `renter/checkout.html` | `site-header` + avatar saja | `app-shell` renter (atau shell checkout khusus) |
| `vendor/store-create.html` | `site-header` + wrapper polos | `app-shell` vendor |

Untuk `checkout.html` ini **kemungkinan benar**: mempersempit navigasi di halaman pembayaran adalah pola sengaja di hampir semua e-commerce [P] — mengurangi jalan keluar menaikkan penyelesaian. Tetapi bila itu memang niatnya, `cart.html` seharusnya **tidak** ikut dipersempit, karena keranjang justru tempat orang bolak-balik ke katalog. Saat ini keduanya dipersempit dengan derajat berbeda tanpa aturan yang dinyatakan.

`vendor/store-create.html` berbeda kasusnya: halaman ini diakses oleh renter yang **belum punya toko**, sehingga sidebar vendor memang belum bermakna. Yang jadi masalah adalah ia juga kehilangan sidebar *renter*, sehingga pengguna terlempar keluar dari area akun sepenuhnya.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Semua masuk shell aktornya** | Ketiganya memakai `app-shell`. Checkout tetap ber-sidebar penuh | Paling konsisten dan paling sedikit aturan untuk diingat. **Biaya:** membuang manfaat nyata dari checkout terfokus; sidebar penuh di halaman pembayaran adalah undangan untuk pergi |
| **B — Tiga shell bernama dengan aturan eksplisit** | Tetapkan `shell-public`, `shell-app`, `shell-focus`. `cart` → `shell-app`; `checkout` → `shell-focus` (logo + langkah + indikator aman, tanpa nav); `store-create` → `shell-app` renter dengan sidebar renter | Menjadikan penyempitan sebagai keputusan yang tercatat, bukan kebetulan; `shell-focus` juga akan dipakai ulang oleh alur pembayaran reschedule. **Biaya:** menambah satu shell yang harus dirawat, dan `reschedule.html` harus ditinjau ulang apakah ikut memakainya |
| **C — Dua shell + mode fokus sebagai varian** | Hanya `shell-public` dan `shell-app`. Checkout memakai `shell-app` dengan atribut `data-focus` yang menyembunyikan sidebar lewat CSS | Tidak menambah shell baru; peralihan fokus jadi satu baris atribut. **Biaya:** menyembunyikan lewat CSS berarti markup sidebar tetap ada dan tetap terbaca screen reader kecuali ditangani; lebih rapuh daripada shell terpisah |

---

### AUD-NAV-02 — Header publik punya 5 komposisi; search hilang di halaman konten

**Prioritas P1 · Memblokir S4b (Katalog, Pencarian & SEO)**

> ✅ **DITERAPKAN — opsi B.** Header penuh (search dominan) untuk halaman berdata sewa: homepage, item-list, item-detail, store-detail. Header ramping untuk halaman tanpa data sewa: terms, faq, blog-index, blog-article, panduan &mdash; tetap membawa **ikon search yang membuka overlay**, bukan menghilangkannya.
>
> ✅ **KOREKSI DITERAPKAN (21 Agu 2026) — `panduan.html` ditetapkan RAMPING, kriteria dipertajam.** Kriteria awal (&ldquo;halaman berdata sewa&rdquo;) tidak dapat memutuskan `panduan.html`, karena halaman itu memuat order demo `#RM-20260814-0032` beserta tabel ledger-nya.
>
> **Keputusan: ramping.** Alasannya: *&ldquo;data sewa&rdquo; dalam kriteria ini berarti **inventaris yang dapat ditelusuri** &mdash; dicari, difilter wilayah, dipesan.* Itulah yang membuat search dominan berguna di katalog. Order dan ledger di `panduan.html` adalah **spesimen bernilai tetap**: tidak dapat dicari, difilter, atau dibooking; fungsinya menjelaskan mekanisme, sekelas dengan contoh order yang dikutip `blog-article.html` &mdash; yang sudah diputuskan ramping. Dua alasan pendukung: (1) halaman ini tur linear 5 menit (C10), dan search dominan akan bersaing dengan CTA-nya sendiri (&ldquo;Masuk sebagai Renter/Vendor/Admin&rdquo;) yang justru merupakan jalan masuk yang dituju; (2) lebar baca 72ch (§6.2.2) berlaku di sini seperti di halaman baca lain.
>
> **Kriteria pengganti:** *penuh* bila halaman menampilkan inventaris yang dapat ditelusuri; *ramping* bila data sewa yang muncul hanyalah contoh tetap. Pembedanya bukan ada/tidaknya data sewa, melainkan **dapat/tidaknya ditelusuri**. Perubahan: alasan ditulis sebagai komentar keputusan di `public/panduan.html` dan kriteria dicatat di blok `shell-public` (`components.css`). Markup header tidak berubah &mdash; keputusannya membenarkan keadaan yang ada, bukan menggantinya. Celah yang terungkap saat memverifikasi ini tercatat sebagai [AUD-24](#aud-24--tombol-search-header-ramping-menunjuk-overlay-yang-tidak-pernah-dibangun).

**Temuan.** Enam belas halaman memakai `site-header`, dengan **5 komposisi berbeda** [K]:

| Komposisi | Halaman |
|---|---|
| search + filter lokasi + Masuk/Daftar | `homepage`, `item-list`, `store-detail` |
| search + filter lokasi + **keranjang** + Masuk/Daftar | `item-detail` saja |
| nav teks (FAQ/Blog/Tentang) + Masuk/Daftar — **tanpa search** | `terms`, `faq`, `blog-index`, `blog-article` |
| nav teks saja | `panduan` |
| avatar saja / nav parsial | `checkout`, `cart` |

Yang paling berdampak: **search box hilang di seluruh halaman konten**. Kedua referensi [O] mempertahankan search di posisi dominan pada setiap halaman — di marketplace, search adalah navigasi utama, bukan fitur halaman katalog. §6.3.1 juga menargetkan blog sebagai pintu masuk SEO; pengunjung yang mendarat di artikel dari Google lalu ingin mencari barang justru menemui header tanpa search.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Satu header untuk semua halaman publik** | Search + filter lokasi + keranjang + akun, identik di 16 halaman termasuk blog dan legal | Paling dekat referensi; search selalu tersedia. **Biaya:** halaman legal & artikel jadi terasa "komersial"; search di halaman Terms hampir tidak pernah dipakai dan menambah bobot render pada halaman yang dikejar Lighthouse-nya (C3) |
| **B — Header penuh + varian ramping untuk konten** | Dua varian resmi: *penuh* (search dominan) untuk katalog/beranda; *ramping* untuk legal/blog/panduan — tetap membawa **ikon search yang membuka overlay**, bukan menghilangkannya | Menjaga search selalu terjangkau tanpa mendominasi halaman baca; lebar baca 72ch (§6.2.2) tetap terjaga. **Biaya:** menambah komponen overlay search yang belum ada di §6.2.4 |
| **C — Header penuh, tetapi search menyusut saat digulir** | Satu header. Di halaman konten, search dimulai penuh lalu mengerut menjadi ikon setelah gulir melewati ambang | Satu komponen saja, dan search tetap hadir di layar pertama semua halaman. **Biaya:** menuntut JS + perubahan tinggi header saat gulir — risiko *layout shift* yang langsung memukul CLS < 0,1 (C2) bila tidak ditangani hati-hati |

---

### AUD-NAV-03 — Entry point keranjang tidak persisten dan tanpa badge hitung

**Prioritas P1 · Memblokir S6**

> ✅ **DITERAPKAN — opsi B.** Keranjang (badge 3) &amp; lonceng (badge 2) persisten di seluruh header publik. Klik lonceng &rarr; Toast **&ldquo;Fitur ini akan dibangun di Fase 2&rdquo;** &mdash; tidak menautkan ke halaman yang belum ada (REQ-NTF-06 ditunda).

**Temuan.** Ikon keranjang hanya muncul di `public/item-detail.html` [K]. Ia tidak ada di `homepage`, `item-list`, `store-detail`, `blog`, maupun halaman legal. Di area akun renter, "Keranjang" muncul di sidebar hanya pada 4 dari 11 halaman (lihat AUD-NAV-01).

Selain itu **tidak ada satu pun badge hitung** di seluruh prototipe. Kedua referensi [O] menampilkannya menonjol: Tokopedia 74 keranjang / 41 notifikasi / 3 pesan; Shopee 21 keranjang. Badge hitung bukan hiasan — ia adalah pengingat pekerjaan yang tertunda, dan di rentme ada beberapa yang bernilai tinggi: order menunggu pembayaran dengan tenggat 2 jam, order menunggu konfirmasi vendor dengan tenggat 1 jam (Instant Booking), dan dispute terbuka.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Keranjang persisten + badge hitung** | Ikon keranjang di semua header publik & app, dengan badge jumlah item | Menutup celah paling nyata dengan satu komponen. **Biaya:** badge memerlukan data cart di setiap render halaman, termasuk halaman statis yang ingin di-ISR (§3.3 S4b) — perlu diputuskan apakah badge dirender klien agar tidak merusak cache |
| **B — Keranjang + lonceng notifikasi, keduanya ber-badge** | Opsi A ditambah ikon notifikasi yang menghitung order butuh aksi | Paling dekat referensi dan paling berguna untuk alur rentme yang penuh tenggat. **Biaya:** REQ-NTF-06 (halaman Notification in-app) **ditunda** — badge tanpa halaman tujuan berarti mendesain tujuan baru di luar scope MVP, atau menautkannya ke daftar order yang sudah ada |
| **C — Keranjang persisten tanpa badge, hitung di sidebar** | Ikon keranjang di semua header tetapi polos; jumlah item ditampilkan sebagai angka di menu sidebar ("Keranjang · 3") | Menghindari masalah cache halaman publik sepenuhnya. **Biaya:** angka jadi tidak terlihat oleh guest yang sedang menelusuri katalog — persis kelompok yang paling perlu diingatkan |

---

### AUD-CMP-03 — Profil memakai form selalu-editable, bukan read-only + "Ubah"

**Prioritas P1 · Memblokir S1 (Autentikasi & Identitas)**

> ✅ **DITERAPKAN — opsi B.** Pola Shopee. Nama = input + `Simpan`; email &amp; telepon = read-only **tersamar** (`bu***********@gmail.com`, `+62 812-****-7890`) + pill `Terverifikasi` + `Ubah`; kata sandi **keluar dari form** menjadi tombol tersendiri dengan tanggal ubah terakhir.

**Temuan.** Ini temuan dengan bukti langsung terkuat, karena kedua screenshot [O] menunjukkan pola yang sama dan `renter/profile.html` melakukan kebalikannya.

| Aspek | Tokopedia [O] | Shopee [O] | `renter/profile.html` [K] |
|---|---|---|---|
| Email | Disamarkan + pill `Terverifikasi` + tautan `Ubah` | `mu***********@gmail.com` + `Ubah` | `<input value="budi.santoso88@gmail.com">` — **penuh, langsung editable** |
| Nomor HP | Disamarkan + pill `Terverifikasi` + `Ubah` | `***********60` + `Ubah` | `<input value="+62 812-3456-7890">` — **penuh, langsung editable** |
| Kata sandi | Tombol terpisah `Ubah Kata Sandi` | Menu sidebar `Ubah Password` | `<input type="password" value="••••••••">` **plus** tautan "Ubah kata sandi" — dua afordans yang bertabrakan |
| Penanda verifikasi | Menempel pada field | Menempel pada field | **Tidak ada** di halaman profil (hanya ada di `identification.html`) |

Tiga masalah mengalir dari sini. **Pertama**, REQ-AUTH-02 mewajibkan email dan telepon terverifikasi; menyajikannya sebagai input teks biasa menyiratkan perubahan bisa disimpan begitu saja, padahal mengubahnya harus memicu verifikasi ulang. **Kedua**, field kata sandi berisi titik-titik palsu adalah afordans bohong — tidak ada yang bisa disimpan dari sana. **Ketiga**, prototipe menampilkan PII lengkap di layar, sementara kedua referensi menyamarkannya secara default.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Read-only + "Ubah" per baris (pola Tokopedia)** | Seluruh baris profil menjadi `label · nilai · [pill verifikasi] · Ubah`. Tidak ada tombol Simpan global; setiap `Ubah` membuka alurnya sendiri. Email/telepon disamarkan | Paling dekat referensi; secara alami memaksa alur verifikasi ulang menjadi eksplisit. **Biaya:** setiap field butuh alur ubah tersendiri (modal atau halaman) — beberapa layar baru yang belum ada di PAGE-LIST.md |
| **B — Campuran seperti Shopee** | Field non-sensitif (nama) tetap input dengan satu tombol `Simpan`. Field terverifikasi (email, telepon) menjadi read-only tersamar + `Ubah`. Kata sandi keluar dari form menjadi tombol tersendiri | Kompromi yang terbukti dipakai produksi; hanya 2 alur ubah baru, bukan 5. **Biaya:** halaman memuat dua pola interaksi sekaligus, yang harus dijelaskan agar tidak terbaca sebagai inkonsistensi |
| **C — Mode baca / mode ubah** | Halaman default read-only dengan semua nilai tersamar; satu tombol `Ubah Profil` mengalihkan seluruh halaman ke mode form. Field terverifikasi tetap terkunci di dalam mode ubah dan punya tautan sendiri | Satu pola untuk seluruh halaman, tanpa layar tambahan. **Biaya:** menyimpang dari kedua referensi; peralihan mode menambah satu langkah untuk perubahan sepele, dan menuntut penanganan "batal" yang jelas |

---

### AUD-CMP-04 — Tidak ada stepper status horizontal pada detail order

**Prioritas P1 · Memblokir S8**

> ✅ **DITERAPKAN — opsi A.** `OrderStepper` 5 tahap tetap: Bayar &rarr; Konfirmasi &rarr; Serah-terima &rarr; Sewa &rarr; Selesai. Tahap 5 hanya `completed`. Jalur keluar memakai `.stepper-offtrack`. `Timeline` tetap sebagai riwayat (REQ-ORD-19).
>
> ✅ **KOREKSI DITERAPKAN (21 Agu 2026) — tone tahap 4 tidak seragam.** Penerapan awal menandai **seluruh** tahap 4 dengan `warning`. Itu salah: tahap 4 memuat lima status, dan salah satunya adalah keadaan normal.
>
> | Status di tahap 4 | Penanda | Alasan |
> |---|---|---|
> | `renting` | `.is-current` (**primary**) | Masa sewa berjalan adalah keadaan sehat dan merupakan mayoritas order di tahap ini. Menandainya `warning` membuat setiap sewa normal terbaca seolah bermasalah &mdash; tepat kesalahan semantik yang [AUD-CMP-01](#aud-cmp-01--warna-status-621-dipakai-untuk-atribut-non-status) larang. |
> | `overdueNegotiation` · `forfeited` · `dispute` · `returned`-belum-diinspeksi | `.is-current-warn` (**warning**) | Empat status ini tertahan atau menuntut tindakan, sehingga `warning` benar-benar menandai sesuatu. |
>
> **Aturan turunan:** tone tahap 4 ditentukan **status**, bukan nomor tahap. Perubahan: aturan ditulis di kepala blok `OrderStepper` (`components.css`); keterangan stepper di `renter/order-detail.html` &amp; `admin/order-detail.html` diperbaiki &mdash; keduanya berstatus `overdueNegotiation`, jadi `warning`-nya **tetap benar**, tetapi alasannya yang tercatat sebelumnya (&ldquo;tahap tidak dapat membedakan&rdquo;) sudah dihapus karena menyesatkan. Dua akibat lanjutan tercatat sebagai temuan baru: [AUD-22](#aud-22--satu-status-dua-warna-badge-antar-aktor) (badge `returned` masih hijau, bertabrakan dengan tone `warning`) dan [AUD-29](#aud-29--stepper-statis-tidak-mengikuti-state-switcher-16-status).

**Temuan.** Progres order hanya disajikan lewat komponen `Timeline` vertikal yang diletakkan di **sidebar kanan** `order-detail` (renter, vendor, admin) [K]. Timeline itu menampilkan riwayat — apa yang **sudah** terjadi — tetapi tidak menjawab pertanyaan yang lebih dulu muncul di kepala pengguna: *sekarang di tahap berapa, dan berapa tahap lagi sampai selesai?*

Tokopedia dan Shopee menempatkan stepper horizontal bertahap di **puncak** halaman detail order [P], dan pelacakan bertahap semacam itu memang berfungsi mengurangi ketidakpastian pengguna [V]. Untuk rentme kebutuhannya lebih besar daripada marketplace barang biasa, karena alurnya lebih panjang (16 status) dan bercabang (pickup vs delivery; normal vs overdue vs forfeited).

Perlu dicatat: `Timeline` **wajib tetap ada** — REQ-ORD-19 menuntut seluruh transisi tercatat dan halaman admin memerlukannya untuk audit. Temuan ini soal menambah ringkasan posisi, bukan mengganti riwayat.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Stepper horizontal 5 tahap tetap** | Ringkas 16 status menjadi 5 tahap tetap: *Bayar → Konfirmasi → Serah-terima → Sewa → Selesai*. Selalu 5 langkah, apa pun jalurnya. Timeline tetap di sidebar | Mudah dibaca, tinggi tetap, tidak pernah bergeser. **Biaya:** jalur menyimpang (overdue, forfeited, dispute) tidak punya tempat di 5 tahap itu — harus ditangani sebagai keadaan "keluar jalur" yang ditandai terpisah |
| **B — Stepper adaptif menurut jalur** | Tahap dihitung dari jalur order: pickup dan delivery menghasilkan rangkaian berbeda; masuk `overdueNegotiation` menyisipkan tahap tambahan berwarna `warning` | Menggambarkan keadaan sesungguhnya, termasuk percabangan yang justru paling membingungkan. **Biaya:** jumlah langkah berubah di tengah order — pengguna melihat "3 dari 5" berubah jadi "3 dari 6", yang terasa seperti mundur; juga lebih banyak kombinasi untuk diuji |
| **C — Ringkasan satu baris, bukan stepper** | Alih-alih stepper, satu baris tegas di puncak: badge status + kalimat "Tahap 3 dari 5 · Menunggu vendor mengirim · Tenggat 18j 20m" | Paling murah, tidak ada komponen baru, dan langsung membawa tenggat — informasi yang di rentme lebih mendesak daripada posisi tahap. **Biaya:** tidak memberi gambaran *keseluruhan* alur, sehingga pengguna baru tetap tidak tahu apa yang menanti setelah ini |

---

### AUD-LAY-02 — Entitas yang sama dirender dengan dua pola berbeda

**Prioritas P1 · Memblokir S8, S13**

> ✅ **DITERAPKAN — opsi A.** Aturan per area: area pengguna memakai `.list-row` (kartu-baris), CMS memakai `.table`. Pengecualian eksplisit: ledger &amp; daftar bernilai numerik **selalu** tabel di mana pun, karena kolom angka perlu sejajar (§6.2.2).

**Temuan.** Daftar order dirender dua cara berbeda tergantung aktor [K]:

| Halaman | Pola |
|---|---|
| `renter/order-list.html` | kartu-baris kustom (`.order-row`) |
| `vendor/order-list.html` | kartu-baris kustom (`.order-row`) |
| `admin/order-list.html` | **`.table`** |
| `renter/addresses.html` | kartu kustom (`.addr-card`) |
| `renter/balance.html`, `vendor/item-list.html`, `admin/withdrawal.html` | `.table` |

Pemisahan ini sebenarnya **dapat dibenarkan**: CMS memang lazim memakai tabel padat, sementara halaman pengguna memakai kartu. Yang menjadi masalah adalah pemisahan itu tidak pernah dinyatakan sebagai aturan, sehingga `renter/balance.html` memakai tabel sementara `renter/order-list.html` memakai kartu — dua halaman renter, dua pola, tanpa alasan tertulis. Tanpa aturan, sprint berikutnya akan menebak.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Aturan per area** | Nyatakan: area pengguna (renter/vendor) memakai kartu-baris; CMS memakai tabel. Kecualikan ledger dan daftar bernilai numerik yang **selalu** tabel di mana pun, karena kolom angka perlu sejajar (§6.2.2) | Aturan pendek, mudah diikuti, dan mengakui kebutuhan nyata data numerik. **Biaya:** perlu daftar pengecualian yang jelas, jika tidak "numerik" akan ditafsirkan bebas |
| **B — Aturan per jenis data** | Bukan per area, melainkan per sifat data: entitas kaya (order, item, alamat) → kartu; catatan transaksional (ledger, withdrawal, riwayat) → tabel. Berlaku sama di renter, vendor, dan admin | Konsisten lintas aktor; CMS order jadi kartu juga, memudahkan pemakaian ulang komponen. **Biaya:** menyimpang dari kelaziman CMS — admin yang memindai 100 order lebih terbantu tabel padat daripada kartu tinggi |
| **C — Satu komponen, dua kepadatan** | Satu komponen daftar dengan dua mode: `comfortable` (kartu, area pengguna) dan `compact` (tabel, CMS). Kolom yang sama, kepadatan berbeda | Satu komponen untuk dirawat; peralihan area tidak menuntut penulisan ulang. **Biaya:** komponen jadi lebih rumit dan harus mengakomodasi kolom yang tidak selalu relevan di kedua mode; termahal untuk dibangun di S0 |

---

### AUD-CON-02 — CSS per halaman melanggar aturan token §6.2

**Prioritas P1 · Memblokir S0**

> ✅ **DITERAPKAN — opsi B.** Token permukaan gelap ditambahkan (§6.2 **dilengkapi**, bukan direvisi): `--color-surface-inverse`, `--color-border-inverse`, `--color-fg-inverse*`, `--color-accent-inverse`. Seluruh hex hardcoded hilang. Pola berulang &ge;3 halaman pindah ke `components.css` (`.layout-rail`, `.state-switcher`, `.kpi-grid`, `.doc-viewer`, `.list-row`, `.upload-slot`); 36 aturan duplikat dihapus.

**Temuan.** §6.2 menyatakan tegas: *"Tidak ada nilai warna/spasi/font yang boleh ditulis langsung di komponen."* Prototipe melanggarnya secara terukur [K]:

| Pelanggaran | Jumlah |
|---|---|
| Blok `<style>` per halaman | **41 dari 42 halaman**, ~500 baris total (terbesar: `renter/order-detail.html` 27 baris, `vendor/item-wizard.html` 25) |
| Atribut `style=""` inline | **198** (public 77 · renter 51 · vendor 40 · admin 30) |
| Warna hex hardcoded di luar `assets/` | `#2A3441` ×27 · `#fff` ×13 · `#8B95A6` ×6 · `#fee` ×1 |
| `font-size` di luar skala §6.2.2 | `11px` ×9 · `28px` ×3 · `40px` · `44px` · `64px` |

`#2A3441` (garis pemisah sidebar) dan `#8B95A6` (label CMS) adalah kasus paling jelas: keduanya warna nyata yang dipakai berulang di banyak halaman tetapi **tidak pernah menjadi token**. Palet §6.2.1 memang tidak menyediakan warna untuk permukaan gelap — sidebar app-shell dibangun setelah palet ditetapkan, dan kekurangan itu ditambal ad-hoc di setiap file.

Sebagian `<style>` per halaman wajar untuk prototipe statis (tata letak khas satu halaman). Yang tidak wajar adalah **nilai warna dan ukuran** ikut tinggal di sana.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Lengkapi palet, tarik warna ke token** | Tambahkan token permukaan gelap (`--color-surface-inverse`, `--color-border-inverse`, `--color-fg-inverse-muted`) ke §6.2.1. Seluruh hex di halaman diganti token. Tata letak khas halaman **boleh** tetap di `<style>` | Menutup akar masalah — sekali ada tokennya, tidak ada alasan menulis hex lagi. **Biaya:** mengubah §6.2.1 yang berstatus final; perlu keputusan eksplisit bahwa penambahan ini pelengkap, bukan revisi palet |
| **B — Token + pemindahan pola berulang ke `components.css`** | Opsi A, ditambah memindahkan pola yang muncul di ≥3 halaman (`.layout` dua kolom, `.state-switcher`, `.kpi-grid`, `.doc-viewer`) menjadi kelas bersama | Mengurangi ~500 baris menjadi sepertiganya dan menghapus penyimpangan halus antar halaman yang menyalin pola serupa. **Biaya:** pekerjaan terbesar dari ketiga opsi; menambah kelas di luar §6.2.4 yang perlu didokumentasikan |
| **C — Biarkan, tandai sebagai utang prototipe** | Terima bahwa prototipe statis wajar punya CSS lokal. Cukup ganti hex menjadi token, dan catat sisanya sebagai utang yang tidak akan ikut ke produksi karena Next.js akan memakai Tailwind preset | Nol pekerjaan struktural; jujur bahwa prototipe bukan kode produksi. **Biaya:** `11px` dan pola tata letak yang menyimpang tetap menjadi rujukan visual saat implementasi — persis cara inkonsistensi menular dari prototipe ke produk |

---

### AUD-CMP-05 — Komponen `Tabs` tidak lengkap dan sebagian dekoratif

**Prioritas P1 · Memblokir S0**

> ✅ **DITERAPKAN — opsi A.** `Tabs` jadi komponen penuh dengan aturan tampil-panel di `components.css`, satu nama kelas `.tab-panel`, slot `t1`&ndash;`t4`. Diterapkan di 4 halaman dengan **panel nyata**. Angka tab dikoreksi agar cocok jumlah baris: renter/order-list 6/3/1/2, vendor/order-list 4/2/1/1, Vendor Withdrawal 4&rarr;**2**.

**Temuan.** `components.css` mendefinisikan `.tab-panel { display: none; }` **tanpa aturan apa pun yang menampilkannya kembali** — dan komentarnya mengakui itu: *"Aktifkan panel sesuai radio terpilih — dipasangkan lewat id unik per halaman di markup"* [K]. Komponen sengaja dibiarkan setengah jadi, dan akibatnya terlihat:

| Halaman | Yang terjadi |
|---|---|
| `vendor/dispute-list.html` | Menambal sendiri, memakai nama kelas **`.tabpanel`** (tanpa tanda hubung) — berbeda dari kelas bersama |
| `admin/withdrawal.html` | Menambal sendiri, juga `.tabpanel` |
| `renter/order-list.html` | Tab tampil (Semua 14 · Berjalan 3 · Perlu Perhatian 1 · Selesai 10) tetapi **tidak ada panel sama sekali** — mengklik tab tidak mengubah apa pun |
| `vendor/order-list.html` | Sama — tab murni dekoratif |

Dua halaman terpenting yang memakai tab justru tidak memfilter apa pun, sementara dua halaman lain memakai nama kelas yang tidak ada di sistem. Angka pada tab (14/3/1/10) juga tidak cocok dengan jumlah baris yang benar-benar ditampilkan (6 baris di `renter/order-list.html`).

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Lengkapi `Tabs` sebagai komponen CSS penuh** | Tetapkan satu pola resmi (radio + selector saudara) lengkap dengan aturan tampil di `components.css`, satu nama kelas, lalu terapkan ke empat halaman termasuk panel nyata untuk kedua `order-list` | Komponen §6.2.4 benar-benar selesai; semua halaman seragam. **Biaya:** pola radio menuntut `id` unik per halaman, sehingga CSS bersama harus menebak penamaan — rapuh, dan inilah alasan awal ia dibiarkan setengah jadi |
| **B — Tab sebagai tautan berparameter, bukan panel** | Tab bukan pengalih panel melainkan tautan (`?status=berjalan`) yang memuat daftar tersaring. Prototipe menyediakan file terpisah untuk 1–2 varian sebagai contoh | Sesuai perilaku produksi Next.js (filter = URL, dapat di-bookmark, ramah SEO); menghapus kebutuhan CSS akrobatik sepenuhnya. **Biaya:** menambah file prototipe untuk tiap varian, atau menerima bahwa sebagian tab tidak dapat dicoba di prototipe statis |
| **C — Pisahkan tab yang berfungsi dari tab yang ilustratif** | Pertahankan pola tambalan untuk tab yang benar-benar mengalihkan panel (`dispute-list`, `withdrawal`) dengan nama kelas dibetulkan; untuk `order-list`, ubah tab menjadi *chip filter* yang jelas-jelas ilustratif dan betulkan angkanya agar cocok dengan isi | Paling cepat menghapus kebohongan visual (angka yang tidak cocok, tab yang tidak bekerja). **Biaya:** meninggalkan dua pola tab berbeda di sistem, yang harus dijelaskan agar tidak jadi temuan berikutnya |

---

### AUD-LAY-03 — Satu breakpoint; tidak ada sticky CTA mobile

**Prioritas P2 · Memblokir — (menyentuh C2)**

> ✅ **DITERAPKAN — opsi B.** Tiga ambang (1200/860/640). Sidebar jadi **drawer** dengan tombol hamburger + backdrop di &le;860px. `.sticky-cta` di item-detail &amp; cart. **`shell-focus` (checkout) dikecualikan** lewat `.shell-focus .sticky-cta { display: none; }`.

**Temuan.** Seluruh sistem hanya punya **satu** `@media` — `max-width: 860px` di `components.css` [K]. Di bawah ambang itu, semua grid runtuh menjadi satu kolom sekaligus dan sidebar app-shell menjadi blok penuh di atas konten. Tidak ada penanganan khusus tablet, dan tidak ada perilaku mobile untuk elemen yang paling membutuhkannya.

`position: sticky` dipakai di tiga tempat — `.buy-box` (item-detail), `.filter-panel` (item-list), `.toc` (terms) — dan ketiganya didefinisikan di `<style>` per halaman, bukan sebagai pola bersama [K]. Ketiganya **berhenti bekerja** di bawah 860px tanpa pengganti.

Airbnb memindahkan kartu booking dari rail kanan menjadi **sticky bottom bar** di mobile [V]. Untuk rentme, elemen yang setara adalah `PriceBreakdown` + CTA "Tambah ke Keranjang" di `item-detail`, dan tombol aksi utama di `order-detail` — keduanya saat ini tergulung jauh ke bawah halaman di layar kecil.

Sidebar app-shell yang menjadi blok penuh di mobile juga berarti pengguna harus menggulir melewati 11 menu sebelum mencapai konten.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Tambah breakpoint + sticky bottom bar** | Tetapkan 3 ambang (640 / 860 / 1200). Di bawah 860px, `.buy-box` dan blok aksi `order-detail` menjadi bar melekat di bawah layar berisi harga total + satu CTA | Menutup celah paling berdampak pada konversi; sejalan dengan pola yang terverifikasi [V]. **Biaya:** bar melekat menutupi konten dan harus diberi ruang bawah; menambah pola baru yang perlu diuji di beberapa tinggi layar |
| **B — Sticky bottom bar + sidebar jadi drawer** | Opsi A ditambah: di mobile, sidebar app-shell menjadi drawer yang dibuka tombol hamburger, bukan blok penuh di atas konten | Menyelesaikan dua masalah mobile sekaligus; area akun jadi terpakai di ponsel — dan §7.2.4 memang mensyaratkan panduan bekerja di perangkat mobile. **Biaya:** drawer menuntut JS dan penanganan fokus/`Esc` agar tidak menjadi temuan aksesibilitas baru |
| **C — Perbaiki ambang saja, tunda pola mobile** | Pecah 860px menjadi beberapa ambang agar tata letak tidak runtuh sekaligus, tanpa menambah sticky bar atau drawer | Paling murah dan tidak menambah komponen. **Biaya:** membiarkan masalah yang sebenarnya — CTA dan harga tetap tidak terjangkau tanpa menggulir di layar kecil |

---

### AUD-MOT-01 — Nyaris tidak ada microinteraction; tanpa `prefers-reduced-motion`

**Prioritas P2 · Memblokir —**

> ✅ **DITERAPKAN — opsi B.** Token `--motion-fast/base/ease`. Transisi pada sidebar, tab, tabel, datepicker, paginasi, input, stepper. Tiga momen bermakna: `@keyframes toast-in/out`, `skeleton-loading`, dan **`price-flash`** pada `.price-breakdown .row.is-updated`. Seluruhnya tunduk pada guard `prefers-reduced-motion` global di `tokens.css`.

**Temuan.** Seluruh sistem hanya punya **2 deklarasi `transition`** [K]: pada `.btn` dan `.card-clickable`. Terdapat 13 aturan `:hover` dan **1** `@keyframes` (skeleton, yang tidak dipakai — lihat AUD-CMP-02).

Artinya elemen berikut berubah keadaan **seketika, tanpa transisi**: menu sidebar aktif, tab, baris tabel, tanggal di datepicker, paginasi, tautan footer, dan seluruh badge. Perubahan state yang mendadak membuat antarmuka terasa kasar, terutama pada elemen yang dipakai berulang seperti navigasi sidebar.

Tidak ada `@media (prefers-reduced-motion: reduce)` sama sekali di `tokens.css` maupun `components.css` [K]. Ini akan menjadi masalah begitu animasi ditambahkan — pengguna yang menyetel sistemnya untuk mengurangi gerakan tidak dihormati.

§6.1.1 menetapkan sikap yang relevan di sini: *"elemen interaktif menjelaskan, bukan menghias"*. Jadi temuan ini **bukan** ajakan menambah animasi dekoratif, melainkan menyoroti bahwa gerakan fungsional (umpan balik, perpindahan keadaan) pun belum ada.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Token durasi + transisi pada state interaktif** | Tambahkan `--motion-fast: 120ms` dan `--motion-base: 200ms` ke §6.2, terapkan pada hover/active/selected di sidebar, tab, tabel, datepicker, paginasi. Bungkus dengan `prefers-reduced-motion` | Konsisten, murah, dan sepenuhnya dalam semangat §6.1.1 — gerakan hanya menandai perubahan keadaan. **Biaya:** menambah dua token ke §6.2 yang berstatus final |
| **B — Opsi A + gerakan pada tiga momen bermakna** | Ditambah: skeleton saat memuat daftar, toast masuk-keluar, dan penekanan singkat pada `PriceBreakdown` ketika angkanya berubah (mis. saat tanggal atau kuantitas diubah) | Momen ketiga langsung melayani §6.1.2 P2 — perubahan harga jadi terlihat, bukan diam-diam. **Biaya:** menuntut `Toast` dan `Skeleton` diaktifkan lebih dulu (AUD-CMP-02); gerakan pada angka mudah berlebihan bila tidak dibatasi |
| **C — Hanya tambahkan `prefers-reduced-motion`** | Biarkan tingkat gerakan seperti sekarang; cukup pasang guard agar transisi yang ada dihormati | Nyaris nol pekerjaan, menutup celah aksesibilitas. **Biaya:** tidak menyelesaikan kekasaran perpindahan keadaan yang menjadi inti temuan |

---

### AUD-A11Y-01 — `outline:none` tanpa pengganti; ukuran teks di bawah skala

**Prioritas P2 · Memblokir — (menyentuh C1 & §6.2.1 WCAG AA)**

> ✅ **DITERAPKAN — opsi A.** Cincin fokus searchbar dipindahkan ke pembungkus lewat `.searchbar:focus-within` &mdash; tidak lagi hilang tanpa pengganti. Seluruh `font-size: 11px` naik ke `--text-xs`. Input tanpa label diberi `aria-label`; ikon emoji dekoratif diberi `aria-hidden="true"`.

**Temuan.** Dua masalah terpisah [K]:

1. **`components.css` baris 213** — `.searchbar input:focus { outline: none; }` menghapus cincin fokus **tanpa menggantinya**. Ini terjadi pada kontrol paling menonjol di setiap halaman publik, sehingga pengguna keyboard kehilangan jejak posisi tepat di elemen utama. (Aturan serupa di baris 43 untuk `.input` **tidak** bermasalah — ia mengganti outline dengan `box-shadow`.)
2. **`font-size: 11px` dipakai 9 kali**, di bawah `--text-xs` (12px) yang merupakan dasar skala §6.2.2. Muncul di `state-switcher`, label tab vendor, dan meta timestamp.

Selain itu, dari 152 elemen `<input>`, **33 tidak punya label sama sekali** — bukan `aria-label`, bukan `id` berpasangan `<label for>`, bukan pembungkus `<label>`. (119 sisanya berlabel dengan benar.) Sebagian besar yang bermasalah adalah input di dalam tabel dan baris filter.

`tokens.css` sudah memiliki `:focus-visible` global yang benar, dan `.skip-link` tersedia — jadi fondasinya ada; tiga celah di atas adalah penyimpangan darinya, bukan ketiadaan.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Perbaiki ketiganya sekarang** | Ganti `outline:none` searchbar dengan `box-shadow` senada baris 43; naikkan seluruh `11px` ke `--text-xs`; tambahkan `aria-label` pada 33 input | Menutup seluruh celah yang terukur, murah, dan menghapus tiga penyimpangan dari fondasi yang sudah benar. **Biaya:** menaikkan 11px→12px sedikit mengubah kepadatan `state-switcher` yang saat ini muat satu baris |
| **B — Perbaiki fokus & label; jadikan `11px` token resmi** | Dua perbaikan pertama seperti A, tetapi `11px` diakui sebagai token baru `--text-2xs` khusus meta/penanda | Mengakui kebutuhan nyata akan ukuran meta yang lebih kecil daripada isi. **Biaya:** menambah tingkat ke skala tipografi yang sengaja dibatasi; 11px tetap di bawah ambang keterbacaan yang lazim dan berisiko gagal audit kontras/ukuran |
| **C — Tunda ke gerbang aksesibilitas otomatis** | Catat ketiganya sebagai temuan, serahkan perbaikan ke S14 ketika pemeriksaan aksesibilitas Playwright (§6.2.1) benar-benar berjalan dan dapat memverifikasi | Menghindari perbaikan manual yang mungkin meleset; alat akan menemukan lebih banyak daripada audit mata. **Biaya:** ketiganya sudah **diketahui** sekarang — menundanya berarti ia ikut tersalin ke komponen produksi lebih dulu, lalu diperbaiki di banyak tempat |

---

### AUD-A11Y-02 — 30 dari 42 halaman tidak punya `<h1>`

**Prioritas P2 · Memblokir — (menyentuh C3)**

> ✅ **DITERAPKAN — opsi C.** `<h1 class="page-title">` dirender shell di `app-topbar`; isi halaman mulai `<h2>`. Halaman auth memakai `<h1 class="h4">`. Tingkat semantik dipisah dari ukuran visual lewat kelas `.h1`&ndash;`.h6`. **42/42 halaman kini punya `<h1>`** (sebelumnya 12/42).

**Temuan.** Seluruh 12 halaman publik memiliki tepat satu `<h1>`. Seluruh **30** halaman renter, vendor, admin, dan auth **tidak punya `<h1>` sama sekali** — judul halaman dimulai dari `<h2>` [K].

Dampaknya terbatas untuk SEO, karena 30 halaman itu memang `noindex` (area akun & CMS). Tetapi dampaknya nyata untuk **struktur dokumen dan pembaca layar**: navigasi berbasis heading tidak menemukan judul halaman, dan outline dokumen dimulai dari tingkat kedua tanpa induk.

Ini juga inkonsistensi murni: `public/login.html` dan `public/register.html` memakai `<h2>` untuk judul kartu auth, sementara `public/verify-phone-otp.html` — halaman sejenis dalam alur yang sama — juga `<h2>`, padahal `public/homepage.html` dan `public/terms.html` memakai `<h1>`. Ketiga halaman auth itu satu keluarga, dan diperlakukan berbeda dari saudara publiknya.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Judul halaman selalu `<h1>`** | Setiap halaman punya tepat satu `<h1>` sebagai judulnya; heading di dalamnya turun satu tingkat | Benar secara semantik, seragam, dan menghapus pengecualian. **Biaya:** menyentuh 30 file; ukuran visual `<h1>` (36px) terlalu besar untuk judul CMS, sehingga perlu kelas penyesuai ukuran — memisahkan tingkat heading dari ukurannya |
| **B — `<h1>` visual tersembunyi + judul tampak tetap `<h2>`** | Tambahkan `<h1 class="visually-hidden">` berisi judul halaman; tampilan tetap seperti sekarang | Menyelesaikan outline dokumen tanpa menyentuh satu piksel pun; kelas `.visually-hidden` sudah ada di `tokens.css`. **Biaya:** dua judul di markup untuk satu judul yang dilihat — mudah menyimpang bila kelak diedit terpisah |
| **C — `<h1>` di app-shell, bukan di halaman** | Judul halaman dirender sekali oleh shell (di `app-topbar`) sebagai `<h1>`; isi halaman mulai dari `<h2>` | Sekali kerja untuk semua halaman, dan menempatkan judul di tempat yang secara visual memang berperan sebagai judul. **Biaya:** menuntut shell menerima judul sebagai parameter — wajar di Next.js, tetapi di prototipe statis berarti tetap menyentuh 30 file |

---

### AUD-CMP-06 — Kuantitas memakai `<select>`, bukan stepper

**Prioritas P2 · Memblokir —**

> ✅ **DITERAPKAN — opsi A.** `.qty-stepper` &minus;&nbsp;n&nbsp;+ menggantikan `<select>` di item-detail &amp; cart. Tombol nonaktif pada batas, disertai teks batas stok eksplisit (&ldquo;maks. 2 unit tersedia untuk 18&ndash;20 Sep 2026&rdquo;). `role="group"` + `aria-label` per tombol.

**Temuan.** Pemilih kuantitas di `public/item-detail.html` dan `renter/cart.html` memakai `<select>` dengan opsi teks penuh [K]:

```
<select id="qty" class="select"><option>1 unit</option><option>2 unit</option></select>
```

Tiga masalah. **Pertama**, marketplace lazim memakai stepper `− n +` untuk kuantitas [P] — lebih cepat untuk perubahan kecil, yang merupakan mayoritas kasus. **Kedua**, opsi dituliskan manual sehingga urutannya tidak konsisten: satu baris cart menampilkan `1 unit, 2 unit`, baris lain `2 unit, 1 unit`. **Ketiga**, batas atas tertanam di markup, sehingga tidak terbaca hubungannya dengan stok tersedia — padahal `item-detail.html` di halaman yang sama menyatakan "1 dari 2 unit tersedia".

Dampaknya terbatas (bukan penghalang transaksi), tetapi ia menyentuh §6.1.2 P1: kontrol seharusnya menyatakan batasnya sendiri.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Stepper `− n +` dengan batas stok terlihat** | Ganti select menjadi stepper; tombol `+` nonaktif pada batas, disertai teks "maks. 2 unit tersedia untuk tanggal ini" | Sesuai pola lazim, dan batas stok menjadi eksplisit — mendukung §6.1.2 P4. **Biaya:** komponen baru di luar §6.2.4; stepper butuh penanganan keyboard dan `aria-live` agar perubahan terbaca |
| **B — Pertahankan `<select>`, betulkan isinya** | Tetap select, tetapi opsi dibangkitkan dari stok (bukan ditulis manual), urutan selalu menaik, dan label memuat batas: "2 unit (maks.)" | Perubahan paling kecil, tanpa komponen baru, dan sudah menghapus dua dari tiga masalah. **Biaya:** tetap kurang nyaman untuk kuantitas kecil, dan select panjang bila stok besar |
| **C — Stepper untuk cart, select untuk halaman item** | Stepper di cart (tempat penyesuaian sering terjadi); select di halaman item (tempat kuantitas dipilih sekali) | Menyesuaikan kontrol dengan frekuensi pemakaian nyata. **Biaya:** dua kontrol untuk satu konsep — persis jenis inkonsistensi yang diaudit dokumen ini |

---

### AUD-NAV-04 — Tidak ada bar konteks lokasi/alamat persisten

**Prioritas P2 · Memblokir —**

> ✅ **DITERAPKAN — opsi B.** Tanpa bar global. Tombol lokasi dipertegas (latar `primary-tint`), `item-list` memakai chip wilayah yang dapat dihapus + pernyataan bahwa filter **menyembunyikan** hasil. **Tambahan:** `.reach-box` di item-detail &amp; store-detail menjawab jarak &amp; keterjangkauan eksplisit (4,2&nbsp;km, tarif per zona, estimasi antar).

**Temuan.** Tokopedia menampilkan bar tersendiri di bawah header: "📍 Dikirim ke **Rumah Muhammad Royhan** ⌄" [O] — alamat aktif diangkat ke level global, terlihat di setiap halaman.

Di rentme, konteks setara ada tetapi tersebar [K]: filter lokasi berada **di dalam** search bar (`📍 Jakarta Selatan`) di 4 halaman publik; alamat pengiriman baru muncul di `checkout.html`; dan `item-list.html` menyatakan penyaringan wilayah sebagai teks kecil di kepala daftar.

Untuk rentme relevansinya lebih tinggi daripada marketplace barang biasa, karena REQ-SRC-01 menetapkan item di luar wilayah terpilih **tidak muncul sama sekali**. Pengguna yang tidak menyadari filter wilayahnya aktif akan menyimpulkan katalog rentme kosong, padahal ia sedang melihat satu kota saja. Filter yang menyembunyikan hasil perlu lebih terlihat daripada filter yang sekadar mengurutkan.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Bar konteks global di bawah header** | Bar tipis berisi wilayah aktif + alamat pengiriman terpilih, tampil di semua halaman publik & renter, dapat diklik untuk mengubah | Paling dekat referensi [O]; menghapus seluruh ambiguitas tentang mengapa hasil tersaring. **Biaya:** satu baris tetap yang memakan ruang vertikal di setiap halaman, termasuk halaman yang tidak terpengaruh wilayah (legal, blog) |
| **B — Perkuat penanda wilayah di tempatnya sekarang** | Tanpa bar baru. Tombol lokasi di search bar dibuat lebih menonjol, dan `item-list` menampilkan chip wilayah yang dapat dihapus tepat di atas hasil — sejajar dengan chip filter lain | Tidak menambah elemen kerangka; chip yang dapat dihapus adalah cara lazim menyatakan "penyaringan sedang aktif". **Biaya:** konteks tetap tidak terlihat di halaman detail item dan toko, tempat pertanyaan "apakah ini terjangkau dari lokasi saya" justru muncul |
| **C — Bar konteks hanya pada halaman yang terpengaruh** | Bar muncul di halaman katalog, detail item, toko, cart, dan checkout — tidak di blog, legal, atau panduan | Kompromi: konteks hadir persis di tempat ia bermakna, tanpa mengganggu halaman baca. **Biaya:** kerangka jadi berbeda antar halaman publik — menambah varian header, yang bertabrakan dengan AUD-NAV-02 |

---

## E. Yang Sudah Selaras — Tidak Perlu Diubah

Audit yang hanya memuat masalah akan menyesatkan prioritas. Berikut yang sudah benar dan sebaiknya **dipertahankan** saat opsi di atas dipilih:

| Aspek | Bukti |
|---|---|
| **Transparansi harga** | `PriceBreakdown` dipakai di 8 halaman dengan komponen lengkap (sewa + fee + ongkir + deposit) sejak layar pertama — persis pola yang membuat Airbnb dijadikan rujukan [V], dan sesuai §6.1.2 P2 |
| **Format uang** | 152 nominal, seluruhnya konsisten `Rp` + pemisah titik, dan seluruhnya memakai `JetBrains Mono` lewat kelas `.mono`/`.money` sesuai §6.2.2 |
| **Fondasi aksesibilitas** | `:focus-visible` global, `.skip-link`, dan `.visually-hidden` sudah ada di `tokens.css` — tiga hal yang paling sering justru tidak ada. 119 dari 152 input berlabel benar |
| **Struktur token** | `tokens.css` memetakan §6.2 satu-per-satu tanpa penyimpangan, termasuk pemetaan lima kelompok status §6.2.1 — masalahnya ada pada pemakaian (AUD-CMP-01), bukan definisinya |
| **Data contoh** | Nama, harga, dan tanggal saling konsisten lintas halaman; order `#RM-20260810-0055` identik di tiga halaman berbeda. Ini yang membuat audit label status di atas bahkan mungkin dilakukan |
| **Tautan internal** | Seluruh tautan antar-halaman resolve; tautan yang menggantung hanya menuju 24 halaman yang memang sengaja di-skip di PAGE-LIST.md |
| **Prinsip "state, bukan halaman"** | 16 status order dalam satu file adalah keputusan yang tepat untuk prototipe — ia membuat perbandingan antar-status dapat dilakukan sekaligus, yang justru mengungkap AUD-CON-01 |

---

## F. Catatan untuk Pengambilan Keputusan

Empat temuan P0 tidak sepenuhnya berdiri sendiri, dan urutan memutuskannya berpengaruh:

1. **AUD-CMP-01** (semantik badge) sebaiknya diputuskan **sebelum** AUD-CON-01 (label status), karena pilihan warna menentukan berapa banyak label yang butuh pembeda tambahan.
2. **AUD-NAV-01** (sidebar kanonik) menentukan bentuk `AppShell`, yang menjadi prasyarat AUD-LAY-01 (shell cart/checkout) dan AUD-A11Y-02 opsi C.
3. **AUD-CMP-02** (Toast/Empty/Skeleton) bersinggungan dengan AUD-MOT-01 opsi B — bila keduanya dipilih, kerjakan CMP-02 lebih dulu.
4. **AUD-CON-02 opsi A** mengusulkan penambahan token ke §6.2.1 yang berstatus final. Ini perlu keputusan eksplisit apakah §6.2 boleh **dilengkapi** (bukan direvisi) ketika kebutuhan nyata muncul dari implementasi — pertanyaan yang akan berulang di sprint berikutnya, sehingga lebih baik dijawab sekarang sebagai kebijakan, bukan per kasus.

Tidak ada temuan di dokumen ini yang menuntut perubahan aturan bisnis. Seluruhnya berada di lapisan presentasi, dan tidak satu pun mengubah cakupan halaman yang sudah ditetapkan di [PAGE-LIST.md](../PAGE-LIST.md).

---

## G. Audit Lanjutan — Temuan Baru (21 Agu 2026)

*Audit kedua atas 42 halaman yang sama, dijalankan setelah 18 temuan §D dan dua koreksi di atas diterapkan. Pertanyaannya berbeda dari audit pertama: bukan lagi "apa yang menyimpang dari pola marketplace", melainkan **"penyimpangan baru apa yang lahir dari 18 keputusan itu sendiri"**. Seluruh angka di bawah [K] — hasil pembacaan file, bukan kesan.*

> **Seluruh 11 temuan sudah diterapkan.** Urutan pengerjaan mengikuti §H: AUD-22+AUD-23 digabung lebih dulu (keduanya memperluas Kamus Status), AUD-19 mendahului AUD-26 (memindahkan halaman ke kelas bersama menghapus sebagian nilai mentah tanpa pekerjaan terpisah), dan AUD-29 dikerjakan terakhir karena tone steppernya diproyeksikan dari kolom `kelas_badge` hasil AUD-22. Opsi yang tidak dipilih sengaja dipertahankan apa adanya sebagai catatan pertimbangan.

Sebelas temuan. Tujuh di antaranya **hanya mungkin ada karena** salah satu dari 18 keputusan diterapkan — kolom **Berasal dari** menamai keputusan induknya.

| Prioritas | ID | Ringkas | Berasal dari | Status |
|---|---|---|---|---|
| **P1** | AUD-19 | Pola bersama ada tetapi 12 halaman menyalinnya secara lokal — tata letak tidak runtuh di mobile | AUD-CON-02, AUD-LAY-03 | ✅ **Diterapkan** |
| **P1** | AUD-20 | 28 dari 42 Toast memakai judul generik "Perubahan tersimpan" tanpa hubungan ke aksi halaman | AUD-CMP-02 | ✅ **Diterapkan** |
| **P1** | AUD-21 | `aria-label` menimpa `<label>` terlihat pada 24 kontrol; 18 kontrol masih tanpa nama | AUD-A11Y-01 | ✅ **Diterapkan** |
| **P1** | AUD-22 | Satu status order tampil dua warna badge berbeda tergantung aktor | AUD-CON-01, AUD-CMP-04 | ✅ **Diterapkan** |
| **P1** | AUD-23 | Kamus status tidak menjangkau keluarga `badge-attr` — `pendingVerification` kembali punya 5 varian | AUD-CON-01 × AUD-CMP-01 | ✅ **Diterapkan** |
| **P2** | AUD-24 | Tombol search header ramping menunjuk overlay yang tidak pernah dibangun — 5 tombol mati | AUD-NAV-02 | ✅ **Diterapkan** |
| **P2** | AUD-25 | `shell-focus` punya jalan keluar kedua; `reschedule.html` tidak jadi memakainya | AUD-LAY-01 | ✅ **Diterapkan** |
| **P2** | AUD-26 | 12 hex + 3 rgba + 2 durasi mentah tersisa di `components.css`; 11 heading menyetel ukuran inline | AUD-CON-02, AUD-MOT-01, AUD-A11Y-02 | ✅ **Diterapkan** |
| **P2** | AUD-27 | 10 aksi destruktif tanpa konfirmasi; dua mekanisme berbeda untuk menyembunyikan modal | AUD-CMP-02 | ✅ **Diterapkan** |
| **P2** | AUD-28 | Dua menu sidebar admin menunjuk file yang sama; penanda aktif jadi ambigu | AUD-NAV-01 | ✅ **Diterapkan** |
| **P2** | AUD-29 | Stepper statis tidak mengikuti `state-switcher` — tone tahap 4 bertentangan setelah koreksi | AUD-CMP-04 | ✅ **Diterapkan** |

---

### AUD-19 — Pola bersama ada, tetapi 12 halaman menyalinnya secara lokal

**Prioritas P1 · Memblokir S0 (AppShell & layout primitives)**

> ✅ **DITERAPKAN — opsi B.** 12 salinan grid lokal dihapus dan diganti keluarga bersama: `.layout-rail` (cart, admin/order-detail, admin/id-verification-detail, vendor/store-holidays, store-detail), `.layout-rail-wide` (checkout, renter &amp; vendor order-detail), `.layout-rail-narrow` (renter/dispute-detail, vendor/item-calendar), `.layout-aside-left` (item-list, terms), dan **`.layout-rail-fluid` (baru, `1.5fr 1fr`)** untuk `item-detail` yang railnya proporsional. Tiga sticky lokal memakai `.rail-sticky`. Atribut inline di `renter/checkout.html` dihapus. Verifikasi: **0** definisi `.layout` per halaman, **0** `position: sticky` di blok `<style>`; ketiga blok `@media` kini menyebut `.layout-rail-fluid` juga.

**Temuan.** AUD-CON-02 opsi B memindahkan pola berulang ke `components.css`, dan AUD-LAY-03 opsi B menambahkan tiga ambang responsif yang menempel pada pola-pola itu. Keduanya berhasil dibangun — tetapi sebagian besar halaman tidak memakainya, dan menyalin ulang polanya di blok `<style>` masing-masing [K]:

| Pola bersama | Didefinisikan | Dipakai | Disalin lokal |
|---|---|---|---|
| `.layout-rail` / `-wide` / `-narrow` | `components.css:511–513` | **1** halaman (`cart`) | **9** halaman mendefinisikan `.layout { display:grid; grid-template-columns: 1fr NNNpx }` sendiri |
| `.rail-sticky` | `components.css:515` | **1** halaman (`cart`) | **3** halaman menulis `position: sticky; top: 80px` sendiri |

Sembilan penyalin `.layout`: `renter/order-detail` (`1fr 360px`), `vendor/order-detail` (`1fr 360px`), `admin/order-detail` (`1fr 340px`), `admin/id-verification-detail` (`1fr 340px`), `renter/dispute-detail` (`1fr 300px`), `vendor/item-calendar` (`1fr 300px`), `vendor/store-holidays` (`1fr 320px`), `public/store-detail` (`1fr 320px`), `public/item-detail` (`1.5fr 1fr`). Tiga penyalin sticky: `public/item-detail` (`.buy-box`), `public/item-list` (`.filter-panel`), `public/terms` (`.toc`).

**Akibatnya bukan kosmetik.** Aturan responsif ditulis untuk nama kelas bersama:

```
@media (max-width: 860px) { .layout-rail, .layout-rail-wide, .layout-rail-narrow { grid-template-columns: 1fr; } .rail-sticky { position: static; } }
```

Karena kesembilan halaman memakai nama `.layout` — bukan `.layout-rail` — **tidak satu pun runtuh menjadi satu kolom di bawah 860px**. Rail 300–360px tetap dipaksa berdampingan di layar 375px. Hal yang sama berlaku pada ketiga sticky: AUD-LAY-03 mencatat bahwa ketiganya "berhenti bekerja di bawah 860px"; setelah perbaikan, ketiganya justru **tetap bekerja** dan menempel di layar kecil, karena reset `position: static` tidak pernah menyentuh nama kelas lokalnya.

Kasus terburuk ada di `renter/checkout.html:44`, yang memakai kelas bersama **dan** menimpanya dengan atribut inline:

```html
<div class="layout-rail-wide" style="display:grid;grid-template-columns:1fr 380px;gap:var(--space-7);align-items:start;">
```

`.layout-rail-wide` sendirian hanya menyetel `grid-template-columns` — `display:grid` ada di `.layout-rail` yang tidak ikut dipasang, sehingga atribut inline itu menambal kelas yang setengah dipakai. Dan karena atribut inline mengalahkan seluruh aturan `@media`, **checkout adalah satu-satunya halaman yang secara struktural tidak dapat runtuh** di layar apa pun. Halaman pembayaran adalah tempat paling mahal untuk kehilangan tata letak mobile.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Ganti nama kelas lokal menjadi kelas bersama** | Sembilan halaman memakai `.layout-rail`/`-narrow`/`-wide`; tiga sticky memakai `.rail-sticky`; atribut inline di `checkout` dihapus dan digantikan `class="layout-rail layout-rail-wide"` | Menutup seluruh celah dengan mengubah nama, bukan menambah CSS; seluruh aturan responsif langsung berlaku. **Biaya:** lebar rail dipaksa ke tiga nilai kanonik (300/340/380px), sehingga `item-detail` (`1.5fr 1fr`, proporsional bukan tetap) tetap butuh perlakuan sendiri |
| **B — Kelas bersama + satu varian proporsional** | Opsi A ditambah `.layout-rail-fluid { grid-template-columns: 1.5fr 1fr; }` untuk `item-detail`, ikut dalam daftar `@media` yang sama | Semua halaman dua kolom memakai satu keluarga, termasuk yang proporsional; tidak ada lagi alasan menulis grid lokal. **Biaya:** satu kelas lagi untuk dirawat, dan perlu aturan tertulis kapan memilih rail tetap vs proporsional |
| **C — Aturan `@media` diperluas ke nama lokal** | Biarkan halaman memakai `.layout`; tambahkan `.layout` ke daftar selector di ketiga blok `@media` | Perubahan paling kecil, tidak menyentuh 12 file. **Biaya:** `.layout` adalah nama generik yang berbeda arti di tiap halaman (lebar rail berbeda-beda) — CSS bersama jadi mengklaim nama yang tidak dimilikinya, dan atribut inline di `checkout` tetap tidak tersentuh |

---

### AUD-20 — 28 dari 42 Toast memakai judul generik yang tidak berhubungan dengan aksi halamannya

**Prioritas P1 · Memblokir S0 (komponen `Toast`), S8**

> ✅ **DITERAPKAN — opsi A.** **Peta Aksi &rarr; Toast** ditulis di README, sejajar Kamus Status. Setiap Toast dipasang `hidden` dan dimunculkan tombol aksinya; varian `danger` ditambahkan untuk aksi yang bisa gagal (checkout, KYC, stok, penarikan, OTP, keranjang, admin baru). Enam halaman daftar/baca kehilangan Toast aksinya karena tidak punya aksi tulis &mdash; cakupan bukan lagi ukurannya. Verifikasi: judul &ldquo;Perubahan tersimpan&rdquo; **28 &rarr; 0**; 57 toast dengan **48 judul unik**; **0** toast tanpa pemicu. Label aksi berbahasa Inggris (`Decline Order`, `Start Rental`, `Approve`, `Mark Paid`, `Retry`, `Edit`) ikut dinormalkan agar sebaris dengan tabel.

**Temuan.** AUD-CMP-02 opsi B menargetkan "Toast di 42/42 halaman", dan target itu **tercapai secara hitungan** [K]. Yang tidak ikut diputuskan adalah *isinya*. Hasilnya satu judul yang sama dipakai di mana-mana:

| Judul Toast | Jumlah halaman |
|---|---|
| **"Perubahan tersimpan"** | **28** |
| "Notifikasi" (Fase 2, dipicu lonceng) | 8 |
| Judul spesifik yang benar-benar cocok dengan aksinya | **6** — `cart` ("Keranjang diperbarui"), `item-detail` ("Ditambahkan ke keranjang"), `checkout` ("Alamat diperbarui"), `verify-phone-otp` ("Kode terkirim"), `register` ("Email sudah terdaftar"), `store-create` ("Belum dapat membuka toko") |

"Perubahan tersimpan" dipasang tanpa memeriksa apakah halaman itu punya aksi simpan. Contoh yang paling jelas [K]:

| Halaman | Aksi nyata di halaman | Toast yang terpasang |
|---|---|---|
| `admin/dashboard.html` | tidak ada — halaman baca | "Perubahan tersimpan" |
| `renter/order-list.html`, `vendor/order-list.html`, `admin/order-list.html` | tidak ada — daftar | "Perubahan tersimpan" |
| `renter/dispute-create.html` | mengajukan dispute (create) | "Perubahan tersimpan" |
| `renter/review-form.html` | mengirim ulasan (create) | "Perubahan tersimpan" |
| `vendor/item-wizard.html` | mempublikasikan item (create) | "Perubahan tersimpan" |
| `renter/identification.html` | mengunggah KTP untuk ditinjau (create) | "Perubahan tersimpan" |
| `vendor/order-detail.html` | Konfirmasi / Tolak order (transisi status) | "Perubahan tersimpan" |
| `admin/id-verification-detail.html` | Setujui / Tolak KYC (transisi status) | "Perubahan tersimpan" |
| `renter/withdrawal.html` | mengajukan penarikan dana (create) | "Perubahan tersimpan" |

Tiga hal ikut hilang bersamanya. **Pertama**, tidak ada satu pun Toast untuk aksi **hapus**, padahal ada 10 tombol "Hapus" di 4 halaman (lihat AUD-27). **Kedua**, `toast-danger` hanya muncul di 1 halaman (`register`) — jadi 41 halaman tidak menggambarkan bagaimana kegagalan dilaporkan, termasuk kegagalan yang sudah dirancang di tempat lain seperti 409 Availability Conflict yang dipertunjukkan di `panduan.html`. **Ketiga**, mekanismenya tidak konsisten: `toast-phase2` (lonceng) memakai `hidden` + `onclick`, sedangkan 42 Toast spesimen **selalu tampil sejak halaman dimuat** dan tidak terhubung ke tombol mana pun. `role="status" aria-live="polite"` pada elemen yang sudah ada saat *load* tidak pernah diumumkan pembaca layar — jadi wiring-nya juga salah secara aksesibilitas, bukan hanya secara naratif.

Ini P1 karena §6.1.2 P1 menuntut antarmuka menyatakan akibat aksinya, dan karena judul Toast akan menjadi string produksi yang dipakai ulang di REQ-NTF-01. "Perubahan tersimpan" untuk order yang baru saja **ditolak vendor** bukan sekadar kurang tepat — ia salah.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Peta aksi → Toast, seperti kamus status** | Satu tabel `aksi → {jenis, judul, isi}` di README, sejajar dengan Kamus Status AUD-CON-01. Setiap tombol create/update/delete di 42 halaman menunjuk baris di tabel itu. Sertakan varian gagal untuk aksi yang bisa gagal | Konsisten dengan mekanisme yang sudah dipilih untuk status, jadi tidak ada pola baru untuk dipelajari; string siap dipakai ulang di email/notifikasi. **Biaya:** tabel terbesar di dokumen ini (± 40 aksi × hingga 2 varian), dan harus dijaga sinkron saat aksi bertambah |
| **B — Toast dipicu tombol, judul mengikuti kata kerja tombolnya** | Tanpa tabel terpusat: setiap Toast dipasang `hidden` dan di-`onclick` dari tombolnya, dengan judul diturunkan langsung dari label tombol ("Ajukan Dispute" → "Dispute diajukan"). Halaman tanpa aksi tulis kehilangan Toast-nya | Menghapus Toast yang tidak punya pemicu sekaligus membetulkan wiring `aria-live`; aturan cukup satu kalimat. **Biaya:** cakupan turun dari 42/42 ke ± 30 halaman — angka yang tadinya dijadikan bukti keberhasilan AUD-CMP-02, sehingga perlu dinyatakan bahwa cakupan bukan lagi ukurannya |
| **C — Tiga judul kanonik menurut jenis operasi** | Cukup tiga: "Tersimpan" (update), "Dibuat" (create), "Dihapus" (delete) — plus varian `danger` untuk gagal. Detail spesifik masuk ke baris isi, bukan judul | Paling murah dan paling sulit menyimpang; menyelesaikan masalah terbesar (judul yang salah) tanpa 40 baris tabel. **Biaya:** judul kehilangan ketegasan yang berguna — "Dibuat" untuk pengajuan dispute lebih lemah daripada "Dispute diajukan", dan itu justru momen ketika pengguna paling ingin kepastian |

---

### AUD-21 — `aria-label` menimpa `<label>` yang terlihat pada 24 kontrol

**Prioritas P1 · Memblokir S0, S14 (gerbang aksesibilitas) · menyentuh C1**

> ✅ **DITERAPKAN — opsi A.** `<label for>` + `id` dipasangkan pada **39** kontrol; **27** `aria-label` yang menimpa label terlihat dihapus; kontrol tanpa label terlihat diberi `aria-label` yang menamai fungsinya (&ldquo;Saring menurut status order&rdquo;, &ldquo;Alasan penolakan&rdquo;, &ldquo;Ulasan untuk item&rdquo;). Verifikasi: **103/103** kontrol bernama, **0** tanpa nama, **0** `aria-label` yang bertentangan dengan label terlihat, **0** id duplikat di 42 halaman. Pelanggaran WCAG 2.5.3 *Label in Name* tertutup.

**Temuan.** AUD-A11Y-01 opsi A memerintahkan "tambahkan `aria-label` pada 33 input". Perintah itu dijalankan secara harfiah: `aria-label` diisi dari **`placeholder` atau `value`** kontrolnya. Pada kontrol yang memang tidak punya label, itu benar. Pada kontrol yang **sudah punya `<label>` terlihat**, itu merusaknya — karena `aria-label` **mengalahkan** label terkait, sehingga nama yang diumumkan pembaca layar bukan lagi nama yang terlihat di layar [K]:

| Berkas | Terlihat di layar | Diumumkan pembaca layar |
|---|---|---|
| `vendor/item-wizard.html:120` | **Kuantitas** | "2" |
| `vendor/item-wizard.html:126` | **Min. Rent Duration** | "1 hari" |
| `vendor/item-wizard.html:133` | **Harga /hari** | "Rp150.000" |
| `renter/addresses.html:91` | **Label alamat** | "mis. Rumah, Kantor" |
| `renter/addresses.html:97` | **Kode pos** | "12730" |
| `vendor/store-holidays.html:80` | **Tanggal** | "2026-09-19" |
| `vendor/stock-management.html:111` | **Jumlah unit hilang** | "0" |
| `admin/admin-users.html:116` | **Email** | "admin@rentme.id" |

**24 kontrol** terkena pola ini, tersebar di 9 halaman. Ini melanggar WCAG 2.5.3 *Label in Name* (AA) — persis kelas kepatuhan yang §6.2.1 targetkan — dan lebih merugikan daripada keadaan sebelum diperbaiki: input tanpa nama setidaknya membuat pembaca layar membacakan konteks di sekitarnya, sementara `aria-label` yang salah **memberi jawaban yang percaya diri dan keliru**. Pengguna perintah suara yang mengucapkan "Kuantitas" tidak akan menemukan field bernama "2".

Penyebabnya juga terbaca: `<label>` di prototipe ditulis tanpa atribut `for`, dan input tanpa `id` — sehingga keduanya tidak pernah terhubung, dan `aria-label` dipakai sebagai jalan pintas alih-alih memasangkan keduanya.

Selain itu **18 kontrol masih sepenuhnya tanpa nama** [K] (dari 98 kontrol non-radio/checkbox): 8 `<select>` filter dan 10 `<textarea>`, antara lain `admin/order-list.html:75–76`, `renter/review-form.html:78,84`, `admin/order-detail.html:120` (catatan wajib yang "tercatat permanen di riwayat status").

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Pasangkan `<label for>` + `id`, hapus seluruh `aria-label` yang menimpa** | Setiap `<label>` terlihat mendapat `for`, setiap kontrol mendapat `id` unik. 24 `aria-label` yang menimpa dihapus. 18 kontrol tanpa label terlihat mendapat `aria-label` yang benar-benar menamai fungsinya ("Filter status", "Alasan penolakan") | Cara HTML yang benar: klik label memindahkan fokus, nama terlihat = nama terumumkan, dan tidak ada dua sumber kebenaran. **Biaya:** menyentuh ± 40 kontrol di 15 file, dan menuntut `id` unik yang harus dijaga tidak bentrok di halaman dengan banyak form |
| **B — Bungkus input di dalam `<label>`** | Alih-alih `for`/`id`, jadikan `<label>` induk dari kontrolnya (`<label>Kuantitas <input></label>`). `aria-label` yang menimpa tetap dihapus | Menghapus kebutuhan `id` unik sepenuhnya — tidak ada yang bisa bentrok. **Biaya:** mengubah struktur DOM `.field` yang sekarang menempatkan label dan kontrol sebagai saudara, sehingga sebagian aturan CSS `.field label` harus ditinjau ulang |
| **C — Hapus dulu yang merusak, lengkapi yang kosong nanti** | Hanya hapus 24 `aria-label` yang menimpa (mengembalikan keadaan ke "label terlihat tetapi tidak terhubung"), dan tunda 18 kontrol tanpa nama ke S14 | Menghentikan pelanggaran WCAG 2.5.3 hari ini dengan penghapusan murni, tanpa risiko `id` bentrok. **Biaya:** meninggalkan label yang tetap tidak terhubung — mengklik "Kuantitas" tidak memindahkan fokus — sehingga separuh masalah sengaja dibiarkan pada kondisi yang sudah diketahui |

---

### AUD-22 — Satu status, dua warna badge antar aktor

**Prioritas P1 · Memblokir S8**

> ✅ **DITERAPKAN — opsi A (digabung dengan AUD-23).** Kamus Status mendapat kolom **`kelas_badge` tunggal per status**, berlaku untuk label netral maupun label aktor. Dua kelas dikoreksi beserta alasannya: **`returned` `badge-selesai` &rarr; `badge-perhatian`** (hijau pada status yang menurut definisinya belum selesai membuat renter menyimpulkan urusannya beres) dan **`forfeited` `badge-negatif` &rarr; `badge-perhatian`** (kelompok kelima §6.2.1 adalah *Berakhir negatif*; wanprestasi tidak mengakhiri order, ia menahannya di tahap 4). `waitingForDelivery` &amp; `waitingForPickup` disatukan ke `badge-menunggu` di kedua aktor. Verifikasi mekanis: 20 label status, **0** yang punya lebih dari satu kelas badge.

**Temuan.** AUD-CON-01 opsi B mengizinkan satu status punya **dua label** (netral + sudut pandang aktor). Yang tidak dinyatakan adalah bahwa izin itu berlaku untuk **teks saja** — §6.2.1 memetakan warna menurut kelompok status, bukan menurut siapa yang melihat. Dua status kini melanggarnya [K]:

| Status | Halaman renter | Halaman vendor |
|---|---|---|
| `waitingForDelivery` | `badge-berjalan` "Menunggu Pengiriman" (`renter/order-detail.html:134`) | `badge-menunggu` "Menunggu Kamu Kirim" (`vendor/order-detail.html:134`, `vendor/order-list.html:103,151`) |
| `returned` | **`badge-selesai`** "Menunggu Inspeksi" (`renter/order-detail.html:183`) | `badge-perhatian` "Menunggu Inspeksimu" (`vendor/order-detail.html:155`) |

Yang kedua lebih serius. `badge-selesai` adalah warna **hijau/success** — pada status yang secara definisi **belum selesai**: barang sudah kembali tetapi belum diinspeksi, deposit masih ditahan, dan order belum bisa ditutup. Renter melihat hijau dan menyimpulkan urusannya beres; vendor melihat kuning dan tahu ada pekerjaan.

Ini juga bertabrakan langsung dengan koreksi [AUD-CMP-04](#aud-cmp-04--tidak-ada-stepper-status-horizontal-pada-detail-order) yang baru diterapkan, yang menempatkan `returned`-belum-diinspeksi di antara **empat status tahap 4 bertanda `warning`**. Setelah koreksi itu, halaman renter akan menampilkan stepper tahap 4 berwarna peringatan tepat di atas badge berwarna hijau untuk status yang sama.

Sebagai pembanding, `waitingForPickup` justru **konsisten** — `badge-berjalan` "Menunggu Diambil" di kedua sisi (`renter:140`, `vendor:128`). Jadi masalahnya bukan ketiadaan aturan warna, melainkan aturan yang ada tidak dinyatakan sehingga dua status lolos.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Tambahkan kolom warna ke Kamus Status** | Kamus AUD-CON-01 mendapat kolom ketiga `kelas_badge`, wajib tunggal per status. Label boleh dua kolom; warna tepat satu. `returned` → `badge-perhatian` di kedua sisi; `waitingForDelivery` → satu kelas yang dipilih untuk keduanya | Menutup celah tepat di tempat ia lahir, tanpa komponen baru; kamus menjadi sumber tunggal untuk teks **dan** warna. **Biaya:** memaksa memutuskan apakah "menunggu vendor mengirim" termasuk kelompok *Menunggu* atau *Berjalan* — keputusan yang selama ini dihindari dengan membiarkan tiap halaman memilih |
| **B — Warna mengikuti tahap stepper** | Kelas badge diturunkan dari tahap `OrderStepper` dan tone-nya (hasil koreksi AUD-CMP-04), bukan ditetapkan terpisah. Semua status tahap 4 bertone `warning` memakai `badge-perhatian`; `renting` memakai `badge-berjalan` | Menjamin stepper dan badge tidak pernah bertentangan, karena keduanya membaca satu sumber; menyelesaikan tabrakan dengan koreksi AUD-CMP-04 secara struktural. **Biaya:** lima kelompok warna §6.2.1 harus dipetakan ulang ke 5 tahap — pemetaan yang tidak selalu pas, karena `declined`/`cancelled` tidak punya tahap sama sekali |
| **C — Warna netral untuk semua label sudut pandang** | Label aktor (kolom kedua kamus) selalu memakai `badge-neutral`; hanya label netral yang berwarna. Vendor melihat "Menunggu Kamu Kirim" abu-abu | Menghapus kemungkinan dua warna secara mekanis — tidak ada yang perlu disepakati. **Biaya:** membuang warna tepat di permukaan yang paling butuh urgensi; halaman vendor justru tempat `warning` paling berguna, dan §6.1.2 P1 menargetkan sebaliknya |

---

### AUD-23 — Kamus status tidak menjangkau keluarga `badge-attr`

**Prioritas P1 · Memblokir S1, S8, S13**

> ✅ **DITERAPKAN — opsi A (digabung dengan AUD-22).** Kamus tidak lagi diorganisasi menurut keluarga badge melainkan menurut **mesin status**: order (16), verifikasi KYC &amp; toko (4), withdrawal (4), dispute (3), publikasi item (4). Keluarga badge menjadi konsekuensi, bukan penentu &mdash; sehingga memindahkan badge antar keluarga tidak lagi melepaskan labelnya. Tiga aturan penulisan ditetapkan: bahasa Indonesia kecuali istilah domain, **tanpa prefiks di dalam badge**, kapitalisasi Judul Setiap Kata. Verifikasi: `pendingVerification` **5 varian &rarr; 1**; `Requested/Approved/Paid` &rarr; *Menunggu Persetujuan/Disetujui/Dana Dikirim*; `Published/Draft` &rarr; *Tayang/Draf*; prefiks &ldquo;Identitas:&rdquo; &amp; &ldquo;Status:&rdquo; dipindah ke luar badge; centang `✓` dilepas dari label `verified` (ia ditulis dua cara dan tidak menambah apa pun di atas `badge-attr-ok`). **0** istilah status berbahasa Inggris tersisa.

**Temuan.** Dua keputusan P0 bertemu dan meninggalkan celah di antaranya. AUD-CMP-01 opsi B memindahkan status verifikasi, publish, dispute, dan withdrawal **keluar** dari keluarga `.badge-*` ke keluarga baru `.badge-attr*`. AUD-CON-01 opsi B membangun kamus label — tetapi kamus itu ditulis untuk keluarga `.badge-*`. Akibatnya seluruh status yang dipindahkan **keluar dari jangkauan kamus**, dan varian label yang audit pertama hitung tidak pernah benar-benar dinormalkan [K].

`pendingVerification` adalah baris pertama di tabel AUD-CON-01, dengan **5 varian**. Setelah 18 temuan diterapkan, ia masih punya **5 varian** — hanya pindah keluarga:

| Berkas | Teks |
|---|---|
| `renter/profile.html:70` | "Identitas: Pending" |
| `renter/profile.html:128` | "Menunggu tinjauan Admin" |
| `renter/identification.html:73` | "Status: Menunggu Tinjauan Admin" |
| `renter/identification.html:115` | "Menunggu tinjauan Admin" (Timeline) |
| `admin/id-verification-detail.html:74` | "Menunggu Tinjauan" |
| `vendor/item-list.html:106` | "Menunggu Review Admin" (moderasi item — konsep lain, kata yang sama) |

Tiga penyimpangan sekaligus: prefiks tidak konsisten ("Identitas:" · "Status:" · tanpa prefiks), kapitalisasi tidak konsisten ("Tinjauan" vs "tinjauan"), dan satu varian memakai kata asing ("Review") untuk konsep yang di lima tempat lain berbahasa Indonesia.

Status withdrawal menunjukkan gejala yang sama dengan bentuk berbeda — **seluruhnya berbahasa Inggris**, sementara status dispute di sebelahnya berbahasa Indonesia [K]:

| Mesin status | Label yang dipakai |
|---|---|
| Withdrawal (`renter/withdrawal.html:91–93`, `admin/withdrawal.html:85–110`) | `Requested` · `Approved` · `Paid` |
| Dispute (`vendor/dispute-list.html`) | `Terbuka` · `Ditutup` |
| Publish item (`vendor/item-list.html`) | `Published` · `Draft` · "Tidak dapat dipublish" |

Baris terakhir menampung ketiganya dalam satu halaman: dua label Inggris dan satu kalimat Indonesia untuk satu mesin status yang sama.

Ini P1 karena penyebabnya struktural, bukan kelalaian penulisan: selama kamus hanya mengikat satu keluarga badge, setiap status yang dipindahkan ke keluarga lain akan otomatis lepas dari kendali — dan AUD-CMP-01 memindahkan **47 badge**.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Perluas kamus ke semua mesin status, apa pun keluarga badge-nya** | Kamus tidak lagi diorganisasi menurut keluarga badge melainkan menurut **mesin status**: order (16), KYC (4), withdrawal (4), dispute (3), publish (3). Setiap mesin punya label kanonik + kelas badge. Keluarga badge menjadi konsekuensi, bukan penentu | Menutup akar masalah — kamus mengikat konsep, sehingga memindahkan badge antar keluarga tidak lagi melepaskan label. **Biaya:** kamus tumbuh dari 16 baris menjadi ± 30, dan aturan AUD-CMP-01 ("keluarga mana untuk apa") harus ditulis ulang agar tidak terbaca bertentangan dengan pengorganisasian baru |
| **B — Aturan bahasa + normalisasi teks saja** | Tanpa mengubah struktur kamus: tetapkan (1) label status selalu bahasa Indonesia kecuali istilah domain yang memang dipakai apa adanya (Instant Booking, Immediate 14 Days), (2) badge tidak pernah memakai prefiks. Lalu normalkan ± 15 teks menyimpang | Perbaikan tercepat dan langsung terlihat; menyelesaikan seluruh gejala yang terhitung hari ini. **Biaya:** tidak menyentuh sebabnya — mesin status berikutnya yang lahir di Fase 2 akan mengulang persis pola ini, karena tidak ada yang mengikatnya ke kamus |
| **C — Satu label per mesin status, prefiks pindah ke konteks** | Opsi A ditambah aturan bahwa penjelas ("Identitas:", "Status:") tidak pernah masuk badge melainkan ke label baris di sekitarnya, sehingga badge selalu memuat status murni | Membuat badge dapat dipakai ulang di daftar, detail, dan email tanpa penyesuaian teks — sesuai alasan §C AUD-CON-01 dijadikan P0. **Biaya:** menuntut setiap permukaan menyediakan konteksnya sendiri; badge yang berdiri sendiri di tabel CMS bisa jadi ambigu ketika dua mesin status muncul di satu baris |

---

### AUD-24 — Tombol search header ramping menunjuk overlay yang tidak pernah dibangun

**Prioritas P2 · Memblokir S4b**

> ✅ **DITERAPKAN — opsi A.** `SearchOverlay` dibangun sebagai komponen bersama di `components.css`, memakai `.modal-overlay` sebagai dasar sehingga mekanisme tampil/sembunyinya **sama persis** dengan modal konfirmasi dan penjaga keluar (atribut `hidden`, tombol tutup, klik latar). Isinya memakai ulang `.searchbar` yang sama dengan header penuh, ditambah pernyataan batas wilayah (REQ-SRC-01) dan tiga saran kategori. Dipasang di kelima halaman header ramping. Verifikasi: **5/5** tombol search kini menemukan `#search-overlay`; sebelumnya kelimanya memanggil `.hidden` pada `null`.

**Temuan.** AUD-NAV-02 opsi B dipilih justru karena ia menjanjikan search tetap terjangkau di halaman baca: *"tetap membawa ikon search yang membuka overlay, bukan menghilangkannya"*. Tombolnya dipasang di kelima halaman ramping — overlay-nya tidak [K]:

```html
<button class="icon-btn" aria-label="Buka pencarian" aria-haspopup="dialog"
        onclick="document.getElementById('search-overlay').hidden=false">🔍</button>
```

`grep -rn "search-overlay"` menemukan **5 kemunculan, seluruhnya `onclick` di atas** — tidak ada `id="search-overlay"` di 42 file, dan tidak ada kelas overlay search di `components.css` (`.modal-overlay` ada, tetapi tidak dipakai untuk ini). Kelima tombol memanggil `.hidden` pada `null`, yang melempar `TypeError` dan tidak melakukan apa pun: `public/terms.html:31`, `public/faq.html:42`, `public/blog-index.html:25`, `public/blog-article.html:48`, `public/panduan.html:55`.

Akibatnya justifikasi opsi B belum berlaku. Pengunjung yang mendarat di artikel blog dari Google — skenario yang dinamai eksplisit di temuan aslinya sebagai alasan §6.3.1 — masih tidak dapat mencari barang, sekarang dengan tambahan tombol yang terlihat berfungsi. `aria-haspopup="dialog"` memperkuat janji itu kepada pembaca layar. Search yang hilang lebih jujur daripada search yang berpura-pura ada.

Temuan ini P2 dan bukan P1 karena tidak memblokir keputusan mana pun: opsi sudah dipilih, yang kurang adalah satu komponen yang memang dicatat sebagai biaya opsi B ("menambah komponen overlay search yang belum ada di §6.2.4").

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Bangun `SearchOverlay` sebagai komponen bersama** | Satu blok overlay di `components.css` (`.search-overlay`, memakai ulang `.modal-overlay` sebagai dasar) berisi `.searchbar` yang sama persis dengan header penuh, disisipkan di kelima halaman ramping dengan `hidden` + `Esc` + kembalikan fokus ke tombol | Menepati opsi B sepenuhnya dan memakai ulang `.searchbar` yang sudah ada, sehingga search terlihat identik di semua halaman. **Biaya:** komponen dialog menuntut perangkap fokus dan penanganan `Esc` agar tidak melahirkan temuan aksesibilitas baru — persis biaya yang membuat drawer di AUD-LAY-03 tidak sepele |
| **B — Tombol menjadi tautan ke `item-list.html`** | Ganti `<button>` menjadi `<a href="../public/item-list.html">` dengan label "Cari item". Tidak ada overlay sama sekali | Nol komponen baru, tidak mungkin rusak, dan sesuai perilaku Next.js (pencarian = halaman ber-URL). **Biaya:** memindahkan pengunjung keluar dari artikel yang sedang dibaca — kehilangan konteks baca yang menjadi alasan header ramping dipilih |
| **C — Header ramping memakai `.searchbar` ringkas, tanpa overlay** | Hapus tombol; sisipkan `.searchbar` versi sempit (tanpa filter wilayah, lebar terbatas) langsung di header ramping | Search tersedia dalam satu klik lebih sedikit dan tidak menuntut komponen dialog. **Biaya:** menghapus perbedaan antara "penuh" dan "ramping" hampir seluruhnya, sehingga keputusan AUD-NAV-02 — dan koreksi `panduan.html` di atas — kehilangan artinya |

---

### AUD-25 — `shell-focus` punya jalan keluar kedua; `reschedule.html` tidak jadi memakainya

**Prioritas P2 · Memblokir S6, S9 (Reschedule)**

> ✅ **DITERAPKAN — opsi B + penjaga keluar.** Markup dipertahankan, **aturannya yang dikoreksi**: `shell-focus` punya dua jalan keluar yang disengaja &mdash; satu *kontekstual* (&ldquo;Kembali ke Keranjang&rdquo;, langkah sebelumnya) dan logo sebagai *jalan pulang universal*, karena logo tak-tertaut terbaca sebagai halaman rusak. `renter/reschedule.html` **tetap `shell-app`**: membayar selisih adalah lanjutan pengelolaan order yang sudah ada, bukan alur checkout baru, sehingga sidebar renter tetap bermakna.

> **Tambahan yang diminta:** dialog `#exit-guard` &mdash; *&ldquo;Pembayaran belum selesai. Yakin mau keluar?&rdquo;* &mdash; dipasang di `checkout` **dan** `reschedule`. Ia menangkap **setiap** jalur keluar (logo, tombol kembali, 12 menu sidebar, tautan Terms) lewat satu penangan terdelegasi di pembungkus shell, bukan dengan menempelkan `onclick` satu per satu. CTA pembayaran ditandai `data-allow-exit` karena ia bukan jalan keluar. Mekanisme dialognya sama dengan AUD-27 dan AUD-24: atribut `hidden`.

**Temuan.** Dua penyimpangan dari AUD-LAY-01 opsi B, keduanya kecil tetapi keduanya bertentangan dengan aturan yang ditulis di file itu sendiri.

**Pertama, jalan keluar kedua.** Komentar di `renter/checkout.html:24–28` menyatakan: *"Navigasi sengaja dipersempit menjadi SATU jalan keluar: 'Kembali ke Keranjang'. Tanpa ikon keranjang, tanpa lonceng, tanpa menu, tanpa sidebar."* Ikon dan menu memang tidak ada — verifikasi [K] mengonfirmasi nol ikon keranjang, nol lonceng, nol sidebar, nol footer. Tetapi baris berikutnya di header adalah:

```html
<a href="../public/homepage.html" class="brand">rentme</a>
```

Logo yang tertaut ke homepage adalah jalan keluar kedua, dan justru yang paling sering diklik orang untuk keluar dari alur. Aturannya menyebut "satu"; markup-nya menyediakan dua. Salah satunya harus mengalah — dan mana yang mengalah adalah keputusan desain, bukan kelalaian: logo tak-tertaut terasa asing, tetapi logo tertaut menghapus perbedaan `shell-focus` dari `shell-public`.

**Kedua, reuse yang tidak jadi.** Opsi B menyatakan `shell-focus` *"juga akan dipakai ulang oleh alur pembayaran reschedule"*, dan biayanya mencatat *"`reschedule.html` harus ditinjau ulang apakah ikut memakainya"*. Tinjauan itu tidak terjadi [K]: `renter/reschedule.html:20` memakai `<div class="app-shell">` dengan sidebar renter lengkap, sementara halaman itu memuat aksi pembayaran `"Bayar Selisih Rp140.000"` (`:104`) — pembayaran dengan tenggat, jenis yang sama dengan checkout. Status `awaitingReschedulePayment` bahkan sudah ada di kamus status.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Satu jalan keluar harfiah + reschedule masuk `shell-focus`** | Logo di `focus-header` menjadi `<span>` tak-tertaut; `reschedule.html` memakai `shell-focus` dengan jalan keluar "Kembali ke Detail Order" | Aturan dan markup akhirnya menyatakan hal yang sama, dan `shell-focus` terbukti dapat dipakai ulang seperti yang dijanjikan. **Biaya:** logo tak-tertaut melanggar kebiasaan yang sangat mapan; sebagian pengguna akan mengkliknya dan menyimpulkan halaman rusak |
| **B — Dua jalan keluar, aturannya yang dikoreksi** | Markup dibiarkan; komentar aturan diubah menjadi "satu jalan keluar **kontekstual** (kembali ke langkah sebelumnya) + logo sebagai jalan pulang universal". `reschedule.html` tetap `shell-app` karena pembayaran selisih adalah lanjutan pengelolaan order, bukan alur checkout baru | Paling jujur terhadap keadaan sekarang dan tidak mengorbankan kebiasaan logo; menghindari perubahan file. **Biaya:** melonggarkan aturan setiap kali markup menyimpang darinya adalah kebiasaan yang mahal — dan alasan `reschedule` dikecualikan harus benar-benar dipegang, bukan dirumuskan setelah fakta |
| **C — `shell-focus` hanya untuk pembayaran, ditegakkan lewat satu kriteria** | Tetapkan kriteria tunggal: halaman yang memuat tombol bayar memakai `shell-focus`. Berlaku untuk `checkout` **dan** `reschedule`; logo tetap tertaut tetapi diberi konfirmasi keluar bila ada pembayaran tertunda | Kriteria dapat diperiksa mekanis ("ada tombol bayar?"), sehingga alur pembayaran Fase 2 otomatis ikut. **Biaya:** konfirmasi keluar adalah pola yang mudah terasa memaksa, dan menambah satu dialog lagi ke daftar komponen yang belum dibangun (lihat AUD-27) |

---

### AUD-26 — Nilai mentah yang tersisa setelah AUD-CON-02, dan mekanisme ukuran heading yang dilewati

**Prioritas P2 · Memblokir S0**

> ✅ **DITERAPKAN — opsi A.** Token pelengkap ditambahkan ke §6.2 (**melengkapi, bukan merevisi** &mdash; tidak satu pun nilai §6.2.1 berubah): 8 token alert (`--color-{info,success,warning,danger}-border` dan `-fg`), `--color-scrim` + `--color-scrim-soft`, `--motion-slow` (1400ms) + `--motion-pulse` (1000ms), serta `--color-primary-tint-hover`, `--color-danger-hover`, `--color-skeleton-sheen`. Durasi dipisahkan dari `--motion-fast/base` dengan alasan tertulis: yang pertama mengukur seberapa cepat satu keadaan berganti, yang kedua seberapa lama sebuah isyarat berlangsung. 11 heading inline diganti `class="h3"`/`class="h5"`, dan `margin-bottom:2px` diganti `.mb-1`. Verifikasi: `components.css` **0** hex, **0** `rgba()`, **0** durasi mentah; **0** variabel CSS tak terdefinisi di seluruh proyek; **0** heading dengan `font-size` inline.

**Temuan.** AUD-CON-02 berhasil di sisi yang diukurnya. Klaim statusnya berbunyi "Seluruh hex hardcoded hilang", dan verifikasi ulang membenarkannya **untuk 42 file HTML**: nol hex warna tersisa di sana [K]. Yang tidak ikut terhitung adalah `components.css` sendiri — file yang §6.2 tuju secara langsung ketika menyatakan *"Tidak ada nilai warna/spasi/font yang boleh ditulis langsung di komponen"*:

| Jenis | Jumlah | Lokasi |
|---|---|---|
| Hex warna | **12** | `.alert-info/-warning/-danger/-success` (8 nilai) · `.searchbar .loc-btn:hover` `#DBEAFE` · `.skeleton` `#EEF0F2` · `#B91C1C` · `#92400E` |
| `rgba()` mentah | **3** | `.modal-overlay` · `.drawer-backdrop` · `.sticky-cta` box-shadow — ketiganya `rgba(17,24,39,…)`, yakni `--color-fg` yang ditulis ulang sebagai angka |
| Durasi di luar token motion | **2** | `.skeleton` `1.4s` · `.price-breakdown .row.is-updated` `1s` |

Dua durasi itu berasal dari AUD-MOT-01 opsi B, yang memperkenalkan `--motion-fast`/`--motion-base` lalu memakai angka mentah untuk dua animasi yang justru diperkenalkan pada temuan yang sama. Delapan hex `alert-*` adalah kasus yang sama dengan `#2A3441` di audit pertama: warna nyata yang dipakai berulang tetapi tidak pernah jadi token — palet §6.2.1 menyediakan `--color-*-tint` untuk latar, tetapi tidak menyediakan pasangan border dan teks untuk keempat alert.

**Masalah kedua, terpisah tetapi sejenis.** AUD-A11Y-02 opsi C memisahkan tingkat heading dari ukuran visual lewat kelas `.h1`–`.h6` (`tokens.css:144–149`), tepatnya agar `<h1>` tidak harus tampil 36px. Mekanismenya dipakai di 4 tempat (`class="h4"` ×3, `class="h3"` ×1) — tetapi **11 heading lain menyetel ukurannya inline** dan melewati mekanisme itu [K]:

| Berkas | Yang ditulis | Yang tersedia |
|---|---|---|
| `public/item-detail.html:81` · `item-list.html:71` · `store-detail.html:61` | `<h1 style="font-size:var(--text-2xl)">` | `class="h3"` |
| `public/homepage.html:91,106` | `<h2 style="font-size:var(--text-2xl)">` | `class="h3"` |
| `public/blog-index.html:45–85` (6×) | `<h3 style="font-size:var(--text-lg)">` | `class="h5"` |

Nilainya memang token, jadi ini bukan pelanggaran palet — tetapi mekanisme yang dibangun khusus untuk masalah ini dilewati di 11 dari 15 kesempatan, sehingga ia belum terbukti dipakai. `item-list.html:71` menambahkan `margin-bottom:2px`, satu dari enam nilai spasi mentah di luar skala `--space-*` yang tersisa di atribut inline.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Lengkapi token alert & motion, ganti seluruh nilai mentah** | Tambahkan `--color-{info,success,warning,danger}-border` dan `-fg` (8 token), `--color-scrim` untuk ketiga `rgba`, dan `--motion-slow`/`--motion-pulse` untuk dua durasi. Ganti 11 heading inline menjadi `class="h3"`/`.h5` | Konsisten dengan preseden yang sudah disetujui di AUD-CON-02 (§6.2 boleh **dilengkapi**), dan menghapus seluruh nilai mentah yang terukur. **Biaya:** menambah 11 token ke palet yang sudah 25 nilai — dan §F butir 4 memperingatkan bahwa "melengkapi §6.2" mudah berubah menjadi kebiasaan bila tidak dibatasi |
| **B — Token untuk warna, biarkan durasi animasi apa adanya** | Delapan token alert + `--color-scrim` ditambahkan; `1.4s` dan `1s` dibiarkan dengan komentar bahwa durasi animasi bukan durasi transisi dan memang tidak seharusnya seragam | Mengakui perbedaan nyata: `--motion-base` (200ms) untuk perpindahan keadaan bukan satuan yang tepat untuk denyut skeleton. **Biaya:** meninggalkan dua angka mentah yang akan terus muncul di setiap audit berikutnya kecuali pengecualiannya ditulis tegas |
| **C — Terima sebagai batas prototipe, tegakkan hanya di heading** | Nilai di `components.css` dibiarkan (file itu akan digantikan Tailwind preset di produksi); yang diperbaiki hanya 11 heading inline agar mekanisme `.h1`–`.h6` benar-benar terpakai | Memusatkan tenaga pada satu-satunya bagian yang akan tersalin ke produksi sebagai pola markup. **Biaya:** `components.css` adalah rujukan visual yang dibaca saat menyusun preset Tailwind — nilai mentah di sana akan tersalin persis sebagaimana `#2A3441` tersalin ke 27 tempat sebelumnya |

---

### AUD-27 — Aksi destruktif tanpa konfirmasi; dua mekanisme menyembunyikan modal

**Prioritas P2 · Memblokir S0 (`Modal`), S3, S6**

> ✅ **DITERAPKAN — opsi A.** Kriteria ditulis: aksi yang **tidak dapat dibatalkan pengguna sendiri** wajib melewati konfirmasi. Enam modal dibangun untuk hapus tak-terpulihkan &mdash; 3 hari libur (`vendor/store-holidays`) dan 3 zona ongkir (`vendor/delivery-settings`) &mdash; masing-masing menyebutkan **akibatnya**, bukan sekadar bertanya &ldquo;yakin?&rdquo;: hari libur yang dihapus langsung dapat dipesan, zona yang dihapus mengubah harga yang dilihat penyewa. Empat hapus terpulihkan (2 alamat, 2 item keranjang) sengaja **tanpa** konfirmasi, langsung ke Toast. Satu mekanisme untuk semua: `style="display:none"` di `admin/withdrawal.html` dihapus, dan `components.css` menegakkan `.modal-overlay[hidden], .toast-stack[hidden] { display: none; }` agar `hidden` tidak kalah oleh `display:flex`. Dua `style="display:none"` non-modal yang tersisa (`register`, `item-wizard`) ikut dipindahkan ke `hidden`.

**Temuan.** AUD-CMP-02 menyebut tiga keadaan yang belum dirancang: kosong, memuat, dan **"setiap aksi berhasil tanpa konfirmasi"**. Opsi B yang dipilih menyelesaikan dua yang pertama (empty state 10 halaman, skeleton 2 halaman, toast 42 halaman) tetapi tidak menyentuh yang ketiga. `Modal` masih dipakai di **2 halaman** — angka yang sama persis dengan audit pertama [K].

Sementara itu ada **10 tombol "Hapus"** yang tidak dapat dibatalkan dan tidak dikonfirmasi [K]:

| Halaman | Jumlah | Yang dihapus |
|---|---|---|
| `vendor/store-holidays.html:86–88` | 3 | Hari libur toko — memengaruhi ketersediaan kalender (REQ-ORD-26) |
| `vendor/delivery-settings.html:90–92` | 3 | Zona ongkir — memengaruhi harga yang dilihat penyewa |
| `renter/addresses.html:77,85` | 2 | Alamat tersimpan, termasuk alamat bertanda "Utama" |
| `renter/cart.html:117,156` | 2 | Item keranjang beserta tanggal yang sudah dipilih |

Dua kasus pertama mengubah data yang dipakai perhitungan harga dan ketersediaan; keduanya juga tidak punya undo. Sebagai pembanding, `admin/withdrawal.html` **punya** modal konfirmasi untuk persetujuan penarikan — dan halaman itu sendiri menegaskan alasannya: *"Persetujuan bersifat mutlak dan tidak dapat dibatalkan dari CMS."* Kriteria yang benar sudah dipahami di satu tempat, hanya belum dinyatakan sebagai aturan.

**Ditemukan sekaligus:** kedua modal yang ada disembunyikan dengan cara berbeda — `renter/checkout.html:130` memakai atribut `hidden`, `admin/withdrawal.html:127` memakai `style="display:none;"`. Satu komponen, dua mekanisme, dan yang kedua adalah nilai tata letak di atribut inline yang AUD-CON-02 hendak hapus.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Modal konfirmasi untuk aksi tak-terpulihkan; kriteria ditulis** | Aturan: aksi yang **tidak dapat dibatalkan pengguna sendiri** wajib melewati konfirmasi. Berlaku untuk 6 tombol (hari libur, zona ongkir) dan tidak untuk 4 lainnya (alamat & keranjang dapat dibuat ulang). Semua modal memakai `hidden` | Kriterianya dapat diuji, bukan selera, dan mengikuti alasan yang sudah dipakai `admin/withdrawal.html`. **Biaya:** menambah dialog ke 2 halaman; dan garis "dapat dibuat ulang" akan diperdebatkan pada kasus batas — menghapus alamat utama, misalnya |
| **B — Undo lewat Toast, bukan konfirmasi** | Aksi hapus berjalan langsung lalu memunculkan Toast berisi tautan "Urungkan" berdurasi terbatas. Tidak ada modal tambahan | Menghapus satu langkah dari alur yang sering diulang (hapus 3 zona ongkir = 3 konfirmasi), dan memakai `Toast` yang sudah tersedia di 42 halaman. **Biaya:** menuntut penyimpanan sementara di server untuk benar-benar dapat diurungkan — keputusan backend yang belum ada di §3.3, dan Toast yang telanjur lewat berarti data hilang tanpa peringatan |
| **C — Konfirmasi in-place, bukan modal** | Tombol "Hapus" berubah menjadi "Yakin? Ya / Batal" di tempatnya saat diklik | Tidak menambah komponen sama sekali dan tidak memindahkan fokus keluar dari baris yang sedang dikerjakan. **Biaya:** tidak dapat menjelaskan akibat — "Yakin?" tidak memberi ruang menyebutkan bahwa menghapus zona ongkir mengubah harga bagi penyewa, yang justru alasan konfirmasi itu ada |

---

### AUD-28 — Dua menu sidebar admin menunjuk file yang sama

**Prioritas P2 · Memblokir S2 (CMS Shell)**

> ✅ **DITERAPKAN — opsi A.** Sidebar admin memakai **satu** item bernama *Withdrawal* di keenam halaman; pemisahan user/vendor tetap sebagai tab di dalam `admin/withdrawal.html`, dan `aria-current="page"` kini tidak lagi menyatakan hal yang tidak benar saat tab kedua dibuka. [PAGE-LIST.md](../PAGE-LIST.md) dikoreksi: baris `admin/withdrawal.html` kini berbunyi &ldquo;satu halaman, satu menu sidebar, dua modul CMS&rdquo;, dengan catatan bahwa bila hanya satu modul diizinkan (REQ-CMS-10) halaman tampil tanpa tab. Rujukan `vendor/withdrawal.html` dan tabel §E ikut disesuaikan.

**Temuan.** AUD-NAV-01 opsi B menetapkan satu komposisi sidebar kanonik per aktor, dan verifikasi mengonfirmasi hasilnya: renter 1 komposisi × 12 halaman, vendor 1 × 10, admin 1 × 6 [K]. Komposisi admin itu berisi 11 menu — tetapi dua di antaranya menunjuk berkas yang sama:

```html
<a href="withdrawal.html">💸 User Withdrawal</a>
<a href="withdrawal.html">💸 Vendor Withdrawal</a>
```

Keduanya benar sebagai *menu* — PAGE-LIST.md memang menetapkan dua halaman CMS terpisah, dan prototipe menggabungkannya menjadi satu file bertab (`admin/withdrawal.html` memakai tab "User Withdrawal 2 / Vendor Withdrawal 2"). Penggabungan itu wajar untuk prototipe. Yang menjadi masalah adalah penanda aktifnya: pada `admin/withdrawal.html:45` hanya **"User Withdrawal"** yang menyandang `class="is-active" aria-current="page"`. Membuka tab Vendor Withdrawal meninggalkan sidebar menunjuk menu yang salah, dan `aria-current="page"` menyatakan sesuatu yang tidak benar kepada pembaca layar.

Dampaknya kecil hari ini tetapi menyentuh REQ-CMS-10, yang menuntut sidebar CMS hanya menampilkan modul yang diizinkan. Bila kedua menu itu kelak punya izin berbeda — satu admin boleh menyetujui penarikan user tetapi tidak vendor — satu berkas untuk dua modul tidak dapat lagi mewakili keduanya.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Satu menu "Withdrawal", tab di dalam halaman** | Gabungkan menjadi satu item sidebar; pemisahan user/vendor tetap sebagai tab. Penanda aktif jadi tidak ambigu | Menghapus masalahnya sepenuhnya dan cocok dengan cara halaman itu memang dibangun. **Biaya:** menyimpang dari PAGE-LIST.md yang mencatat dua halaman, sehingga PAGE-LIST perlu ikut dikoreksi — dan pemisahan izin per modul jadi lebih sulit dinyatakan |
| **B — Dua menu, dua berkas prototipe** | Pecah menjadi `withdrawal-user.html` dan `withdrawal-vendor.html`, masing-masing dengan penanda aktifnya sendiri | Paling setia pada PAGE-LIST.md dan pada REQ-CMS-10; setiap modul punya alamat sendiri untuk disaring izin. **Biaya:** satu berkas prototipe lagi yang isinya hampir identik — persis duplikasi yang AUD-CON-02 kurangi |
| **C — Dua menu, satu berkas, tautan bertanda tab** | Pertahankan dua menu tetapi bedakan tujuannya (`withdrawal.html#user` / `#vendor`) dan tandai aktif berdasarkan tab terpilih | Tanpa berkas baru dan tanpa mengubah PAGE-LIST; tab jadi dapat di-bookmark, yang juga arah opsi B di AUD-CMP-05. **Biaya:** penanda aktif berdasarkan fragmen URL menuntut JS di prototipe statis, atau diterima sebagai ilustrasi yang tidak benar-benar bekerja |

---

### AUD-29 — Stepper statis tidak mengikuti `state-switcher` 16 status

**Prioritas P2 · Memblokir S8**

> ✅ **DITERAPKAN — opsi A.** `OrderStepper` menjadi reaktif lewat `:has()` di `renter/order-detail` dan `vendor/order-detail`; kelas `.is-done`/`.is-current*` dilepas dari markup dan tone dihitung CSS dari status yang terpilih di `state-switcher`. Keterangan tahap ikut berganti (enam span `.cap-1`&ndash;`.cap-5` + `.cap-off`), dan banner `.stepper-offtrack` muncul untuk `declined`/`cancelled`.

> **Satu sumber kebenaran, sesuai syarat.** Stepper tidak punya pemetaan warnanya sendiri; ia **memproyeksikan kolom `kelas_badge`** dari kamus gabungan AUD-22/AUD-23: `badge-menunggu`/`berjalan`/`selesai` &rarr; tahap normal, `badge-perhatian` &rarr; tahap warning, `badge-negatif` &rarr; tanpa tahap. Kecocokannya **diperiksa mekanis: 16/16 status, 0 ketidakcocokan.** Selektor memakai `[id$="-status"]` sehingga satu blok melayani halaman renter (`s-`) dan vendor (`vs-`) tanpa menebak prefiks. `admin/order-detail` tidak punya `state-switcher`, jadi steppernya tetap statis dan `:has()` tidak ikut campur. Dukungan `:has()` dicatat di CSS: bila tidak didukung, stepper terbaca sebagai lima tahap netral &mdash; penandanya hilang, informasinya tidak.

**Temuan.** `renter/order-detail.html` dan `vendor/order-detail.html` menampilkan 16 dan 8 status sekaligus lewat `state-switcher` — perangkat yang §E audit pertama puji sebagai keputusan tepat ("prinsip state, bukan halaman"). Setelah AUD-CMP-04 menambahkan `OrderStepper` di puncak halaman yang sama, muncul dua elemen yang menjelaskan hal yang sama tetapi hanya satu yang bereaksi [K]:

| Elemen | Perilaku |
|---|---|
| `state-switcher` + `.state-panel` | Berubah mengikuti status yang diklik (16 varian) |
| `OrderStepper` + `.stepper-caption` | **Tetap** — selalu tahap 4, selalu bertanda peringatan |

Sepanjang penerapan awal ini hanya janggal. Setelah **koreksi AUD-CMP-04**, ia menjadi kontradiksi yang dapat ditunjuk: mengklik "Sedang Disewa" menampilkan panel status normal sementara stepper di atasnya tetap menyatakan peringatan — persis pembacaan yang koreksi itu hendak hapus. Mengklik "Menunggu Pembayaran" menampilkan panel tahap 1 di bawah stepper yang menyatakan tahap 4 dari 5.

Perlu dicatat bahwa stepper statis **tidak salah** untuk order contohnya: keterangan halaman menyatakan "Contoh order aktual sedang pada status Negosiasi Keterlambatan", dan tahap 4 bertanda peringatan memang benar untuk status itu. Masalahnya muncul hanya ketika pembaca memakai `state-switcher` — yang merupakan cara halaman itu dimaksudkan untuk dibaca.

Susunan DOM ikut menentukan pilihan yang tersedia: stepper berada **sebelum** `state-switcher` (`:79` vs `:88`), sehingga selektor saudara CSS (`~`) yang dipakai `.state-panel` tidak dapat menjangkaunya ke atas.

**Opsi mekanisme:**

| Opsi | Mekanisme | Trade-off |
|---|---|---|
| **A — Stepper ikut berubah lewat `:has()`** | Bungkus `.app-content` menjadi acuan dan tulis aturan `.app-content:has(#s-renting:checked) .order-stepper li:nth-child(4) { … }` untuk tiap status. Tone tahap 4 dan tahap aktif mengikuti status terpilih | Satu-satunya opsi yang membuat halaman benar-benar mendemonstrasikan aturan tone hasil koreksi, termasuk kasus `renting` yang saat ini tidak terwakili di halaman mana pun. **Biaya:** 16 × 5 kombinasi tahap adalah blok CSS besar yang hanya hidup di prototipe; `:has()` juga menambah asumsi dukungan browser yang belum dinyatakan di mana pun |
| **B — Stepper dinyatakan sebagai potret order contoh** | Stepper tetap statis, tetapi dipindahkan **ke dalam** blok "Contoh order aktual" dan diberi keterangan tegas bahwa ia menggambarkan order contoh, bukan status yang sedang diklik. `state-switcher` diberi judul "Jelajahi status lain" | Nol CSS baru dan jujur soal apa yang statis; memisahkan dua peran yang memang berbeda — potret satu order vs katalog 16 status. **Biaya:** halaman tetap tidak pernah memperlihatkan tahap 4 bertanda `primary`, sehingga aturan hasil koreksi hanya ada sebagai teks dan tidak dapat diperiksa dengan mata |
| **C — Setiap `.state-panel` membawa steppernya sendiri** | Hapus stepper tunggal di puncak; sisipkan stepper mini di dalam masing-masing panel status, sehingga ia otomatis ikut berganti | Konsisten dengan mekanisme yang sudah dipakai halaman ini, tanpa `:has()` dan tanpa aturan tambahan. **Biaya:** menggandakan markup stepper 16 kali dalam satu berkas, dan memindahkannya dari puncak halaman — padahal "stepper di puncak" adalah inti pola yang AUD-CMP-04 pinjam dari Tokopedia/Shopee |

---

## H. Catatan Pengambilan Keputusan — Putaran Kedua

Tiga pengamatan yang berlaku lintas temuan di §G:

1. **Tujuh dari sebelas temuan lahir dari celah antar-keputusan, bukan dari keputusan yang salah.** AUD-23 adalah contoh paling tajam: AUD-CMP-01 memindahkan badge ke keluarga baru, AUD-CON-01 membangun kamus untuk keluarga lama, dan keduanya benar secara terpisah. Ini menyarankan agar setiap keputusan berikutnya menyebutkan secara eksplisit **apa yang berada di luar jangkauannya** — bagian yang justru absen di kedua blok status itu.

2. **Cakupan dijadikan bukti keberhasilan, dan cakupan dapat dipenuhi tanpa isi.** "Toast di 42/42 halaman" dan "42/42 halaman punya `<h1>`" keduanya benar; yang pertama melahirkan AUD-20, yang kedua bertahan dengan baik (verifikasi ulang: 42/42, tepat satu `<h1>` per halaman). Bedanya: `<h1>` punya satu jawaban benar per halaman, `Toast` tidak. Untuk temuan yang isinya bervariasi per halaman, hitungan cakupan sebaiknya tidak dipakai sebagai kriteria selesai.

3. **Urutan yang disarankan.** AUD-22 dan AUD-23 sebaiknya diputuskan bersama-sama, karena keduanya memperluas Kamus Status dan opsi A masing-masing saling mengandaikan. AUD-19 sebaiknya lebih dulu dari AUD-26, karena memindahkan halaman ke kelas bersama menghapus sebagian nilai mentah tanpa pekerjaan terpisah. AUD-29 bergantung pada AUD-22: bila badge dan stepper disatukan sumbernya (AUD-22 opsi B), pilihan di AUD-29 menyempit dengan sendirinya.

---

**Sumber riset web:**
- [Airbnb DLS — Design System Breakdown, DesignSystems.one](https://www.designsystems.one/design-systems/airbnb-design)
- [Design System Analysis of Airbnb, getdesign.md](https://getdesign.md/design-md/airbnb/preview)
- [Shopee Order & Package Tracking, Ship24](https://www.ship24.com/shops/shopee-tracking)
- [Shopee Xpress (ID) Tracking, 17TRACK](https://www.17track.net/en/carriers/shopee-xpress-id)
