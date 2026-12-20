// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, vi } from "vitest";
import { SESSION_LIFETIME_MS, SESSION_STORAGE_KEY, clearSession, parseSession, readSession, saveSession } from "./session";

const NOW = 1_800_000_000_000;

const TEST_USERNAME: string = "ada";
const TEST_TOKEN: string = "tok";
const TEST_USERID: string = "292c30fe-d2b4-4f0c-9b2c-2f29f2db23e3";

describe("saveSession and readSession", () =>
{
    it("round-trips a session", () =>
    {
        expect(saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID, NOW)).toBe(true);
        expect(readSession(NOW + 1000)).toEqual({ token: TEST_TOKEN, username: TEST_USERNAME, userId: TEST_USERID, signedInAt: NOW });
    });

    it("stores the documented shape under the documented key", () =>
    {
        saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID, NOW);
        expect(JSON.parse(window.localStorage.getItem("quikpush.session") ?? "null")).toEqual({ token: TEST_TOKEN, username: TEST_USERNAME, userId: TEST_USERID, signedInAt: NOW });
    });

    it("returns null when signed out", () =>
    {
        expect(readSession(NOW)).toBeNull();
    });

    it("is still valid just before 30 days", () =>
    {
        saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID, NOW);
        expect(readSession(NOW + SESSION_LIFETIME_MS - 1)).not.toBeNull();
    });

    it("expires after 30 days and removes the entry", () =>
    {
        saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID, NOW);
        expect(readSession(NOW + SESSION_LIFETIME_MS)).toBeNull();
        expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });
});

describe("malformed entries", () =>
{
    it.each([
        ["not JSON", "{oops"],
        ["a string", "\"x\""],
        ["null", "null"],
        ["an array", "[]"],
        ["no token", JSON.stringify({ username: "a", signedInAt: NOW })],
        ["empty token", JSON.stringify({ token: "", username: "a", signedInAt: NOW })],
        ["token of the wrong type", JSON.stringify({ token: 1, username: "a", signedInAt: NOW })],
        ["no username", JSON.stringify({ token: "t", signedInAt: NOW })],
        ["signedInAt as a string", JSON.stringify({ token: "t", username: "a", signedInAt: "now" })],
        ["signedInAt far in the future", JSON.stringify({ token: "t", username: "a", signedInAt: NOW + 10 * SESSION_LIFETIME_MS })],
    ])("removes an entry that is %s", (_name, raw) =>
    {
        window.localStorage.setItem(SESSION_STORAGE_KEY, raw);
        expect(readSession(NOW)).toBeNull();
        expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it("parseSession accepts a small clock skew", () =>
    {
        expect(parseSession(JSON.stringify({ token: "t", username: "a", signedInAt: NOW + 60_000 }), NOW)).not.toBeNull();
    });
});

describe("clearSession", () =>
{
    it("removes the session", () =>
    {
        saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID, NOW);
        clearSession();
        expect(readSession(NOW)).toBeNull();
    });
});

describe("storage that throws", () =>
{
    function breakStorage(): void
    {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
        vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
    }

    it("readSession returns null", () =>
    {
        breakStorage();
        expect(readSession(NOW)).toBeNull();
    });

    it("saveSession returns false", () =>
    {
        breakStorage();
        expect(saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID, NOW)).toBe(false);
    });

    it("clearSession does not throw", () =>
    {
        breakStorage();
        expect(() =>
        {
            clearSession();
        }).not.toThrow();
    });
});
