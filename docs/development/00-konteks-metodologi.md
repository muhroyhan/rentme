# 0. Konteks, Metodologi & Constraint

*Bagian dari [Software Development Plan — rentme](README.md).*

## 0.1 Konteks Proyek

> **rentme** adalah sebuah **proyek portofolio** yang mereplikasi desain fungsional platform Raggam, **tanpa memakai data client mereka sama sekali**.

Konsekuensi yang mengalir dari fakta ini membentuk seluruh dokumen:

| Konsekuensi | Dampak pada plan |
|---|---|
| **Tidak ada migrasi data legacy** | Sprint migrasi data dihapus. §5.4 kini hanya membahas evolusi skema pada aplikasi yang sudah live — bukan cutover dari sistem lama |
| **Tidak ada data pribadi nyata** | Dokumen KYC, nomor telepon, dan rekening bank dalam demo **wajib** berupa data sintetis. Ini menghilangkan seluruh kelas risiko kebocoran data pribadi, tetapi menambah kewajiban baru: seeder harus menghasilkan data yang meyakinkan (§7) |
| **Audiens adalah recruiter & engineer, bukan penyewa sungguhan** | Kualitas yang dinilai bergeser: bukan GMV, melainkan kejelasan arsitektur, kualitas test, dan seberapa cepat orang asing memahami sistem tanpa dokumentasi manual. Karena itu §7 (Panduan Interaktif) berstatus **fitur**, bukan pelengkap |
| **Anggaran infrastruktur = 0** | Seluruh pilihan hosting dibatasi free tier (§5.2). Ini menyingkirkan AWS Lambda/EventBridge yang dipakai legacy dan mengubah desain penjadwal (§2.1.5) |
| **Integrasi pihak ketiga memakai sandbox** | &. Alur bisnis identik dengan produksi; hanya pemetaan status yang menyesuaikan |
| **Tidak ada SLA komersial** | SLA dokumen legacy (§1.2.19) turun status menjadi **referensi desain observability**, bukan komitmen kontraktual |

> **Catatan kepatuhan:** karena rentme adalah replika *desain fungsional*, hindari menyalin aset milik Raggam — logo, nama merek, teks pemasaran, foto produk, dan Template ID SendGrid milik mereka. Yang direplikasi adalah **alur bisnis dan model data**, yang merupakan pengetahuan domain umum. Seluruh identitas visual dan konten dibangun sendiri (§6). Nomor Template ID SendGrid serta ID GTM/GA yang tercantum di PDF **tidak dipakai** — diganti milik sendiri atau di-stub.

## 0.2 Metodologi Ekstraksi Requirement

Isi §1.2 diturunkan dari PDF sumber melalui empat lapisan ekstraksi:

| Lapisan | Metode | Cakupan |
|---|---|---|
| Teks naratif | Ekstraksi teks penuh 64 halaman | Brief, SLA, alur order, service fee, promo, cronjob, webhook, notifikasi, Appendix 1–5 |
| Diagram alur | Render halaman 19–20 (BPMN swimlane *Order Flow*) | State machine lintas aktor Penyewa / Vendor / Sistem |
| Skema data | Render Appendix 6 (ERD legacy) | 40+ nama tabel beserta kardinalitasnya |
| Form UI | Render screenshot halaman 13–15, 45–46 | Wizard Add Product Step 1–4, Master Promo Code, Admin Access Control |

## 0.3 Konvensi Penandaan

- **[Dokumen: hal. N]** — rujukan halaman PDF sumber, agar setiap requirement dapat ditelusuri asalnya.
- **REQ-xxx-NN** — identitas requirement; ditelusuri ke sprint (§3) dan test case (§4).
- **TC-xxx-NN** — identitas skenario pengujian.
- **C1–C10** — constraint lintas-fase (§0.4) yang mengikat setiap sprint.
- ~~Teks dicoret~~ — aturan dari dokumen legacy yang **sengaja tidak dipakai**, disertai alasannya.

## 0.4 Constraint Lintas-Fase — WAJIB DIPATUHI DI SETIAP SPRINT

Delapan constraint berikut berlaku di **seluruh** fase. Setiap sprint di §3 wajib menunjukkan bagaimana ia memenuhinya; sprint tidak dinyatakan selesai bila salah satu tidak terpenuhi (§3.6).

| # | Constraint | Cara verifikasi di setiap sprint |
|---|---|---|
| **C1** | **Security prioritas utama** | Setiap sprint punya baris *Verifikasi Security* yang eksplisit: ancaman apa yang relevan di sprint ini, kontrol apa yang dipasang, dan test apa yang membuktikannya. Ditambah gerbang otomatis di CI (§5.3): audit dependensi, SAST, secret scanning |
| **C2** | **Performa prioritas utama** | Setiap sprint punya baris *Verifikasi Performa* dengan **angka target**, diukur otomatis: p95 latency endpoint, jumlah query per request (deteksi N+1), Lighthouse/Core Web Vitals untuk halaman publik |
| **C3** | **Frontend Next.js, SSR native, SEO/AEO/GEO** | Lighthouse SEO ≥ 95; metadata & structured data tervalidasi; halaman baru wajib punya `generateMetadata` + JSON-LD. Detail §6.3 |
| **C4** | **Halaman legal & konten penguat** | Terms of Use, Privacy Policy, blog, footer text — bukan placeholder. Detail §6.4 |
| **C5** | **Backend NestJS + Fastify**, library mapan di ekosistemnya | Tidak ada komponen *custom-build* untuk kebutuhan yang sudah punya solusi matang. Setiap pilihan library dicatat beserta alasan (§2.1.2) |
| **C6** | **Deployment free-tier + GitHub Actions** | Bukan AWS. Seluruh pipeline berjalan di GitHub Actions; biaya infrastruktur nol. Detail §5 |
| **C7** | **Testing: Jest (backend) + Playwright (frontend)**, wajib unit + integration + e2e | Ambang cakupan ditegakkan CI; gerbang rilis §4.7 |
| **C8** | **Desain "menjual"**, selaras tema muhroyhan.my.id | Design token & komponen ditetapkan di §6 agar hasil akhir tidak ambigu |
| **C9** | **Seeder lengkap** mencakup semua fitur | `npm run seed` menghasilkan sistem yang langsung bisa dijelajahi tanpa mengisi data kosong. Detail §7.1 |
| **C10** | **Panduan interaktif** untuk user/recruiter | Bagian dari produk, bukan README. Detail §7.2 |

> **C1 dan C2 sengaja ditempatkan sebagai constraint, bukan sebagai sprint tersendiri.** Menaruh "sprint hardening keamanan" di akhir adalah pola yang gagal secara sistematis: kerentanan yang lahir di sprint 3 baru ketahuan di sprint 15, ketika biaya perbaikannya sudah berlipat. Yang dilakukan di sini adalah menuntut bukti di setiap sprint, lalu tetap menyediakan satu sprint audit menyeluruh di akhir (S14) sebagai jaring pengaman — bukan sebagai pertahanan utama.
