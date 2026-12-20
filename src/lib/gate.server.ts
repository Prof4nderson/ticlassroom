import { createHash, timingSafeEqual } from "node:crypto";

import portal from "@/data/portal.json";

/**
 * Comparação em tempo constante (hash para evitar vazar o tamanho da senha).
 * Funciona igual em Windows (dev) e Linux (produção) — usa apenas node:crypto.
 */
export function passwordMatches(input: string, expected: string) {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export function getPortalData() {
  return portal;
}
