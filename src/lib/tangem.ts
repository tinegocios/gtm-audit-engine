import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// Tangem checkout = crypto transfer to the platform's Tangem wallet address.
// Network/asset configured via env; defaults target Base Sepolia testnet USDC.

export const TANGEM_CONFIG = {
  walletAddress: process.env.TANGEM_WALLET_ADDRESS ?? "",
  rpcUrl: process.env.TANGEM_RPC_URL ?? "https://base-sepolia.api.onfinality.io/public",
  usdcAddress: process.env.TANGEM_USDC_ADDRESS ?? "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
  chainName: process.env.TANGEM_CHAIN_NAME ?? "Base Sepolia",
  chainId: Number(process.env.TANGEM_CHAIN_ID ?? "84532"),
  assetSymbol: process.env.TANGEM_ASSET_SYMBOL ?? "USDC",
  decimals: 6,
};

export function isTangemConfigured() {
  return /^0x[a-fA-F0-9]{40}$/.test(TANGEM_CONFIG.walletAddress);
}

export type WalletTransfer = {
  txHash: string;
  from: string;
  to: string;
  amount: number;
  amountRaw?: string;
  logIndex?: string;
  timestamp: number | null;
  blockNumber: number;
};

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const BLOCKS_PER_POLL_WINDOW = 40_000; // ~22h on Base Sepolia (2s blocks)
const ACTIVITY_BLOCK_RANGE = 30_000; // ~16h de historial para /wallet
const ACTIVITY_MAX_LOGS = 25;

function padAddress(addr: string) {
  return "0x" + addr.toLowerCase().replace("0x", "").padStart(64, "0");
}

// Public Base Sepolia RPCs — primary from env, rest as fallbacks (free endpoints flap).
const RPC_FALLBACKS = [
  "https://base-sepolia.api.onfinality.io/public",
  "https://base-sepolia.gateway.tenderly.co",
];

