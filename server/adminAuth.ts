import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { parse } from "cookie";
import { getSessionCookieOptions } from "./_core/cookies";

export const ADMIN_COOKIE = "labs_admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 8;

type AdminSession = { issuedAt: number; expiresAt: number };

function secret() {
  return process.env.JWT_SECRET || "labs-dev-secret";
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encodeSession(session: AdminSession) {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(value?: string): AdminSession | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AdminSession;
    return session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export function isAdminAuthenticated(req: Request) {
  return Boolean(decodeSession(parse(req.headers.cookie || "")[ADMIN_COOKIE]));
}

export function createAdminSession(req: Request, res: Response) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("ADMIN_PASSWORD is not configured");
  const session: AdminSession = { issuedAt: Date.now(), expiresAt: Date.now() + MAX_AGE_SECONDS * 1000 };
  res.cookie(ADMIN_COOKIE, encodeSession(session), { ...getSessionCookieOptions(req), maxAge: MAX_AGE_SECONDS * 1000 });
}

export function clearAdminSession(req: Request, res: Response) {
  res.clearCookie(ADMIN_COOKIE, { ...getSessionCookieOptions(req), maxAge: 0 });
}

export function verifyAdminPassword(candidate: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !candidate) return false;
  const expectedBuffer = Buffer.from(expected);
  const candidateBuffer = Buffer.from(candidate);
  return expectedBuffer.length === candidateBuffer.length && timingSafeEqual(expectedBuffer, candidateBuffer);
}
