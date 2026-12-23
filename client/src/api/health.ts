// Validate API responses at runtime: TypeScript types alone cannot do this.
export function parseHealth(value: unknown): 'ok' {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('status' in value) ||
    value.status !== 'ok'
  ) {
    throw new Error('Unexpected health response');
  }
  return value.status;
}

export async function getHealth(signal?: AbortSignal): Promise<'ok'> {
  const response = await fetch('/api/health', { signal, cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Health request failed: ${response.status}`);
  }
  return parseHealth(await response.json());
}
