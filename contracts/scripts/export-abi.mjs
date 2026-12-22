// Menyalin ABI kontrak hasil compile ke website (web/lib/abi.ts).
// Jalankan lewat: npm run export-abi
// File hasilnya di-commit, supaya website bisa di-build di Vercel tanpa folder contracts.

import { readFile, writeFile } from "node:fs/promises";

const read = async (name) => JSON.parse(await readFile(`artifacts/contracts/${name}.sol/${name}.json`, "utf8")).abi;

const escrow = await read("NusaBeanEscrow");
const token = await read("MockStablecoin");

const out = `// FILE INI DIBUAT OTOMATIS oleh contracts/scripts/export-abi.mjs. Jangan diedit manual.
// Jalankan ulang \`npm run export-abi\` di folder contracts setiap kali kontrak berubah.

export const escrowAbi = ${JSON.stringify(escrow, null, 2)} as const;

export const tokenAbi = ${JSON.stringify(token, null, 2)} as const;
`;
await writeFile("../web/lib/abi.ts", out);
console.log("ABI ditulis ke web/lib/abi.ts");
