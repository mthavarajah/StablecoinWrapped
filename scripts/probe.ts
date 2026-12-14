/**
 * Prints transfer counts and fee totals per chain for a real wallet.
 * Usage: npm run probe -- <address|name.eth> [year] [tz]
 * Reads ALCHEMY_API_KEY, HELIUS_API_KEY, TRONGRID_API_KEY from .env.local.
 */
import { existsSync } from 'node:fs';
import { detectAddress, namehash } from '../lib/address';
import { chainsFor } from '../lib/request';
import { yearRange } from '../lib/time';
import { fetchEvm, resolveEns } from '../lib/providers/alchemy';
import { fetchSolana } from '../lib/providers/helius';
import { fetchTron } from '../lib/providers/trongrid';
import { priceFees } from '../lib/prices';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

async function main() {
  const [input, yearArg, tzArg] = process.argv.slice(2);
  const d = input ? detectAddress(input) : null;
  if (!d) throw new Error('usage: npm run probe -- <address> [year] [tz]');
  const year = Number(yearArg ?? 2026);
  const tz = tzArg ?? 'UTC';
  const range = yearRange(year, tz);
  let address = d.kind === 'ens' ? '' : d.address;
  if (d.kind === 'ens') {
    address = (await resolveEns(d.name, process.env.ALCHEMY_API_KEY ?? '', namehash(d.name))) ?? '';
    if (!address) throw new Error('ENS name did not resolve');
    console.log(`${d.name} → ${address}`);
  }
  for (const chain of chainsFor(d)) {
    const t0 = Date.now();
    try {
      const r =
        chain === 'solana'
          ? await fetchSolana(address, range, process.env.HELIUS_API_KEY ?? '')
          : chain === 'tron'
            ? await fetchTron(address, range, process.env.TRONGRID_API_KEY ?? '')
            : await fetchEvm(chain, address, range, process.env.ALCHEMY_API_KEY ?? '');
      const fees = await priceFees(r.fees);
      const usd = fees.reduce((a, f) => a + f.usd, 0);
      const vol = r.transfers.reduce((a, t) => a + (t.direction === 'self' ? 0 : t.amount), 0);
      console.log(
        `${chain.padEnd(9)} transfers=${String(r.transfers.length).padStart(5)}${r.capped ? '+' : ' '} ` +
          `volume=$${Math.round(vol).toLocaleString('en-US').padStart(12)} feeTx=${String(fees.length).padStart(5)} ` +
          `fees=$${usd.toFixed(2).padStart(9)}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`,
      );
    } catch (e) {
      console.log(`${chain.padEnd(9)} error: ${(e as Error).message}`);
    }
  }
}

main().catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