async function rpcOnce(url: string, method: string, params: unknown[]): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`RPC ${res.status}`);
  const json = (await res.json()) as { result?: unknown; error?: { message: string } };
  if (json.error) throw new Error(json.error.message);
  return json.result;
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const urls = [TANGEM_CONFIG.rpcUrl, ...RPC_FALLBACKS.filter((u) => u !== TANGEM_CONFIG.rpcUrl)];
  let lastErr: unknown = null;
  for (const url of urls) {
    try {
      return (await rpcOnce(url, method, params)) as T;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Todos los RPC fallaron");
}

async function blockTimestamp(blockNumber: string): Promise<number> {
  const block = await rpc<{ timestamp: string } | null>("eth_getBlockByNumber", [blockNumber, false]);
  return block ? parseInt(block.timestamp, 16) : 0;
}

// Unique charge amount: base 5 USD + encoded cents (0.01–0.99) so each
// on-chain transfer maps to exactly one payment (ERC-20 has no memo field).
export function uniqueTangemAmount(existingCount: number): number {
  const cents = (existingCount % 99) + 1;
  return Number((5 + cents / 100).toFixed(2));
}

export type PaymentRequestInfo = {
  paymentId: string;
  amount: number;
  currency: string;
  address: string;
  chainName: string;
  chainId: number;
  assetSymbol: string;
  rpcUrl: string;
  status: string;
  createdAt: string;
};

export function paymentRequestInfo(payment: {
  id: string;
  amount: unknown;
  currency: string;
  status: string;
  createdAt: Date;
}): PaymentRequestInfo {
  return {
    paymentId: payment.id,
    amount: Number(payment.amount),
    currency: payment.currency,
    address: TANGEM_CONFIG.walletAddress,
    chainName: TANGEM_CONFIG.chainName,
    chainId: TANGEM_CONFIG.chainId,
    assetSymbol: TANGEM_CONFIG.assetSymbol,
    rpcUrl: TANGEM_CONFIG.rpcUrl,
    status: payment.status,
    createdAt: payment.createdAt.toISOString(),
  };
}

export type WalletOverview = {
  address: string;
  chainName: string;
  chainId: number;
  explorerUrl: string;
  ethBalance: number | null;
  usdcBalance: number | null;
  error?: string;
};

// Read-only wallet overview for the public /wallet page.
// ETH via eth_getBalance; USDC via balanceOf() eth_call on the token contract.
export async function getWalletOverview(): Promise<WalletOverview> {
  const base: WalletOverview = {
    address: TANGEM_CONFIG.walletAddress,
    chainName: TANGEM_CONFIG.chainName,
    chainId: TANGEM_CONFIG.chainId,
    explorerUrl: `https://sepolia.basescan.org/address/${TANGEM_CONFIG.walletAddress}`,
    ethBalance: null,
    usdcBalance: null,
  };
  if (!isTangemConfigured()) return { ...base, error: "Wallet no configurada" };

  try {
    const ethHex = await rpc<string>("eth_getBalance", [TANGEM_CONFIG.walletAddress, "latest"]);
    base.ethBalance = Number(BigInt(ethHex)) / 1e18;
  } catch {
    base.error = "No se pudo leer ETH";
  }

  try {
    const data = "0x70a08231" + TANGEM_CONFIG.walletAddress.toLowerCase().replace("0x", "").padStart(64, "0");
    const raw = await rpc<string>("eth_call", [{ to: TANGEM_CONFIG.usdcAddress, data }, "latest"]);
    base.usdcBalance = Number(BigInt(raw)) / 10 ** TANGEM_CONFIG.decimals;
  } catch {
    // USDC read failure is non-fatal
  }
  return base;
}

// Recent USDC transfers touching the wallet (in & out), for the /wallet activity feed.
export async function getWalletActivity(): Promise<{ transfers: WalletTransfer[]; error?: string }> {
  if (!isTangemConfigured()) return { transfers: [], error: "Wallet no configurada" };

  type Log = { transactionHash: string; blockNumber: string; logIndex: string; topics: string[]; data: string };
  const walletTopic = padAddress(TANGEM_CONFIG.walletAddress);

  try {
    const latestHex = await rpc<string>("eth_blockNumber", []);
    const latest = parseInt(latestHex, 16);
    const fromBlock = Math.max(0, latest - ACTIVITY_BLOCK_RANGE);
    const range = {
      address: TANGEM_CONFIG.usdcAddress,
      fromBlock: "0x" + fromBlock.toString(16),
      toBlock: "latest",
    };

    const [incoming, outgoing] = await Promise.all([
      rpc<Log[]>("eth_getLogs", [{ ...range, topics: [TRANSFER_TOPIC, null, walletTopic] }]),
      rpc<Log[]>("eth_getLogs", [{ ...range, topics: [TRANSFER_TOPIC, walletTopic, null] }]),
    ]);

    const seen = new Set<string>();
    const transfers: WalletTransfer[] = [];
    for (const log of [...incoming, ...outgoing]) {
      const key = `${log.transactionHash}:${log.logIndex}`;
      if (seen.has(key) || log.topics.length < 3) continue;
      seen.add(key);
      const from = "0x" + log.topics[1].slice(-40);
      const to = "0x" + log.topics[2].slice(-40);
      const amount = Number(BigInt(log.data)) / 10 ** TANGEM_CONFIG.decimals;
      transfers.push({
        txHash: log.transactionHash,
        from,
        to,
        amount,
        amountRaw: BigInt(log.data).toString(),
        logIndex: log.logIndex,
        timestamp: null,
        blockNumber: parseInt(log.blockNumber, 16),
      });
    }

    transfers.sort((a, b) => b.blockNumber - a.blockNumber);
    const top = transfers.slice(0, ACTIVITY_MAX_LOGS);

    // Block timestamps for display (bounded unique blocks)
    const blocks = [...new Set(top.map((t) => t.blockNumber))].slice(0, ACTIVITY_MAX_LOGS);
    const ts = await Promise.all(
      blocks.map(async (b) => {
        try {
          const blk = await rpc<{ timestamp: string } | null>("eth_getBlockByNumber", ["0x" + b.toString(16), false]);
          return [b, blk ? parseInt(blk.timestamp, 16) : null] as const;
        } catch {
          return [b, null] as const;
        }
      }),
    );
    const tsMap = new Map(ts);
    for (const t of top) t.timestamp = tsMap.get(t.blockNumber) ?? null;

    return { transfers: top };
  } catch (e) {
    return { transfers: [], error: e instanceof Error ? e.message : "Error consultando actividad" };
  }
}

// Check chain for an incoming USDC transfer matching this payment's exact
// amount to our wallet, after the payment was created. On match, mark paid.
export async function verifyTangemPayment(paymentId: string): Promise<{ verified: boolean; txHash?: string; error?: string }> {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { project: true } });
  if (!payment) return { verified: false, error: "Pago no encontrado" };
  if (payment.status !== "pending") return { verified: payment.status === "paid", txHash: payment.externalReference ?? undefined };
  if (payment.method !== "tangem_test") return { verified: false, error: "No es un pago Tangem" };
  if (!isTangemConfigured()) return { verified: false, error: "Wallet Tangem no configurada" };

  const expectedRaw = BigInt(Math.round(Number(payment.amount) * 10 ** TANGEM_CONFIG.decimals));
  const createdTs = Math.floor(payment.createdAt.getTime() / 1000) - 120; // 2min clock skew buffer

  try {
    const latestHex = await rpc<string>("eth_blockNumber", []);
    const latest = parseInt(latestHex, 16);
    const fromBlock = Math.max(0, latest - BLOCKS_PER_POLL_WINDOW);

    const logs = await rpc<{ blockNumber: string; transactionHash: string; data: string }[]>("eth_getLogs", [
      {
        address: TANGEM_CONFIG.usdcAddress,
        topics: [TRANSFER_TOPIC, null, padAddress(TANGEM_CONFIG.walletAddress)],
        fromBlock: "0x" + fromBlock.toString(16),
        toBlock: "latest",
      },
    ]);

    for (const log of logs) {
      if (log.data.toLowerCase() !== "0x" + expectedRaw.toString(16).padStart(64, "0")) continue;
      const ts = await blockTimestamp(log.blockNumber);
      if (ts > 0 && ts < createdTs) continue;

      await prisma.$transaction([
        prisma.payment.update({
          where: { id: paymentId },
          data: { status: "paid", externalReference: log.transactionHash },
        }),
        prisma.project.update({ where: { id: payment.projectId }, data: { status: "paid" } }),
      ]);
      await logAudit({
        actorUserId: null,
        clientId: payment.clientId,
        action: "payment.confirmed",
        entityType: "payment",
        entityId: paymentId,
        metadata: { method: payment.method, projectId: payment.projectId, txHash: log.transactionHash, public: true },
      });
      return { verified: true, txHash: log.transactionHash };
    }
    return { verified: false };
  } catch (e) {
    return { verified: false, error: e instanceof Error ? e.message : "Error consultando la red" };
  }
}
