# GHOSTBYTE V2 — Feature Roadmap

**Status:** Rencana pengembangan / pre-launch  
**Visi:** AI-powered DeFi launchpad dan token intelligence  
**Jaringan:** Robinhood Chain mainnet (chain ID 4663). Migrasi dari testnet (46630) selesai; lihat `docs/mainnet-migration.md`  
**Prinsip:** Security first, transparan, modular, non-custodial.

## 1. Ringkasan

GHOSTBYTE dikembangkan sebagai ekosistem untuk membuat, menganalisis, menyimulasikan, dan memantau token ERC-20. Starter kit saat ini mencakup landing page cyberpunk, kontrak fixed-supply, kontrak fixed-supply, konfigurasi mainnet, dan pengujian awal. Dokumen ini adalah rencana, bukan klaim fitur sudah tersedia atau kontrak sudah di-deploy.

## 2. Visi produk

Satu platform untuk kreator dan pengguna DeFi: dari konfigurasi token hingga pemantauan risiko. Pembeda utama adalah Ghost AI Launch Assistant yang menggabungkan panduan konfigurasi, pemeriksaan deterministik, dan penjelasan risiko dalam bahasa sederhana.

## 3. Modul utama

### 3.1 Ghost Launch — prioritas P0
- Wizard nama, simbol, supply, logo dan metadata.
- Validasi input, preview konfigurasi, estimasi gas, dan konfirmasi wallet.
- Deployment melalui factory yang telah diuji; riwayat peluncuran dan tautan explorer.
- MVP: ERC-20 fixed-supply tanpa fitur mint tambahan atau pajak transfer.
- Kriteria selesai: deployment mainnet berhasil, event tercatat, transaksi gagal ditangani, pengguna melihat detail sebelum menandatangani.

### 3.2 Ghost AI Scanner — prioritas P0
- Input alamat token dan jaringan; pemeriksaan bytecode, ownership, hak istimewa, distribusi holder dan likuiditas jika data tersedia.
- Risk score 0–100 dengan metodologi dan alasan yang dapat diperiksa; tandai data yang tidak tersedia.
- AI menjelaskan hasil pemeriksaan, bukan menentukan fakta on-chain atau menjamin keamanan.
- Laporan menyertakan block number, waktu, sumber data, dan batasan.
- Kriteria selesai: hasil dapat direproduksi pada blok yang sama dan tidak mengarang data.

### 3.3 Ghost Shield — prioritas P0
- Pemeriksaan permission, fungsi sensitif, proxy dan perubahan konfigurasi.
- Peringatan berbasis aturan dengan tingkat severity dan bukti.
- Label pemeriksaan, bukan sertifikasi aman; audit independen tetap diperlukan.
- Kriteria selesai: test fixture untuk setiap aturan dan false positive terdokumentasi.

### 3.4 Ghost Simulator — prioritas P1
- Preview tokenomics dan distribusi supply.
- Estimasi biaya gas berdasarkan kondisi jaringan saat permintaan.
- Simulasi konfigurasi tanpa transaksi berbayar; gunakan lingkungan lokal/fork jika tersedia.
- Kriteria selesai: hasil mencantumkan asumsi, batasan, dan tidak menjanjikan hasil pasar.

### 3.5 Ghost Radar — prioritas P1
- Feed peluncuran dari event factory, filter usia dan status.
- Data volume dan likuiditas hanya dari integrasi DEX yang tersedia dan terverifikasi.
- Pagination, indexing, dan penanganan reorg.
- Kriteria selesai: feed konsisten dengan event on-chain dan menampilkan waktu pembaruan.

### 3.6 Ghost Alerts — prioritas P1
- Watchlist token, perubahan ownership, likuiditas dan transaksi besar.
- Notifikasi in-app dahulu; Telegram/Discord opt-in kemudian.
- Deduplication, rate limit, dan pengaturan notifikasi.

### 3.7 Ghost Missions — prioritas P2
- Misi edukasi, scan token, dan peluncuran token.
- XP dan badge non-finansial; cegah spam dan sybil sejauh memungkinkan.
- Tidak menjanjikan airdrop atau keuntungan.

