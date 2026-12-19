// Share the same rules across workshop and transversal exercises.
export function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function numericDistractors(prompt: string, answer: number, errors: number[] = []) {
  const min = /multiplicité algébrique|indice de nilpotence/i.test(prompt) ? 1
    : /dimension|\bdim\(|\brang\b|combien de (?:vecteurs|paramètres)|cardinal|norme|distance|aire du|d\(u,v\)²/i.test(prompt) ? 0
    : -Infinity;
  // Vary the rank of the key, then take plausible mistakes on either side.
  // Never invent a negative dimension to fill a slot.
  const below = Math.floor(Math.random() * (Math.min(3, answer - min) + 1));
  const alternatives: number[] = [];
  for (const sign of [-1, 1]) {
    const count = sign < 0 ? below : 3 - below;
    const offsets = shuffled([1, 2, 3, 4, Math.max(1, Math.round(Math.abs(answer) / 2))]);
    const pool = [...shuffled(errors), ...offsets.map(d => answer + sign * d)];
    if (min === -Infinity && Math.random() < 0.4) pool.unshift(-answer);
    const valid = [...new Set(pool)].filter(x => x >= min && (x - answer) * sign > 0);
    alternatives.push(...valid.slice(0, count));
  }
  return alternatives.map(String);
}

// Cross two independent mistakes. Every changed component then appears
// twice with each value, and no fixed row, column or sign identifies the key.
export function componentDistractors(values: number[], mistakes: number[][] = []) {
  const indices = shuffled(values.map((_, i) => i));
  const split = 1 + Math.floor(Math.random() * (indices.length - 1));
  const first = new Set(indices.slice(0, split));
  const candidate = shuffled(mistakes).find(row =>
    row.length === values.length && row.some((x, i) => x !== values[i]));
  const other = values.map((value, i) => {
    if (candidate && candidate[i] !== value) return candidate[i];
    if (value !== 0 && Math.random() < 0.25) return -value;
    return value + shuffled([-2, -1, 1, 2])[0];
  });
  return [
    values.map((x, i) => first.has(i) ? other[i] : x),
    values.map((x, i) => first.has(i) ? x : other[i]),
    other,
  ];
}
