# Migrasi ke Robinhood Chain Mainnet

Runbook ini untuk GHOSTBYTE yang tadinya berjalan di Robinhood Chain Testnet (chain ID 46630) dan sekarang berjalan di mainnet (chain ID 4663).

Status kode: **sudah dimigrasi**. Yang tersisa hanya deploy kontrak, dan itu harus Anda sendiri yang menjalankannya karena butuh ETH asli.

## 1. Fakta jaringan

Semua nilai di bawah sudah diverifikasi langsung ke chain pada 25 Desember 2026, bukan disalin dari contoh.

| Properti | Nilai |
| --- | --- |
| Nama jaringan | Robinhood Chain |
| Chain ID | `4663` (hex `0x1237`) |
| Gas token | ETH |
| RPC publik | `https://rpc.mainnet.chain.robinhood.com` |
| RPC provider (disarankan) | `https://robinhood-mainnet.g.alchemy.com/v2/{API_KEY}` |
| Block explorer | `https://robinhoodchain.blockscout.com` |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` (sudah ada kodenya di mainnet) |
| Block head saat verifikasi | 146.251.703 |

## 2. Alamat resmi mainnet yang dipakai kode

Diambil dari https://docs.robinhood.com/chain/contracts/ lalu dicek ulang on-chain: setiap alamat menjawab `name()` dan `symbol()` seperti tertulis.

| Token | Alamat |
| --- | --- |
| WETH | `0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73` |
| USDG | `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168` |
| TSLA | `0x322F0929c4625eD5bAd873c95208D54E1c003b2d` |
| AMZN | `0x12f190a9F9d7D37a250758b26824B97CE941bF54` |
| NFLX | `0xE0444EF8BF4eD74f74FD73686e2ddF4C1c5591E8` |
| AMD | `0x86923f96303D656E4aa86D9d42D1e57ad2023fdC` |
| PLTR | `0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A` |
| NVDA | `0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC` |

DEX yang dipakai scanner untuk mengukur likuiditas, juga sudah dicek on-chain:

| DEX | Factory | Cara verifikasi |
| --- | --- | --- |
| Uniswap V2 | `0x8bceaa40b9acdfaedf85adf4ff01f5ad6517937f` | `getPair(WETH, USDG)` mengembalikan pair nyata, `allPairsLength()` = 172.757 |
| Aerodrome Slipstream | `0xc63d7338c178e805c544b8f897066bd3bbcbe136` | `getPool(WETH, USDG, int24)` mengembalikan pool nyata pada tick spacing 1, 50 dan 100 |

## 3. Yang sudah berubah di kode

- `packages/shared/src/chain.ts` — chain 4663, RPC dan explorer mainnet, `IS_TESTNET = false`. Ekspor `FAUCET` dihapus, diganti `CHAIN_ID`, `CHAIN_HEX`, `NETWORK_KIND`, `EXPLORER_API`, `explorerApiUrl()`.
- `packages/shared/src/tokens.ts` (baru) — alamat resmi mainnet, dipakai bersama oleh scanner, ikon token dan contoh di landing page.
- `contracts/deployments/46630.json` dihapus, diganti `4663.json` yang masih kosong.
- Skrip deploy dan verify — menunjuk ke mainnet, menulis ke `4663.json`, dan **menolak jalan** tanpa `CONFIRM_MAINNET=yes`.
- `services/scanner/src/liquidity.ts` — DEX mainnet menggantikan DEX testnet. Slipstream memakai `int24 tickSpacing`, bukan fee tier, dan ABI-nya dipisah supaya viem tidak salah pilih overload.
- `services/scanner/src/warnings.ts`, ikon token, contoh scanner — memakai alamat mainnet.
- `apps/api/src/auth.ts` — pesan tanda tangan sekarang menyebut `Network: 4663`.
- Semua teks UI, Terms, Privacy, share card, Telegram, prompt AI — tidak ada lagi yang menyebut testnet atau "token tidak punya nilai".
- Test: `apps/api/test/chain.test.ts` (baru) menjaga agar konfigurasi mainnet tidak diam-diam kembali ke testnet.

Verifikasi yang sudah dijalankan setelah migrasi: `pnpm typecheck` bersih, `pnpm test` 69 test lulus, `pnpm build` sukses, dan scan nyata terhadap mainnet berhasil membaca token TSLA (13 rule, skor 70) dan WETH.

## 4. Yang harus Anda lakukan

### 4.1 Siapkan wallet deployer

1. Buat wallet baru khusus untuk deploy. **Jangan memakai wallet pribadi.**
2. Isi dengan ETH di Robinhood Chain lewat https://docs.robinhood.com/chain/bridging. Deploy factory dan tiga modul biayanya kecil, beberapa dolar sudah cukup.
3. Cek saldo di https://robinhoodchain.blockscout.com.

### 4.2 Isi `.env`

```bash
cp .env.example .env
```

Yang wajib diisi untuk deploy hanya satu:

```bash
DEPLOYER_PRIVATE_KEY=0x...
```

### 4.3 Deploy factory

```bash
CONFIRM_MAINNET=yes pnpm contracts:deploy
```

Skrip ini akan mencetak alamat deployer dan saldonya, lalu deploy. Kalau saldo nol, skrip berhenti. Hasilnya alamat factory dan block deploy ditulis ke `contracts/deployments/4663.json`.

Kalau perintah dijalankan tanpa `CONFIRM_MAINNET=yes`, skrip menolak dan tidak mengirim transaksi apa pun.

### 4.4 Deploy modul

```bash
CONFIRM_MAINNET=yes pnpm contracts:deploy-modules
```

Mengisi `vestingVault`, `logoRegistry` dan `communityFactory` di file yang sama. Yang sudah terisi dilewati, jadi aman diulang kalau sempat gagal di tengah.

### 4.5 Verifikasi source di explorer

```bash
pnpm contracts:verify                              # factory
pnpm contracts:verify 0xAlamatVault VestingVault   # modul
```

Langkah ini tidak butuh private key dan tidak mengeluarkan gas.

### 4.6 Commit dan deploy ulang situs

```bash
git add contracts/deployments/4663.json
git commit -m "Deploy contracts on Robinhood Chain mainnet"
```

Lalu deploy ulang di Vercel. Tanpa langkah ini situs masih memakai alamat lama, dan modul tetap tersembunyi.

### 4.7 Pastikan benar

```bash
pnpm dev
```

Buka `http://localhost:3000/api/status?check=1`. Balasannya menunjukkan `rpc` dan `explorer` sehat. Buka halaman Launch, buat token kecil untuk uji coba, lalu pindai alamatnya di Scanner.

