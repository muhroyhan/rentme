# Lampiran A. Ringkasan Keputusan Bisnis

*Bagian dari [Software Development Plan — rentme](README.md).*

Sepuluh keputusan yang paling menentukan bentuk sistem. Rinciannya ada di bagian yang dirujuk.

| Area | Aturan yang berlaku | Rincian |
|---|---|---|
| **Ketersediaan** | Berbasis kalender. Kapasitas efektif = `quantity − lost_quantity − unit keluar melewati jadwal`. Unit dalam masa sewa normal **tidak** mengurangi kapasitas tanggal lain, sehingga pemesanan maju tetap berfungsi | §2.5.1 |
| **Anti-double-booking** | Kunci baris item (`FOR UPDATE`) → hitung pemakaian rentang → sisipkan reservasi, dalam satu transaksi. Rentang `[)`, tanpa buffer | §2.5.1 |
| **Deposit** | `clamp(item_value × 20%, Rp 50rb, Rp 5jt)` per unit; total `min(per_unit × qty, max)`. Parameter per kategori dan per status operator, disimpan sebagai data | §2.2.2 |
| **Pembatalan** | Empat policy dengan cutoff berbeda: 0% / 100% / 50% / 25% **sebelum** cutoff, 0% sesudahnya. Tombol Cancel selalu tersedia. Deposit & ongkir selalu kembali 100%; service fee non-refundable | §1.2.21 G, §2.2.2 |
| **Keterlambatan** | Notifikasi → negosiasi mundur 24 jam (maks 2×, berbayar) → `forfeited` bila ditolak, batas habis, atau dana tidak cukup | §2.3 |
| **Wanprestasi** | `forfeited` menurunkan `outstanding_quantity`, menaikkan `lost_quantity`, melepas reservasi. Keluar lewat tiga jalur: vendor berdamai & renter bayar denda → `completed`; cron 2 hari → `dispute` yang ditutup otomatis | §2.3.3, §2.3.4 |
| **Deposit saat wanprestasi** | Ditentukan aturan eksplisit per jalur, bukan diturunkan dari riwayat status: vendor berdamai → renter; renter bayar denda → vendor; cron → vendor. Selisih kerugian dicatat sebagai entri memo | §2.3.4 |
| **Uang** | Seluruh mutasi lewat ledger append-only. Saldo boleh negatif **hanya** pada denda cron, wajib lunas di order berikutnya. Withdraw ditolak bila saldo ≤ 0 | §2.2.6, §2.5.6 |
| **Reputasi** | Counter permanen, ditampilkan sebagai persentase. Penyebut = order yang pernah `renting`. Ambang hanya **memperingatkan**, tidak pernah memblokir. Tidak ada sanksi otomatis | §1.2.21 L, §2.2.1 |
| **Review** | Dua arah dengan double-blind reveal. Order yang pernah `forfeited` hanya memblokir review *terhadap* renter | §2.2.9 |

---

# Lampiran B. Cakupan Requirement

| Kategori | Total | MVP | Fase 2 | Fase 3 | Keluar lingkup |
|---|---|---|---|---|---|
| Autentikasi & peran | 11 | 8 | 3 | — | — |
| KYC | 9 | 7 | 1 | — | 1 (OCR, DISABLED) |
| Alamat, Toko, Jam, Libur | 10 | 10 | — | — | — |
| Item | 17 | 17 | — | — | — |
| Ketersediaan | 3 | 3 | — | — | — |
| Cart & Checkout | 6 | 4 | — | 2 | — |
| Order, Overdue & Forfeit | 39 | 38 | 1 | — | — |
| Reschedule | 6 | 6 | — | — | — |
| Fee & Pembatalan | 17 | 17 | — | — | — |
| Promo | 10 | — | — | 8 | **2 dihapus** (REQ-PRM-08/09) |
| Pengiriman | 13 | 4 | 9 | — | — |
| Keuangan & Deposit | 20 | 19 | 1 | — | — |
| Komunikasi & Dispute | 10 | 7 | 3 | — | — |
| Review | 8 | 8 | — | — | — |
| Pencarian | 6 | 3 | 3 | — | — |
| CMS | 10 | 10 | — | — | — |
| Job terjadwal | 15 | 6 | 7 | 2 | — |
| Integrasi | 17 | 6 | 9 | 2 | — |
| Notifikasi | 6 | 2 | 2 | — | 2 (mobile push) |
| Error contract | 2 | 2 | — | — | — |
| **Constraint C1–C10** | 10 | 10 | — | — | — |
| **Total** | **245** | **187** | **39** | **14** | **5** |

