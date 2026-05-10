const { TonClient, WalletContractV4, internal, toNano } = require("@ton/ton");
const { mnemonicToPrivateKey } = require("@ton/crypto");
const { getHttpEndpoint } = require("@orbs-network/ton-access");
const { Cell, beginCell, Address } = require("@ton/core");
const config = require("./config.json");

// =============================================
// TON AUTO-MINT NFT SCRIPT
// Mendukung: Free Mint, Paid Mint, Whitelist Mint
// Blockchain: TON
// =============================================

const COLORS = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
};

function log(message, color = "reset") {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`${COLORS[color]}[${timestamp}] ${message}${COLORS.reset}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// =============================================
// WALLET SETUP
// =============================================
async function initWallet() {
  log("🔐 Menginisialisasi wallet...", "cyan");

  const mnemonic = config.wallet.mnemonic.split(" ");
  const keyPair = await mnemonicToPrivateKey(mnemonic);

  const endpoint = await getHttpEndpoint({
    network: config.network === "mainnet" ? "mainnet" : "testnet",
  });

  const client = new TonClient({ endpoint });

  const wallet = WalletContractV4.create({
    publicKey: keyPair.publicKey,
    workchain: 0,
  });

  const walletContract = client.open(wallet);
  const balance = await walletContract.getBalance();

  log(`✅ Wallet: ${wallet.address.toString()}`, "green");
  log(`💰 Balance: ${Number(balance) / 1e9} TON`, "green");

  return { client, wallet, walletContract, keyPair };
}

// =============================================
// MINT FUNCTIONS
// =============================================

/**
 * Free Mint - Mint NFT gratis (hanya bayar gas)
 */
async function freeMint(walletContract, keyPair) {
  log("🆓 Memulai FREE MINT...", "magenta");

  const contractAddress = Address.parse(config.mint.contract_address);
  const seqno = await walletContract.getSeqno();

  // Standar message body untuk free mint di TON NFT
  const mintBody = beginCell()
    .storeUint(0, 32) // op code untuk mint (bervariasi per kontrak)
    .storeStringTail("mint")
    .endCell();

  await walletContract.sendTransfer({
    secretKey: keyPair.secretKey,
    seqno: seqno,
    messages: [
      internal({
        to: contractAddress,
        value: toNano(config.gas.amount),
        body: mintBody,
        bounce: true,
      }),
    ],
  });

  log(`✅ Free Mint TX terkirim! Seqno: ${seqno}`, "green");
  return seqno;
}

/**
 * Paid Mint - Mint NFT dengan membayar harga tertentu
 */
async function paidMint(walletContract, keyPair) {
  log("💎 Memulai PAID MINT...", "magenta");

  const contractAddress = Address.parse(config.mint.contract_address);
  const seqno = await walletContract.getSeqno();
  const mintPrice = config.mint.price_per_nft;
  const totalValue =
    parseFloat(mintPrice) * config.mint.quantity +
    parseFloat(config.gas.amount);

  // Message body untuk paid mint
  const mintBody = beginCell()
    .storeUint(1, 32) // op code untuk paid mint
    .storeUint(config.mint.quantity, 32) // jumlah NFT
    .endCell();

  await walletContract.sendTransfer({
    secretKey: keyPair.secretKey,
    seqno: seqno,
    messages: [
      internal({
        to: contractAddress,
        value: toNano(totalValue.toString()),
        body: mintBody,
        bounce: true,
      }),
    ],
  });

  log(
    `✅ Paid Mint TX terkirim! Harga: ${totalValue} TON | Seqno: ${seqno}`,
    "green"
  );
  return seqno;
}

/**
 * Whitelist Mint - Mint dengan proof whitelist
 */
async function whitelistMint(walletContract, keyPair) {
  log("📋 Memulai WHITELIST MINT...", "magenta");

  if (!config.whitelist.enabled || config.whitelist.proof.length === 0) {
    log("❌ Whitelist belum dikonfigurasi! Cek config.json", "red");
    return null;
  }

  const contractAddress = Address.parse(config.mint.contract_address);
  const seqno = await walletContract.getSeqno();
  const totalValue =
    parseFloat(config.mint.price_per_nft || "0") +
    parseFloat(config.gas.amount);

  // Bangun proof cell dari whitelist data
  let proofCell = beginCell();
  for (const proofItem of config.whitelist.proof) {
    proofCell.storeBuffer(Buffer.from(proofItem, "hex"));
  }

  // Message body untuk whitelist mint
  const mintBody = beginCell()
    .storeUint(2, 32) // op code untuk whitelist mint
    .storeUint(config.mint.quantity, 32)
    .storeRef(proofCell.endCell())
    .endCell();

  await walletContract.sendTransfer({
    secretKey: keyPair.secretKey,
    seqno: seqno,
    messages: [
      internal({
        to: contractAddress,
        value: toNano(totalValue.toString()),
        body: mintBody,
        bounce: true,
      }),
    ],
  });

  log(`✅ Whitelist Mint TX terkirim! Seqno: ${seqno}`, "green");
  return seqno;
}

// =============================================
// AUTO-DETECT MINT TYPE
// =============================================
async function detectMintType(client) {
  if (!config.advanced.auto_detect_mint_type) {
    return config.mint.mint_type;
  }

  log("🔍 Auto-detecting mint type...", "yellow");

  try {
    const contractAddress = Address.parse(config.mint.contract_address);
    const result = await client.runMethod(contractAddress, "get_nft_data");

    // Coba deteksi berdasarkan data kontrak
    log("ℹ️  Menggunakan mint type dari config: " + config.mint.mint_type, "yellow");
    return config.mint.mint_type;
  } catch (error) {
    log("⚠️  Auto-detect gagal, menggunakan config: " + config.mint.mint_type, "yellow");
    return config.mint.mint_type;
  }
}

// =============================================
// WAIT FOR TRANSACTION CONFIRMATION
// =============================================
async function waitForTransaction(walletContract, seqno) {
  log("⏳ Menunggu konfirmasi transaksi...", "yellow");

  const timeout = config.advanced.timeout_sec * 1000;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const currentSeqno = await walletContract.getSeqno();
    if (currentSeqno > seqno) {
      log("✅ Transaksi terkonfirmasi!", "green");
      return true;
    }
    await sleep(2000);
  }

  log("⚠️  Timeout menunggu konfirmasi. Cek manual di explorer.", "yellow");
  return false;
}

// =============================================
// MAIN EXECUTION
// =============================================
async function main() {
  console.log("");
  log("═══════════════════════════════════════════", "cyan");
  log("   🚀 TON AUTO-MINT NFT SCRIPT", "cyan");
  log("═══════════════════════════════════════════", "cyan");
  console.log("");

  try {
    // 1. Init wallet
    const { client, wallet, walletContract, keyPair } = await initWallet();

    // 2. Detect mint type
    const mintType = await detectMintType(client);
    log(`📌 Mint Type: ${mintType.toUpperCase()}`, "cyan");
    log(`📌 Kontrak: ${config.mint.contract_address}`, "cyan");
    log(`📌 Quantity: ${config.mint.quantity}`, "cyan");
    log(`📌 Network: ${config.network}`, "cyan");
    console.log("");

    // 3. Loop mint
    const totalMints = config.advanced.loop_mint
      ? config.advanced.loop_count
      : 1;

    for (let i = 0; i < totalMints; i++) {
      if (totalMints > 1) {
        log(`\n--- Mint ${i + 1}/${totalMints} ---`, "cyan");
      }

      let seqno = null;
      let retries = 0;

      while (retries < config.mint.max_retry) {
        try {
          // Pilih fungsi mint berdasarkan type
          switch (mintType.toLowerCase()) {
            case "free":
              seqno = await freeMint(walletContract, keyPair);
              break;
            case "paid":
              seqno = await paidMint(walletContract, keyPair);
              break;
            case "whitelist":
              seqno = await whitelistMint(walletContract, keyPair);
              break;
            default:
              log(`❌ Mint type tidak dikenal: ${mintType}`, "red");
              process.exit(1);
          }

          if (seqno !== null) {
            await waitForTransaction(walletContract, seqno);
            break;
          }
        } catch (error) {
          retries++;
          log(
            `❌ Error (percobaan ${retries}/${config.mint.max_retry}): ${error.message}`,
            "red"
          );

          if (retries < config.mint.max_retry) {
            log("🔄 Mencoba ulang...", "yellow");
            await sleep(3000);
          }
        }
      }

      // Delay antar mint
      if (i < totalMints - 1) {
        log(
          `⏱️  Delay ${config.mint.delay_between_mint_ms}ms sebelum mint berikutnya...`,
          "yellow"
        );
        await sleep(config.mint.delay_between_mint_ms);
      }
    }

    console.log("");
    log("═══════════════════════════════════════════", "green");
    log("   ✅ SELESAI! Semua mint telah diproses.", "green");
    log("═══════════════════════════════════════════", "green");
  } catch (error) {
    log(`❌ Fatal Error: ${error.message}`, "red");
    console.error(error);
    process.exit(1);
  }
}

// Run
main();
