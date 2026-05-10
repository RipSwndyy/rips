# TON Auto-Mint NFT

Script otomatis untuk minting NFT di blockchain TON. Mendukung semua jenis mint di berbagai platform NFT TON.

## Fitur

- **Free Mint** - Mint NFT gratis (hanya bayar gas)
- **Paid Mint** - Mint NFT dengan harga tertentu
- **Whitelist Mint** - Mint dengan bukti whitelist (proof)
- **Auto Retry** - Otomatis coba ulang jika gagal
- **Loop Mint** - Mint berulang kali sesuai konfigurasi
- **Multi Platform** - Kompatibel dengan berbagai kontrak NFT di TON

## Persyaratan

- Node.js v16 atau lebih baru
- Wallet TON dengan saldo cukup untuk gas
- Alamat kontrak NFT yang ingin di-mint

## Instalasi

```bash
# Masuk ke folder project
cd ton-auto-mint

# Install dependencies
npm install
```

## Konfigurasi

Edit file `config.json` sesuai kebutuhan:

### 1. Wallet

```json
"wallet": {
  "mnemonic": "kata1 kata2 kata3 ... kata24",
  "version": "v4R2"
}
```

- `mnemonic` - 24 kata seed phrase wallet TON kamu
- `version` - Versi wallet (default: v4R2)

### 2. Network

```json
"network": "mainnet"
```

Pilihan: `mainnet` atau `testnet`

### 3. Mint Settings

```json
"mint": {
  "contract_address": "EQxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "mint_type": "free",
  "price_per_nft": "0",
  "quantity": 1,
  "max_retry": 3,
  "delay_between_mint_ms": 2000
}
```

| Parameter | Deskripsi |
|-----------|-----------|
| `contract_address` | Alamat smart contract NFT |
| `mint_type` | Jenis mint: `free`, `paid`, atau `whitelist` |
| `price_per_nft` | Harga per NFT dalam TON (untuk paid mint) |
| `quantity` | Jumlah NFT yang ingin di-mint |
| `max_retry` | Maksimal percobaan ulang jika gagal |
| `delay_between_mint_ms` | Jeda antar mint (dalam milidetik) |

### 4. Whitelist (Opsional)

```json
"whitelist": {
  "enabled": false,
  "proof": []
}
```

- `enabled` - Set `true` jika kamu punya whitelist
- `proof` - Array berisi hex proof dari whitelist

### 5. Gas

```json
"gas": {
  "amount": "0.05"
}
```

- `amount` - Jumlah TON untuk gas fee (minimum 0.05 TON)

### 6. Advanced

```json
"advanced": {
  "timeout_sec": 60,
  "auto_detect_mint_type": true,
  "loop_mint": false,
  "loop_count": 1
}
```

| Parameter | Deskripsi |
|-----------|-----------|
| `timeout_sec` | Waktu tunggu konfirmasi transaksi |
| `auto_detect_mint_type` | Otomatis deteksi jenis mint |
| `loop_mint` | Aktifkan mint berulang |
| `loop_count` | Jumlah pengulangan mint |

## Cara Pakai

### Free Mint

```bash
# Set config.json:
# "mint_type": "free"
# "price_per_nft": "0"

npm start
```

### Paid Mint

```bash
# Set config.json:
# "mint_type": "paid"
# "price_per_nft": "1.5"  (harga dalam TON)

npm start
```

### Whitelist Mint

```bash
# Set config.json:
# "mint_type": "whitelist"
# "whitelist.enabled": true
# "whitelist.proof": ["hex_proof_1", "hex_proof_2"]

npm start
```

### Mint Berulang (Loop)

```bash
# Set config.json:
# "advanced.loop_mint": true
# "advanced.loop_count": 5  (mint 5 kali)

npm start
```

## Cara Mendapatkan Alamat Kontrak

1. Buka marketplace NFT di TON (Getgems, TON Diamonds, dll)
2. Cari koleksi NFT yang ingin di-mint
3. Salin alamat kontrak dari halaman koleksi
4. Paste ke `config.json` di field `contract_address`

## Platform yang Didukung

| Platform | Status |
|----------|--------|
| Getgems | Didukung |
| TON Diamonds | Didukung |
| TON NFT Marketplace | Didukung |
| Kontrak Custom | Didukung |

## Catatan Penting

- **Keamanan**: Jangan pernah share file `config.json` yang berisi mnemonic kamu
- **Gas Fee**: Pastikan saldo wallet cukup untuk gas (minimal 0.1 TON)
- **Testnet Dulu**: Selalu test di testnet sebelum mainnet
- **Op Code**: Beberapa kontrak mungkin menggunakan op code berbeda. Sesuaikan di `index.js` jika perlu
- **DYOR**: Selalu riset kontrak NFT sebelum mint untuk menghindari scam

## Troubleshooting

| Error | Solusi |
|-------|--------|
| "Insufficient balance" | Tambah saldo TON di wallet |
| "Invalid mnemonic" | Cek ulang 24 kata seed phrase |
| "Timeout" | Naikkan `timeout_sec` di config |
| "Contract not found" | Pastikan alamat kontrak benar |
| "Bounce error" | Kontrak mungkin belum aktif atau alamat salah |

## Lisensi

MIT License
