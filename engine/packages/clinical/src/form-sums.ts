// The two sums AMPATH's forms ask for by name (specs/o4-forms-s5-amendment.md, table 3b). Pure.

/** Body surface area from height in cm and weight in kg: √(height × weight ÷ 3600), two places; null when either is missing or 0. */
export function bodySurfaceArea(heightCm: number | null, weightKg: number | null): number | null {
  if (!heightCm || !weightKg || heightCm < 0 || weightKg < 0) return null;
  return Number(Math.sqrt((heightCm * weightKg) / 3600).toFixed(2));
}

/** Term pregnancies plus one and abortions plus one, each only when a whole number; one less when both are given. */
export function gravida(term: number | null, abortion: number | null): number | null {
  const parts = [term, abortion].filter((n): n is number => n !== null && Number.isInteger(n));
  if (parts.length === 0) return null;
  const sum = parts.reduce((total, n) => total + n + 1, 0);
  return parts.length === 2 ? sum - 1 : sum;
}