## 5. Masalah yang diketahui: explorer mainnet diblokir Cloudflare

Ini temuan saat verifikasi, dan ini **akan terasa begitu pindah ke mainnet**.

`https://robinhoodchain.blockscout.com/api/v2` membalas **HTTP 403 dengan tantangan Cloudflare** (`cf-mitigated: challenge`) untuk semua request dari server, sudah dicoba dengan user agent browser sekalipun. Explorer testnet tidak begitu, jadi dulu semua fitur ini jalan.

Fitur yang terpengaruh:

| Fitur | Gejala |
| --- | --- |
| Top holder di laporan scan | "unavailable" |
| Status source terverifikasi | "Unavailable" |
| Review teks source | tidak muncul |
| Radar (daftar token jaringan) | kosong |
| Halaman lock (riwayat event) | tidak terbaca |
| `POST /api/verify` | gagal |

Scan dasar tetap jalan, karena data token, bytecode dan likuiditas diambil langsung dari RPC. Sudah diuji dan berhasil.

Yang sudah dilakukan di kode: ada dua environment variable sebagai jalan keluar.

```bash
EXPLORER_API_URL=https://api.blockscout.com/4663/api/v2
EXPLORER_API_KEY=key-anda
```

`https://api.blockscout.com/4663/...` melayani chain 4663 dan mengenali rutenya (dibuktikan: ia membalas HTTP 402 "Proceed with API key", bukan 404). Jadi tinggal mengambil API key Blockscout dan mengisi dua variabel di atas di Vercel.

Pilihan lain: jalankan instance Blockscout sendiri, atau pasang proxy yang tidak terkena challenge, lalu isi `EXPLORER_API_URL` ke sana.

Sampai ini diisi, aplikasi tetap jalan, hanya bagian yang memang butuh explorer yang kosong dan ditandai "unavailable", bukan menampilkan data yang salah.

## 6. Catatan risiko yang tersisa

Bukan untuk menunda, hanya supaya sadar:

1. **Kontrak belum diaudit.** README dan threat model proyek ini sendiri menyebut audit independen sebagai syarat sebelum mainnet. Di mainnet, kesalahan kontrak berarti kehilangan ETH pengguna secara permanen.
2. **Kontrak tidak bisa diubah.** Alamat factory yang sudah dipakai pengguna tidak bisa ditarik kembali.
3. **RPC publik dibatasi.** Untuk trafik nyata, isi `NEXT_PUBLIC_RPC_URL` dengan endpoint provider.
4. **Rate limit dan challenge sign-in disimpan di memori**, jadi tidak dibagi antar instance serverless. Isi `DATABASE_URL` dan `SESSION_SECRET` di Vercel.
5. **Nama token bisa dipalsukan siapa saja.** Kode sudah menandai nama yang meniru aset terkenal, tapi pemeriksaan tetap ada di pengguna.

## 7. Ringkasan perintah

```bash
pnpm install
cp .env.example .env          # isi DEPLOYER_PRIVATE_KEY
pnpm test                     # 69 test lulus
pnpm typecheck                # bersih
pnpm build

CONFIRM_MAINNET=yes pnpm contracts:deploy
CONFIRM_MAINNET=yes pnpm contracts:deploy-modules
pnpm contracts:verify
git add contracts/deployments/4663.json && git commit -m "Deploy contracts on Robinhood Chain mainnet"

pnpm dev                      # uji lokal
```
