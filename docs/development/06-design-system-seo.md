# 6. DESIGN SYSTEM, SEO/AEO/GEO & KONTEN (C3, C4, C8)

*Bagian dari [Software Development Plan — rentme](README.md).*

## 6.1 Arah Desain

### 6.1.1 Referensi: muhroyhan.my.id

Karakter yang teramati dari situs referensi, dan yang harus terbawa ke rentme:

| Aspek | Karakter referensi |
|---|---|
| Tema | **Terang**, bersih, kontras tinggi |
| Nada | **Teknis tetapi mudah didekati** — bahasa Indonesia yang percakapan, bukan korporat kaku |
| Tipografi | Hierarki tegas antara judul dan isi; ukuran nyaman dibaca |
| Ruang | **Whitespace lapang** antar bagian |
| Ornamen | Minimal — nyaris tanpa bayangan berat, tanpa gradien mencolok |
| Struktur | Naratif mengalir; bagian bernomor; garis waktu |
| Interaksi | **Elemen interaktif menjelaskan, bukan menghias** — mis. bagian "Coba dulu" berformat kuis |
| Filosofi | *Function over decoration, clarity over complexity* |

> **Yang paling penting untuk diwarisi bukan warnanya, melainkan sikapnya:** elemen interaktif di situs referensi dipakai untuk **membuat pembaca memahami sesuatu**, bukan untuk membuat halaman terlihat ramai. Panduan interaktif §7.2 dibangun dengan sikap yang sama.

> **:** nilai token warna & font persisnya belum dapat dipastikan dari hasil pembacaan otomatis. Palet di §6.2 adalah **usulan** yang menghormati karakter di atas. Bila Anda punya token yang sudah dipakai di muhroyhan.my.id, kirimkan dan §6.2 disesuaikan.

### 6.1.2 Prinsip "menjual" (C8)

"Menjual" di sini bukan berarti ramai, melainkan **membuat nilai terbaca dalam hitungan detik**. Empat prinsip marketing yang diterapkan:

| Prinsip | Penerapan konkret di rentme |
|---|---|
| **Kejelasan mengalahkan kepintaran** | Headline menyatakan apa yang bisa dilakukan, bukan slogan abstrak. "Sewa apa pun, dari orang di sekitarmu" — bukan "Redefining access economy" |
| **Kurangi friksi kognitif** | Harga total tampil **lengkap sejak awal** (sewa + fee + ongkir + deposit). Biaya tersembunyi yang baru muncul di langkah akhir adalah penyebab pengabaian checkout nomor satu |
| **Bukti sosial** | Rating & review (§2.2.9) tampil di kartu item dan halaman toko — sekaligus alasan teknis mengapa `AggregateRating` masuk JSON-LD |
| **Kurangi kecemasan** | Rental menyangkut barang mahal milik orang lain. Deposit, cancellation policy, dan status verifikasi vendor ditampilkan **jelas dan lebih awal**, bukan disembunyikan di syarat & ketentuan |

> Prinsip kedua dan keempat sengaja bertolak belakang dengan praktik umum e-commerce yang menyembunyikan biaya sampai akhir. Untuk marketplace rental itu keliru: renter yang terkejut oleh deposit di langkah terakhir tidak hanya membatalkan, tetapi kehilangan kepercayaan pada platform.

## 6.2 Design Token

Ditetapkan sebagai satu-satunya sumber kebenaran visual, dipetakan ke konfigurasi Tailwind di S0. **Tidak ada nilai warna/spasi/font yang boleh ditulis langsung di komponen.**

### 6.2.1 Warna

| Token | Nilai usulan | Penggunaan |
|---|---|---|
| `--color-bg` | `#FFFFFF` | Latar utama |
| `--color-surface` | `#F8F9FA` | Kartu, panel |
| `--color-border` | `#E5E7EB` | Garis pemisah |
| `--color-fg` | `#111827` | Teks utama |
| `--color-fg-muted` | `#6B7280` | Teks sekunder |
| `--color-primary` | `#2563EB` | Aksi utama, tautan |
| `--color-primary-hover` | `#1D4ED8` | — |
| `--color-success` | `#059669` | Status berhasil, tersedia |
| `--color-warning` | `#D97706` | **Peringatan hari libur vendor** (REQ-ORD-26), overdue |
| `--color-danger` | `#DC2626` | Batal, dispute, kesalahan |
| `--color-info` | `#0891B2` | Informasi netral |

**Aksesibilitas wajib:** seluruh pasangan teks/latar memenuhi **WCAG AA (kontras ≥ 4,5:1)**. Ini diverifikasi otomatis lewat pemeriksaan aksesibilitas Playwright — bukan diperiksa dengan mata.

