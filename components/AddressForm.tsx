'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { detectAddress } from '@/lib/address';
import s from './Field.module.css';

export function AddressForm() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);
  return (
    <>
      <form
        className={s.field}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const v = value.trim();
          if (!detectAddress(v)) {
            setError(true);
            return;
          }
          router.push(`/w/${encodeURIComponent(v)}`);
        }}
      >
        <input
          aria-label="Wallet address"
          placeholder="0x…, name.eth, T… or a Solana address"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          value={value}
          aria-invalid={error}
          aria-describedby={error ? 'addr-err' : undefined}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(false);
          }}
        />
        <button type="submit">Wrap my year</button>
      </form>
      {error && (
        <p className={s.err} id="addr-err" role="alert">
          That doesn&apos;t look like a wallet address.
        </p>
      )}
    </>
  );
}
