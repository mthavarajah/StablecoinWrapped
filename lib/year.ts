export function defaultYear(): number {
  const y = Number(process.env.WRAP_DEFAULT_YEAR);
  return Number.isInteger(y) && y >= 2015 && y <= 2100 ? y : 2026;
}

export function parseYear(v: string | null | undefined): number {
  const y = Number(v);
  return Number.isInteger(y) && y >= 2015 && y <= 2100 ? y : defaultYear();
}
