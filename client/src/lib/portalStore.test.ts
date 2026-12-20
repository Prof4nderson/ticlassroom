import { beforeEach, describe, expect, it } from "vitest";
import defaultPortal from "../data/portal.json";
import { getPortalData, resetPortalData, savePortalData } from "./portalStore";

const values = new Map<string, string>();
const windowMock = {
  localStorage: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  dispatchEvent: () => true,
};

beforeEach(() => {
  values.clear();
  Object.assign(globalThis, { window: windowMock });
});

describe("portalStore", () => {
  it("persists an edited portal configuration and restores it", () => {
    const edited = { ...defaultPortal, site: { ...defaultPortal.site, title: "Novo sinal" } };
    savePortalData(edited);
    expect(getPortalData().site.title).toBe("Novo sinal");
    resetPortalData();
    expect(getPortalData().site.title).toBe(defaultPortal.site.title);
  });
});
