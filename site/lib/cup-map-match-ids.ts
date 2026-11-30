export const CUP_MAP_MATCH_ID_FIELD = "cupMapMatchId";

const dotaMatchIdPattern = /^\d{5,20}$/;
const matchPagePattern = /^\/matches\/(\d{5,20})(?:\/|$)/;
const supportedHosts = new Set(["dotabuff.com", "www.dotabuff.com", "stratz.com", "www.stratz.com"]);

function extractDotaMatchId(value: string) {
  if (dotaMatchIdPattern.test(value)) return value;
  const url = URL.parse(value);
  if (url && ["https:", "http:"].includes(url.protocol) && supportedHosts.has(url.hostname)) {
    return url.pathname.match(matchPagePattern)?.[1];
  }
}

export function parseCupMapMatchIds(
  input: unknown,
  bestOf: number,
): { ids?: (string | null)[]; error?: string } {
  if (input === undefined) return {};
  if (!Array.isArray(input) || input.length > bestOf) {
    return { error: "Количество полей для карт превышает формат серии" };
  }

  const ids: (string | null)[] = [];
  for (const [index, rawValue] of input.entries()) {
    const value = typeof rawValue === "string" ? rawValue.trim() : rawValue;
    if (value === "" || value === null) {
      ids.push(null);
      continue;
    }
    const id = typeof value === "string" ? extractDotaMatchId(value) : undefined;
    if (!id) {
      return { error: `Карта ${index + 1}: введите ID матча Dota 2 или ссылку на матч в Dotabuff или STRATZ` };
    }
    if (ids.includes(id)) {
      return { error: `Карта ${index + 1}: этот ID уже указан для другой карты` };
    }
    ids.push(id);
  }
  return { ids };
}