**Warna status order** — konsisten di seluruh aplikasi:

| Kelompok status | Token |
|---|---|
| Menunggu (`awaitingPayment`, `pendingVerification`, `awaitingConfirmation`) | `info` |
| Berjalan (`waitingFor*`, `outForDelivery`, `renting`) | `primary` |
| Perhatian (`overdueNegotiation`, `dispute`) | `warning` |
| Selesai (`completed`, `returned`) | `success` |
| Berakhir negatif (`cancelled`, `declined`, `forfeited`) | `danger` |

### 6.2.2 Tipografi

| Token | Nilai usulan |
|---|---|
| Font judul & isi | `Inter` (fallback: system-ui, sans-serif) |
| Font angka & kode | `JetBrains Mono` — untuk nominal uang dan ID order, agar digit sejajar |
| `--text-xs` … `--text-4xl` | 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 px |
| Bobot | 400 isi · 500 penekanan · 600 subjudul · 700 judul |
| Tinggi baris | 1,5 isi · 1,25 judul |
| Lebar baca maksimum | 72ch untuk teks panjang (blog, legal) |

> **Kenapa font monospace untuk uang?** Karena angka proporsional membuat kolom nominal tidak sejajar, dan di halaman ledger serta rincian harga hal itu langsung menurunkan keterbacaan. Ini detail kecil yang terasa segera pada produk yang banyak menampilkan angka.

### 6.2.3 Spasi, radius, bayangan

| Token | Nilai |
|---|---|
| Skala spasi | 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px |
| `--radius-sm/md/lg` | 6 / 10 / 16 px |
| `--shadow-sm` | Halus, hanya untuk kartu yang dapat diklik |
| `--shadow-md` | Hanya untuk elemen mengambang (modal, dropdown) |

> Bayangan sengaja dibatasi dua tingkat. Referensi memakai ornamen minimal; bayangan berlapis akan langsung terasa asing.

### 6.2.4 Komponen inti

Dibangun di S0, dipakai seluruh sprint:

