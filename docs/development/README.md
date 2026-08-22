# Software Development Plan — rentme

**Versi dokumen:** 1.0 — *Business Logic Baseline*
**Tanggal:** 20 Agustus 2026
**Status: Final.** Seluruh aturan bisnis sudah ditetapkan, dijalarkan, dan diverifikasi konsisten. Dokumen ini menjadi acuan tunggal untuk memulai pembangunan.

**Sumber requirement:** `docs/legacy_manual_guidelines.pdf` — *Manual Guidelines for www.raggam.id Rental Marketplace Project*, V1.6, Moving Bytes Pte. Ltd., 21 Juni 2022 (64 halaman), **sebagai referensi desain fungsional**.

Dokumen ini dipecah per bagian agar lebih mudah dibaca dan ditelusuri. Setiap requirement punya ID (`REQ-xxx-NN`) yang ditelusuri ke sprint di §3 dan ke skenario uji di §4. Aturan yang berasal dari dokumen legacy tetapi sengaja **tidak** dipakai ditandai dengan coretan beserta alasannya — supaya keputusan itu tidak tergali ulang kelak.

| Bagian | Isi | File |
|---|---|---|
| §0 | Konteks proyek dan constraint yang mengikat seluruh fase | [00-konteks-metodologi.md](00-konteks-metodologi.md) |
| §1 | Requirement, MVP, aktor & hak akses, prioritas | [01-planning-requirement.md](01-planning-requirement.md) |
| §2 | Arsitektur, skema data, state machine, API, constraint teknis | [02-system-design.md](02-system-design.md) |
| §3 | Rencana sprint dan urutan pengerjaan | [03-implementation-plan.md](03-implementation-plan.md) |
| §4 | Rencana pengujian dan gerbang rilis | [04-testing-validation.md](04-testing-validation.md) |
| §5 | Deployment dan pemeliharaan | [05-deployment-maintenance.md](05-deployment-maintenance.md) |
| §6 | Design system, SEO/AEO/GEO, konten | [06-design-system-seo.md](06-design-system-seo.md) |
| §7 | Seeder dan panduan interaktif | [07-seeder-panduan.md](07-seeder-panduan.md) |
| §9 | **Runbook eksekusi per sprint** — FE↔BE, rujukan prototipe, TC, kriteria selesai, commit, model & effort | [09-sprint-execution.md](09-sprint-execution.md) |
| Lampiran A–B | Ringkasan keputusan bisnis & cakupan requirement | [08-lampiran.md](08-lampiran.md) |

---

*Requirement fungsional dokumen ini diturunkan dari `docs/legacy_manual_guidelines.pdf` V1.6 sebagai referensi desain. rentme adalah proyek portofolio independen tanpa data maupun aset milik pihak mana pun. Arsitektur, skema, pengujian, dan desain adalah keputusan teknis untuk memenuhi requirement tersebut — bukan requirement tambahan.*

*Aturan bisnis dalam dokumen ini bersifat final. Perubahan berikutnya diarahkan pada pengembangan aplikasi, bukan pada aturan bisnis.*
