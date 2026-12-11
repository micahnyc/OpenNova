/** OpenSpace returns Lua results as a dictionary keyed "1", "2", ...; this gets the first. */
export function firstReturn(payload: unknown): unknown {
  if (Array.isArray(payload)) return payload[0];
  if (payload && typeof payload === 'object') {
    const values = payload as Record<string, unknown>;
    return '1' in values ? values['1'] : Object.values(values)[0];
  }
  return payload;
}
