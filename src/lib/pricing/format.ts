// Money formatting in Indian style (₹1,25,000).

export function formatINR(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

/** Short form for calendar cells: ₹9,500 → ₹9.5k, ₹1,20,000 → ₹1.2L */
export function compactINR(n: number): string {
  const trim = (x: number) => (Math.round(x * 10) / 10).toString();
  if (n >= 100_000) return `₹${trim(n / 100_000)}L`;
  if (n >= 1000) return `₹${trim(n / 1000)}k`;
  return `₹${n}`;
}