`Button` (primary/secondary/ghost/danger) · `Input` · `Select` · `DatePicker` **(dengan penanda hari libur vendor)** · `Card` · `Badge` **(status order)** · `Table` · `Modal` · `Toast` · `Tabs` · `Pagination` · `EmptyState` · `Skeleton` · `PriceBreakdown` **(rincian harga lengkap)** · `RatingStars` · `StepWizard` **(4 langkah item)** · `Timeline` **(riwayat status order)`

> `PriceBreakdown` dan `DatePicker` berpenanda libur adalah dua komponen yang paling menentukan apakah prinsip §6.1.2 benar-benar terwujud. Keduanya wajib ada sejak S6, bukan ditambahkan saat pemolesan.

## 6.3 SEO / AEO / GEO (C3)

Tiga sasaran yang berbeda dan memerlukan penanganan berbeda:

| Sasaran | Arti | Fokus |
|---|---|---|
| **SEO** | Search Engine Optimization — peringkat di mesin pencari | Metadata, structured data, kecepatan, tautan internal |
| **AEO** | Answer Engine Optimization — muncul sebagai jawaban langsung | Konten format tanya-jawab, jawaban ringkas dan tegas, `FAQPage` |
| **GEO** | Generative Engine Optimization — dikutip oleh AI generatif | Fakta yang jelas dan dapat dikutip, sumber terstruktur, bahasa lugas tanpa basa-basi |

### 6.3.1 SEO teknis — wajib di setiap halaman publik

| Item | Penerapan |
|---|---|
| SSR native | Next.js App Router; **tidak ada** konten penting yang hanya dirender di klien |
| Metadata | `generateMetadata` per halaman — title, description, Open Graph, Twitter Card |
| Canonical URL | Wajib; mencegah duplikasi dari parameter filter |
| Sitemap | Dinamis dari database, mencakup item & toko aktif |
| `robots.txt` | Mengizinkan publik; **memblokir** `/admin`, `/api` |
| Slug bermakna | `items.slug` (§2.2.2) — bukan id numerik |
| Tautan internal | Kategori ↔ item ↔ toko ↔ blog saling menaut |
| Core Web Vitals | LCP < 2,5 s · CLS < 0,1 · INP < 200 ms |
| Gambar | `next/image`, alt text bermakna, format modern |
| **Halaman filter tidak diindeks** | Kombinasi filter menghasilkan URL tak terbatas — `noindex` untuk mencegah *crawl budget* terbuang |

### 6.3.2 Structured data (JSON-LD)

| Halaman | Schema |
|---|---|
| Detail item | `Product` + `Offer` (harga sewa, ketersediaan) + **`AggregateRating`** (dari §2.2.9) |
| Halaman toko | `LocalBusiness` + `AggregateRating` |
| Daftar item | `ItemList` + `BreadcrumbList` |
| Artikel blog | `Article` + `BreadcrumbList` |
| Halaman FAQ | **`FAQPage`** — inti AEO |
| Beranda | `WebSite` + `Organization` + `SearchAction` |
| Panduan interaktif | **`HowTo`** — cocok untuk AEO dan GEO |

### 6.3.3 AEO & GEO — konten yang layak dikutip

| Taktik | Penerapan |
|---|---|
| **Jawaban di awal** | Setiap artikel dan bagian FAQ dibuka dengan jawaban ringkas 2–3 kalimat, baru penjelasan. Mesin jawaban mengutip bagian awal |
| **Format tanya-jawab** | Judul berbentuk pertanyaan nyata: "Berapa deposit sewa kamera?", "Apa bedanya sewa harian dan per jam?" |
| **Fakta terstruktur** | Tabel perbandingan, daftar berurutan, definisi eksplisit — bentuk yang mudah diekstrak |
| **Bahasa lugas** | Tanpa kalimat pembuka basa-basi; setiap paragraf membawa informasi |
| **Entitas jelas** | Nama, lokasi, kategori disebut eksplisit, tidak mengandalkan kata ganti |
| **Halaman glosarium** | Istilah rental (deposit, cancellation policy, booking type) didefinisikan — sasaran kutipan yang sangat efektif |
| **Kesegaran** | Blog diperbarui berkala; `dateModified` di structured data |

## 6.4 Halaman Legal & Konten Penguat (C4)

### 6.4.1 Halaman legal — wajib, bukan placeholder

| Halaman | Isi minimum |
|---|---|
| **Terms of Use** | Definisi peran (renter/vendor/admin); aturan sewa & pengembalian; **cancellation policy keempat tingkat**; deposit & pengembaliannya; service fee 5%/3%/10%; penyelesaian sengketa; batasan tanggung jawab; **pernyataan bahwa ini proyek demo dengan pembayaran sandbox** |
| **Privacy Policy** | Data yang dikumpulkan (akun, KYC, alamat, transaksi); dasar & tujuan pemrosesan; penyimpanan & retensi; pihak ketiga (Xendit, email, storage); hak pengguna; cookie; kontak. **Wajib mencerminkan apa yang benar-benar dikumpulkan sistem** — bukan template disalin |
| **Cookie Policy** | Jenis cookie; analytics ramah privasi |
| **FAQ** | Sasaran AEO utama; `FAQPage` JSON-LD |
| **Tentang rentme** | Konteks portofolio, teknologi, tautan repositori — **dwibahasa** |

> **Privacy Policy harus ditulis dari skema database, bukan dari template.** Sistem ini mengumpulkan dokumen identitas, koordinat lokasi, dan riwayat transaksi keuangan — tiga kategori yang menuntut penyebutan eksplisit. Menyalin template generik akan menghasilkan dokumen yang keliru sekaligus melewatkan kesempatan menunjukkan bahwa dampak privasi dari desain data benar-benar dipahami.

### 6.4.2 Blog — penguat SEO/AEO/GEO

Artikel awal yang menyasar pencarian nyata sekaligus menjelaskan cara kerja platform:

| Judul | Sasaran |
|---|---|
| "Cara menyewa barang dengan aman: 7 hal yang perlu dicek sebelum bayar" | SEO informasional + kepercayaan |
| "Apa itu deposit sewa dan kapan uangnya kembali?" | AEO — pertanyaan langsung |
| "Panduan vendor: menentukan harga sewa harian vs per jam" | SEO sisi vendor |
| "Booking type: Instant, Standard, atau 24 Hours — mana yang cocok?" | AEO + menjelaskan fitur |
| "Cancellation policy untuk pemilik barang: memilih tingkat yang tepat" | AEO + |
| "Glosarium istilah rental marketplace" | GEO — sasaran kutipan |

### 6.4.3 Footer

Bukan sekadar tautan — bagian dari struktur tautan internal:

- Kolom **Jelajahi**: kategori teratas, lokasi populer
- Kolom **Untuk Vendor**: cara membuka toko, panduan harga, biaya layanan
- Kolom **Bantuan**: FAQ, cara kerja, hubungi kami
- Kolom **Legal**: Terms, Privacy, Cookie
- **Teks penguat**: 2–3 kalimat deskriptif berisi kata kunci utama secara wajar
- Penanda jelas: **"Proyek demo — pembayaran memakai sandbox"**
