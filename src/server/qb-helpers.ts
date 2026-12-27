export function nowIso() {
  return new Date().toISOString();
}

export function asBool(value: number) {
  return value === 1;
}

export function asFlag(value: boolean) {
  return value ? 1 : 0;
}

export function randomIndex(max: number) {
  if (max <= 1) return 0;
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  const value = buffer[0] ?? 0;
  return value % max;
}

export function requireText(value: string, label: string) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  return trimmed;
}
