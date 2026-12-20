import { beforeEach, describe, expect, it, vi } from "vitest";
import { startLogin } from "./const";
import { OAUTH_STATE_COOKIE } from "@shared/const";

const locationMock = {
  origin: "http://localhost:3000",
  protocol: "http:",
  href: "",
};

const documentMock = {
  cookie: "",
};

beforeEach(() => {
  documentMock.cookie = "";
  locationMock.protocol = "http:";
  Object.assign(globalThis, {
    window: { location: locationMock },
    document: documentMock,
  });
  vi.stubEnv("VITE_OAUTH_PORTAL_URL", "http://auth.test");
  vi.stubEnv("VITE_APP_ID", "test-app");
});

describe("startLogin", () => {
  it("uses Lax cookies for HTTP local development", () => {
    startLogin();
    expect(documentMock.cookie).toMatch(new RegExp(`^${OAUTH_STATE_COOKIE}=`));
    expect(documentMock.cookie).toContain("SameSite=Lax");
    expect(documentMock.cookie).not.toContain("Secure");
  });

  it("uses None; Secure cookies for HTTPS production", () => {
    locationMock.protocol = "https:";
    startLogin();
    expect(documentMock.cookie).toContain("SameSite=None");
    expect(documentMock.cookie).toContain("Secure");
  });
});