- **+1 REQ-ORD** (REQ-ORD-36 rumus kapasitas); REQ-ORD-34/35 direvisi total (jalur `dispute`, pengurangan stok saat `forfeited`)
- **+4 REQ-FIN** (17 pelunasan wajib · 18 aturan saldo negatif · 19 set-off manual · 20 penerima `overdue_charge`)
- **+2 REQ-RVW** (07 konfirmasi sadar risiko · 08 tampilan persentase); REQ-RVW-03 direvisi ke Opsi (a)
- **−1 REQ-FEE** (REQ-FEE-05 dicabut) · **−1 REQ-CRN** (REQ-CRN-04 dicabut)
- **Skema:** `orders` +1 kolom (`debt_settled_cents`) + 2 CHECK · `stores` **−1 kolom** (`cancel_counter_year`), enum `closed_reason` kehilangan `auto_by_cancel_counter` · `ledger_entries` +2 `entry_type` (`balance_offset`, `debt_settlement`)
- **State machine:** `forfeited → dispute → completed` menggantikan `forfeited → completed`
- **API:** +3 endpoint (`/me/balance/offset`, `/vendor/order-lines/{id}/renter-risk`, `confirm` menerima `risk_acknowledged`); **−1** (`/admin/stores/{id}/reopen` dihapus)

- **+2 REQ-ORD** (REQ-ORD-34 mekanisme keluar `forfeited`; REQ-ORD-35 tanpa efek stok)
- **+1 REQ-CNL** (REQ-CNL-10 atribusi pembatalan setelah cutoff); REQ-CNL-09 direvisi jadi non-refundable
- **+1 REQ-ITEM** (kondisi keempat REQ-ITEM-15, terkait `item_value_status`)
- **+1 REQ-RVW** (REQ-RVW-06 visibilitas); REQ-RVW-03 direvisi mengecualikan `forfeited`
- **Skema:** `deposit_policies` +1 kolom (`applies_to_operator_included`) · `categories` +2 kolom (rentang nilai barang) · `items` +1 kolom (`item_value_status`), **−1 kolom** (`deposit_override_cents` dihapus) · `cancellation_policies` direstrukturisasi (2 kolom refund, cutoff NOT NULL) · `disputes.raised_by_type` +1 nilai (`system`) · `user_addresses`/`store_addresses` koordinat jadi NOT NULL · **`CHECK(balance_cents >= 0)` dicabut**
- **State machine:** `forfeited` kini punya 3 transisi keluar (bukan 0); edge `renting → completed` (48 jam) dipindah menjadi `returned → completed`
- **API:** +4 endpoint (`pay-forfeit-fine`, `mark-forfeit-resolved`, `admin/items/{id}/approve-value`, `admin/disputes/{id}`)

---

*Requirement fungsional dokumen ini diturunkan dari `docs/legacy_manual_guidelines.pdf` V1.6 sebagai referensi desain. rentme adalah proyek portofolio independen tanpa data maupun aset milik pihak mana pun. Arsitektur, skema, pengujian, dan desain adalah keputusan teknis untuk memenuhi requirement tersebut — bukan requirement tambahan.*

*Aturan bisnis dalam dokumen ini bersifat final. Perubahan berikutnya diarahkan pada pengembangan aplikasi, bukan pada aturan bisnis.*