### 3.8 Ghost ID — prioritas P2
- Profil wallet opsional, riwayat kontribusi, badge dan reputasi.
- Reputasi berbasis aktivitas terverifikasi, bukan semata saldo; transparansi aturan dan privasi.

### 3.9 Ghost Academy — prioritas P2
- Materi wallet, smart contract, risiko DeFi dan keamanan.
- Tutorial penggunaan Ghost AI dan simulasi peluncuran.

### 3.10 Ghost Blocks — prioritas P3
- Modul kontrak terkurasi: fixed supply, vesting, treasury, governance dan staking.
- Setiap modul memerlukan spesifikasi, audit, dan pengujian kompatibilitas sebelum tersedia.
- Hindari komposisi kontrak arbitrer pada MVP.

## 4. Ghost AI Launch Assistant

Alur: Connect Wallet → Describe Token → AI Draft → Validate Configuration → Simulate → Security Review → User Confirmation → Deploy.

AI mengubah deskripsi menjadi draft terstruktur. Backend memvalidasi skema dan batasan secara deterministik. Pengguna dapat mengedit semua parameter dan harus menyetujui transaksi sendiri. AI tidak menerima private key, seed phrase, atau kewenangan menandatangani transaksi. Input eksternal dianggap tidak tepercaya.

## 5. Arsitektur

```text
Web App / Dashboard
  ├── Wallet connection + chain validation
  ├── Launch Wizard / Scanner / Radar
  └── API Gateway
       ├── AI orchestration (read-only explanations)
       ├── Risk rules engine
       ├── Simulation service
       └── Indexer / database / alert workers
              └── RPC / explorer / verified DEX sources
Smart contracts: Token Factory → Fixed Supply ERC-20
```

Pisahkan akses RPC, rules engine, AI, dan UI. Kontrak menjadi sumber kebenaran; database menyimpan indeks dan data turunan. Backend tidak menyimpan kunci pengguna. Semua data eksternal diberi provenance dan timestamp.

## 6. Struktur folder yang disarankan

```text
ghostbyte/
├── apps/
│   ├── web/                 # landing, dashboard, wizard
│   └── api/                 # endpoints, auth, rate limiting
├── contracts/
│   ├── src/                 # token dan factory
│   ├── test/                # unit, integration, security
│   ├── scripts/             # deployment dan verification
│   └── deployments/         # address per chain, tanpa secrets
├── services/
│   ├── scanner/             # risk rules dan evidence
│   ├── indexer/             # event ingestion dan reorg
│   ├── ai/                  # prompts, schema, provider adapter
│   └── alerts/              # notification workers
├── packages/
│   ├── shared/              # types, schemas, chain config
│   └── ui/                  # design system
├── docs/                    # specs, threat model, runbooks
├── .env.example
└── README.md
```

Struktur ini usulan; migrasikan bertahap dari starter kit yang ada, bukan menimpa kode yang sudah berjalan.

## 7. Roadmap implementasi

| Tahap | Fokus | Hasil / exit criteria |
|---|---|---|
| 0 — Foundation | Audit starter kit, konfigurasi chain, CI, wallet | Build dan test lulus; chain ID dan RPC diverifikasi |
| 1 — Launch MVP | Factory fixed-supply, wizard, riwayat | Deployment mainnet dan verifikasi explorer berhasil |
| 2 — Intelligence | Scanner, Shield, AI report | Aturan teruji; laporan berbukti dan menjelaskan data kosong |
| 3 — Simulation | Tokenomics preview dan simulasi | Asumsi jelas; tidak mengirim transaksi tanpa persetujuan |
| 4 — Discovery | Radar, indexer, alerts | Event konsisten; reorg dan retry teruji |
| 5 — Community | Missions, ID, Academy | Opt-in, anti-spam, kebijakan privasi tersedia |
| 6 — Expansion | Blocks dan integrasi tambahan | Audit per modul dan pengujian kompatibilitas |
| 7 — Mainnet readiness | Audit independen, monitoring, incident response | Semua release gate disetujui sebelum mainnet |

