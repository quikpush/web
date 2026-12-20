// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/** @brief localStorage key of the session. */
export const SESSION_STORAGE_KEY = "quikpush.session";

/** @brief A session lasts 30 days from sign in. */
export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

/** @brief How far in the future signedInAt may be before the entry is treated as malformed (clock drift). */
const CLOCK_SKEW_MS = 5 * 60 * 1000;

/** @brief The signed-in state kept in the browser. Never log it or put any of it in a URL. */
export interface Session
{
    readonly token: string;
    readonly username: string;
    readonly userId: string;
    /** @brief Epoch milliseconds. */
    readonly signedInAt: number;
}

/**
 * @brief Parses a stored value into a session.
 * @param raw The text read from storage.
 * @param now Current time in epoch milliseconds.
 * @returns The session, or null when it is malformed or expired.
 */
export function parseSession(raw: string | null, now: number): Session | null
{
    if (raw === null)
    {
        return null;
    }
    let value: unknown;
    try
    {
        value = JSON.parse(raw);
    }
    catch
    {
        return null;
    }
    if (typeof value !== "object" || value === null)
    {
        return null;
    }
    const { token, username, userId, signedInAt } = value as Record<string, unknown>;
    if (typeof token !== "string" || token === "" || typeof username !== "string" || username === "" || typeof userId !== "string" || userId === "")
    {
        return null;
    }
    if (typeof signedInAt !== "number" || !Number.isFinite(signedInAt) || signedInAt > now + CLOCK_SKEW_MS)
    {
        return null;
    }
    if (now - signedInAt >= SESSION_LIFETIME_MS)
    {
        return null;
    }
    return { token, username, userId, signedInAt };
}

/**
 * @brief Reads the current session. Malformed or expired entries are removed.
 * @param now Current time in epoch milliseconds, for tests.
 * @returns The session, or null when signed out or when storage fails.
 */
export function readSession(now: number = Date.now()): Session | null
{
    try
    {
        const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
        const session = parseSession(raw, now);
        if (session === null && raw !== null)
        {
            window.localStorage.removeItem(SESSION_STORAGE_KEY);
        }
        return session;
    }
    catch
    {
        return null;
    }
}

/**
 * @brief Stores a new session starting now.
 * @param username The signed-in username.
 * @param token The session token from the API.
 * @param now Current time in epoch milliseconds, for tests.
 * @returns True when stored, false when storage is unavailable.
 */
export function saveSession(username: string, token: string, userId: string, now: number = Date.now()): boolean
{
    try
    {
        const session: Session = { token, username, userId, signedInAt: now };
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
        return true;
    }
    catch
    {
        return false;
    }
}

/**
 * @brief Removes the stored session. Never throws.
 */
export function clearSession(): void
{
    try
    {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    catch
    {
        // Nothing more can be done when storage is blocked.
    }
}
