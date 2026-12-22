// Fungsi deploy yang dipakai bersama oleh scripts/deploy.ts (Sepolia) dan scripts/demo-local.ts (lokal).

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { NetworkConnection } from "hardhat/types/network";
import { getAddress, isAddress, type Address } from "viem";

export interface DeployOptions {
  treasury: Address;
  attestationWindow: bigint;
  confirmationWindow: bigint;
  koperasi: Address[];
  qgrader: Address[];
  arbiter: Address[];
}

export interface DeploymentInfo {
  network: string;
  chainId: number;
  escrow: Address;
  token: Address;
  treasury: Address;
  deployBlock: string;
  attestationWindow: string;
  confirmationWindow: string;
  roles: { koperasi: Address[]; qgrader: Address[]; arbiter: Address[] };
  deployedAt: string;
}

/** "0xabc, 0xdef" -> [0xAbc, 0xDef]. Alamat yang tidak valid membuat script berhenti. */
export function parseAddressList(name: string, value: string | undefined): Address[] {
  if (!value || value.trim() === "") return [];
  return value.split(",").map((raw) => {
    const a = raw.trim();
    if (!isAddress(a)) throw new Error(`${name}: "${a}" bukan alamat Ethereum yang valid`);
    return getAddress(a);
  });
}

export async function deployNusaBean(conn: NetworkConnection, opts: DeployOptions): Promise<DeploymentInfo> {
  const { viem } = conn;
  const publicClient = await viem.getPublicClient();
  const deployBlock = await publicClient.getBlockNumber();

  console.log("1/3 Deploy MockStablecoin (mUSDC)...");
  const token = await viem.deployContract("MockStablecoin");
  console.log(`    ${token.address}`);

  console.log("2/3 Deploy NusaBeanEscrow...");
  const escrow = await viem.deployContract("NusaBeanEscrow", [token.address, opts.treasury, opts.attestationWindow, opts.confirmationWindow]);
  console.log(`    ${escrow.address}`);

  console.log("3/3 Memberi peran...");
  const roles: [string, `0x${string}`, Address[]][] = [
    ["Koperasi", await escrow.read.KOPERASI_ROLE(), opts.koperasi],
    ["Q-grader", await escrow.read.QGRADER_ROLE(), opts.qgrader],
    ["Arbiter", await escrow.read.ARBITER_ROLE(), opts.arbiter],
  ];
  for (const [label, role, addrs] of roles) {
    for (const a of addrs) {
      const hash = await escrow.write.grantRole([role, a]);
      await publicClient.waitForTransactionReceipt({ hash });
      console.log(`    ${label}: ${a}`);
    }
  }

  return {
    network: conn.networkName,
    chainId: await publicClient.getChainId(),
    escrow: escrow.address,
    token: token.address,
    treasury: opts.treasury,
    deployBlock: deployBlock.toString(),
    attestationWindow: opts.attestationWindow.toString(),
    confirmationWindow: opts.confirmationWindow.toString(),
    roles: { koperasi: opts.koperasi, qgrader: opts.qgrader, arbiter: opts.arbiter },
    deployedAt: new Date().toISOString(),
  };
}

/** Menyimpan alamat hasil deploy ke deployments/<jaringan>.json (bukan rahasia, boleh di-commit). */
export async function saveDeployment(info: DeploymentInfo): Promise<string> {
  const dir = path.resolve("deployments");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${info.network}.json`);
  await writeFile(file, JSON.stringify(info, null, 2) + "\n");
  return file;
}

/** Baris variabel lingkungan untuk website (web/.env.local atau pengaturan Vercel). */
export function webEnvLines(info: DeploymentInfo, chain: "sepolia" | "local"): string {
  return [
    `NEXT_PUBLIC_CHAIN=${chain}`,
    `NEXT_PUBLIC_ESCROW_ADDRESS=${info.escrow}`,
    `NEXT_PUBLIC_TOKEN_ADDRESS=${info.token}`,
    `NEXT_PUBLIC_DEPLOY_BLOCK=${info.deployBlock}`,
  ].join("\n");
}