Jadwal mengikuti kapasitas tim dan hasil pengujian, bukan tanggal peluncuran yang dijanjikan.

## 8. Keamanan dan release gate

- Gunakan library kontrak teruji, pin dependency, review akses dan seluruh jalur perubahan supply.
- Unit test, integration test, fuzz/invariant test, static analysis, dan audit independen sebelum mainnet.
- Verifikasi source code kontrak, dokumentasikan admin rights, upgradeability dan kontrol treasury jika ada.
- Lindungi API dengan validasi, rate limit, timeout, sanitasi metadata, dan pengamanan SSRF.
- AI hanya menerima data minimum; perlakukan metadata token sebagai input tidak tepercaya dan validasi output terstruktur.
- Jangan menyimpan private key atau seed phrase pengguna. Rahasia operasional disimpan di secret manager.
- Monitoring error, indexer lag, RPC failure, alert insiden, dan prosedur penghentian layanan jika diperlukan.
- Tidak ada klaim token aman, bebas scam, atau jaminan keuntungan berdasarkan skor.

## 9. Pengujian

- Kontrak: supply tetap, transfer, allowance, zero address, batas input, event dan akses.
- UI: wallet tidak terhubung, jaringan salah, transaksi ditolak, gas gagal, konfirmasi dan retry.
- Scanner: kontrak terverifikasi/tidak, proxy, data tidak lengkap, holder terkonsentrasi, false positive.
- Indexer: duplikasi event, reorg, RPC timeout, backfill dan restart.
- AI: output sesuai schema, tidak mengarang fakta, prompt injection dari metadata, fallback tanpa AI.
- End-to-end: connect → preview → validate → sign → confirm → scan → tampilkan di Radar.

## 10. Model data dan API awal

Entitas: Chain, Token, Launch, Scan, RiskFinding, Watchlist, Alert, UserProfile (opsional). Simpan chain ID, alamat, block number, tx hash dan timestamp sesuai kebutuhan. Jangan menganggap alamat wallet sebagai identitas pribadi yang terverifikasi.

Contoh endpoint usulan:

```text
GET  /api/chains
GET  /api/launches
GET  /api/tokens/:chainId/:address
POST /api/scans
GET  /api/scans/:id
POST /api/ai/explain
POST /api/simulations
GET  /api/radar
```

Endpoint mutasi akun memerlukan autentikasi dan otorisasi; gunakan signature challenge dengan nonce dan expiry jika diperlukan. Jangan mengirim transaksi dari endpoint AI.

## 11. UX dan identitas visual

Pertahankan tema dark cyberpunk dengan aksen neon, tipografi terbaca, kontras memadai dan layout responsif. Navigasi awal: Dashboard, Launch, AI Scanner, Shield, Simulator, Radar. Tampilkan status jaringan secara jelas, sumber data, loading, error, dan konfirmasi transaksi.

## 12. Checklist sebelum launch

- [ ] Konfigurasi jaringan dan alamat kontrak diverifikasi.
- [ ] Semua pengujian dan review keamanan lulus.
- [ ] Audit independen selesai dan temuan kritis ditutup.
- [ ] Kontrak terverifikasi di explorer.
- [ ] Dokumentasi pengguna, risiko, dan privasi tersedia.
- [ ] Monitoring, backup, dan prosedur insiden diuji.
- [ ] Ketentuan penggunaan dan kepatuhan ditinjau sesuai yurisdiksi.
- [ ] Tidak ada klaim fitur, likuiditas, atau integrasi yang belum tersedia.

## 13. Prioritas pengembangan berikutnya

1. Periksa dan stabilkan starter kit yang ada.
2. Bangun Ghost Launch MVP di mainnet.
3. Implementasikan Ghost AI Scanner dan Ghost Shield berbasis aturan.
4. Tambahkan AI explanation dan Simulator.
5. Integrasikan Radar setelah event dan indexer stabil.

**Target MVP:** pengguna dapat membuat token fixed-supply di mainnet, melihat hasil pemeriksaan risiko yang transparan, dan menemukan peluncurannya di dashboard. Fitur komunitas dan modul kontrak lanjutan menyusul setelah fondasi aman.
