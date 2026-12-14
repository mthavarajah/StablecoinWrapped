/**
 * Cross-checks data/tokens.json against chain state through public RPCs (no keys):
 * EVM tokens must report the listed decimals and have contract code; Solana mints must report the decimals.
 * Run: npx tsx scripts/verify-seed.ts
 */
import tokens from '../data/tokens.json';

const RPC: Record<string, string> = {
  ethereum: 'https://ethereum-rpc.publicnode.com',
  base: 'https://base-rpc.publicnode.com',
  arbitrum: 'https://arbitrum-one-rpc.publicnode.com',
  optimism: 'https://optimism-rpc.publicnode.com',
  polygon: 'https://polygon-bor-rpc.publicnode.com',
  solana: 'https://api.mainnet-beta.solana.com',
};

async function rpc(url: string, method: string, params: unknown[]) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const j = (await r.json()) as { result?: unknown; error?: unknown };
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
}

async function main() {
  let bad = 0;
  for (const t of tokens) {
    let got: number | string = '?';
    try {
      if (t.chain === 'solana') {
        const res = (await rpc(RPC.solana, 'getTokenSupply', [t.address])) as { value: { decimals: number } };
        got = res.value.decimals;
      } else if (RPC[t.chain]) {
        const hex = (await rpc(RPC[t.chain], 'eth_call', [{ to: t.address, data: '0x313ce567' }, 'latest'])) as string;
        got = parseInt(hex, 16);
      } else {
        console.log(`skip  ${t.chain} ${t.symbol} (no public RPC check)`);
        continue;
      }
    } catch (e) {
      got = 'error ' + (e as Error).message.slice(0, 80);
    }
    const ok = got === t.decimals;
    if (!ok) bad++;
    console.log(`${ok ? 'ok   ' : 'FAIL '} ${t.chain.padEnd(9)} ${t.symbol.padEnd(6)} ${t.address} decimals=${got}`);
  }
  process.exit(bad ? 1 : 0);
}
main();
