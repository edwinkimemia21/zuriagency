"use client";

/**
 * Single source of truth for referral attribution.
 *
 * Old behaviour: each page read `?ref=` or a plain localStorage value and
 * wrote it straight back, so one clicked link stuck forever — the
 * announcement bar, register form and shop kept a code even on direct
 * visits months later.
 *
 * New behaviour:
 * - The URL (`?ref=` / `?r=`) always wins.
 * - Anything else is kept only as a JSON {code, ts} record under one key
 *   with a 30-minute window, and only values that came from a URL
 *   are ever stored. Stored values are never re-saved: 30 minutes after
 *   the click the record is deleted, until the user clicks a referral
 *   link again.
 * - Legacy plain-string keys are ignored (treated as expired) and removed.
 */

const KEY = "zuri_ref";
const LEGACY_KEYS = ["ref", "zuri_ref"];
const WINDOW_MS = 30 * 60 * 1000; // 30-minute attribution window: the code
// is deleted 30 minutes after the click until the user clicks a link
// with a referral code again.

// Referral codes are generated from ABCDEFGHJKMNPQRSTUVWXYZ23456789 (6 chars).
const CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4,12}$/;

export function normalizeRef(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const code = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  return CODE_RE.test(code) ? code : "";
}

function readStored(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { code?: unknown; ts?: unknown };
    const code = normalizeRef(parsed.code);
    if (!code || typeof parsed.ts !== "number" || Date.now() - parsed.ts > WINDOW_MS) {
      window.localStorage.removeItem(KEY);
      return "";
    }
    return code;
  } catch {
    // Corrupt / legacy plain-string value: drop it.
    try {
      window.localStorage.removeItem(KEY);
    } catch {}
    return "";
  }
}

function clearLegacy(): void {
  if (typeof window === "undefined") return;
  try {
    for (const k of LEGACY_KEYS) {
      const v = window.localStorage.getItem(k);
      // Plain strings are the legacy format; the JSON record lives under KEY.
      if (v !== null && !v.trim().startsWith("{")) window.localStorage.removeItem(k);
    }
  } catch {}
}

/** Store a URL-sourced code. Never call with a value read from storage. */
export function rememberRef(code: string): void {
  const clean = normalizeRef(code);
  if (!clean || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ code: clean, ts: Date.now() }));
  } catch {}
}

/**
 * Resolve the active referral code: URL param first (and remembered),
 * otherwise a still-valid stored code, otherwise "".
 */
export function resolveRef(): string {
  if (typeof window === "undefined") return "";
  clearLegacy();
  try {
    const p = new URLSearchParams(window.location.search);
    const fromUrl = normalizeRef(p.get("ref") || p.get("r"));
    if (fromUrl) {
      rememberRef(fromUrl);
      return fromUrl;
    }
  } catch {}
  return readStored();
}

/** Explicitly drop any stored attribution (e.g. after signup completes). */
export function clearRef(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}
