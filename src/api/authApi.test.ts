// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, vi } from "vitest";
import {  deleteAccount, login, logout, register, validate } from "./authApi";
import { DEFAULT_API_BASE_URL, REQUEST_TIMEOUT_MS, apiBaseUrl } from "./send";

function jsonResponse(status: number, body: unknown): Response
{
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function stubFetch(handler: (url: string, init: RequestInit) => Promise<Response>): ReturnType<typeof vi.fn>
{
    const mock = vi.fn(handler);
    vi.stubGlobal("fetch", mock);
    return mock;
}

const LOGIN_BODY = { username: "ada", session_token: "tok", identity_id: "11111111-1111-1111-1111-111111111111" };

describe("request details", () =>
{
    it("uses the default base URL and never sends cookies", async () =>
    {
        const fetchMock = stubFetch(() => Promise.resolve(jsonResponse(200, LOGIN_BODY)));
        await login("ada", "secret");
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe(`${DEFAULT_API_BASE_URL}/v1/auth/login`);
        expect(init.method).toBe("POST");
        expect(init.credentials).toBe("omit");
        expect(init.body).toBe(JSON.stringify({ username: "ada", password: "secret" }));
        expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
    });

    it("honours VITE_API_BASE_URL and strips trailing slashes", () =>
    {
        vi.stubEnv("VITE_API_BASE_URL", "http://localhost:8080//");
        expect(apiBaseUrl()).toBe("http://localhost:8080");
        vi.unstubAllEnvs();
        expect(apiBaseUrl()).toBe(DEFAULT_API_BASE_URL);
    });

    it("sends the token as a bearer header", async () =>
    {
        const fetchMock = stubFetch(() => Promise.resolve(jsonResponse(200, {})));
        await validate("abc");
        const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(init.headers).toMatchObject({ Authorization: "Bearer abc" });
    });

    it("uses DELETE /v1/users/me for account deletion", async () =>
    {
        const fetchMock = stubFetch(() => Promise.resolve(jsonResponse(200, {})));
        await deleteAccount("abc");
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe(`${DEFAULT_API_BASE_URL}/v1/users/me`);
        expect(init.method).toBe("DELETE");
    });
});

describe("login", () =>
{
    it("returns the session on 200", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(200, LOGIN_BODY)));
        expect(await login("ada", "x")).toEqual({
            kind: "success",
            username: "ada",
            sessionToken: "tok",
            identityId: LOGIN_BODY.identity_id,
        });
    });

    it("returns rejected with the reason on 400", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(400, { error: "bad credentials" })));
        expect(await login("ada", "x")).toEqual({ kind: "rejected", status: 400, reason: "bad credentials" });
    });

    it("returns rejected with an empty reason when the body is not the expected shape", async () =>
    {
        stubFetch(() => Promise.resolve(new Response("<html>nope</html>", { status: 429 })));
        expect(await login("ada", "x")).toEqual({ kind: "rejected", status: 429, reason: "" });
    });

    it("ignores a non-string reason", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(400, { error: { nested: true } })));
        expect(await login("ada", "x")).toEqual({ kind: "rejected", status: 400, reason: "" });
    });

    it("truncates a very long reason", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(400, { error: "x".repeat(5000) })));
        const result = await login("ada", "x");
        expect(result.kind === "rejected" && result.reason.length).toBe(300);
    });

    it.each([500, 502, 503, 504, 599])("returns unavailable on %i", async (status) =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(status, { error: "down" })));
        expect(await login("ada", "x")).toEqual({ kind: "unavailable" });
    });

    it.each([301, 304, 100])("returns unexpected on status %i", async (status) =>
    {
        stubFetch(() => Promise.resolve({ status, json: () => Promise.resolve({}) } as Response));
        expect(await login("ada", "x")).toEqual({ kind: "unexpected" });
    });

    it.each([
        ["not an object", "text"],
        ["null", null],
        ["an array", []],
        ["missing token", { username: "ada", identity_id: "id" }],
        ["empty token", { username: "ada", session_token: "", identity_id: "id" }],
        ["token of the wrong type", { username: "ada", session_token: 5, identity_id: "id" }],
        ["missing identity", { username: "ada", session_token: "tok" }],
        ["missing username", { session_token: "tok", identity_id: "id" }],
    ])("returns unexpected on a 200 with the wrong shape (%s)", async (_name, body) =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(200, body)));
        expect(await login("ada", "x")).toEqual({ kind: "unexpected" });
    });

    it("returns unexpected on a 200 that is not JSON", async () =>
    {
        stubFetch(() => Promise.resolve(new Response("ok", { status: 200 })));
        expect(await login("ada", "x")).toEqual({ kind: "unexpected" });
    });

    it("returns unavailable when the network fails", async () =>
    {
        stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
        expect(await login("ada", "x")).toEqual({ kind: "unavailable" });
    });

    it("returns unavailable when the request times out", async () =>
    {
        vi.useFakeTimers();
        stubFetch((_url, init) => new Promise<Response>((_resolve, reject) =>
        {
            init.signal?.addEventListener("abort", () =>
            {
                reject(new DOMException("aborted", "AbortError"));
            });
        }));
        const pending = login("ada", "x");
        await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
        expect(await pending).toEqual({ kind: "unavailable" });
    });

    it("does not time out a fast answer", async () =>
    {
        vi.useFakeTimers();
        stubFetch(() => Promise.resolve(jsonResponse(200, LOGIN_BODY)));
        const result = await login("ada", "x");
        expect(result.kind).toBe("success");
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe("register", () =>
{
    it("returns the new account on 200", async () =>
    {
        const fetchMock = stubFetch(() => Promise.resolve(jsonResponse(200, { username: "ada", identity_id: "id-1" })));
        expect(await register("ada", "a-long-password", "ada@example.com")).toEqual({ kind: "success", username: "ada", identityId: "id-1" });
        const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(init.body).toBe(JSON.stringify({ username: "ada", password: "a-long-password", email: "ada@example.com" }));
    });

    it("carries the server reason on 400", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(400, { error: "username already taken" })));
        expect(await register("ada", "x", "a@b.c")).toEqual({ kind: "rejected", status: 400, reason: "username already taken" });
    });

    it("returns unavailable on 503 and on network failure", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(503, {})));
        expect(await register("a", "b", "c")).toEqual({ kind: "unavailable" });
        stubFetch(() => Promise.reject(new TypeError("offline")));
        expect(await register("a", "b", "c")).toEqual({ kind: "unavailable" });
    });

    it("returns unexpected on a 200 with the wrong shape", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(200, { username: "ada" })));
        expect(await register("a", "b", "c")).toEqual({ kind: "unexpected" });
    });
});

describe("logout", () =>
{
    it("returns success on 200 whatever the body", async () =>
    {
        stubFetch(() => Promise.resolve(new Response("", { status: 200 })));
        expect(await logout("tok")).toEqual({ kind: "success" });
    });

    it("returns failures without throwing", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(401, { error: "no" })));
        expect(await logout("tok")).toEqual({ kind: "rejected", status: 401, reason: "no" });
        stubFetch(() => Promise.reject(new Error("offline")));
        expect(await logout("tok")).toEqual({ kind: "unavailable" });
    });
});

describe("validate", () =>
{
    it("is valid on 200 and ignores the body", async () =>
    {
        stubFetch(() => Promise.resolve(new Response("garbage", { status: 200 })));
        expect(await validate("tok")).toEqual({ kind: "valid" });
    });

    it.each([401, 403])("is invalid on %i", async (status) =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(status, { error: "expired" })));
        expect(await validate("tok")).toEqual({ kind: "invalid" });
    });

    it("is unexpected on another 4xx", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(404, {})));
        expect(await validate("tok")).toEqual({ kind: "unexpected" });
    });

    it("is unavailable on 5xx and on network failure", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(500, {})));
        expect(await validate("tok")).toEqual({ kind: "unavailable" });
        stubFetch(() => Promise.reject(new TypeError("offline")));
        expect(await validate("tok")).toEqual({ kind: "unavailable" });
    });
});

describe("deleteAccount", () =>
{
    it("returns success on 200", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(200, {})));
        expect(await deleteAccount("tok")).toEqual({ kind: "success" });
    });

    it.each([401, 403])("returns unauthorized on %i", async (status) =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(status, {})));
        expect(await deleteAccount("tok")).toEqual({ kind: "unauthorized" });
    });

    it("returns rejected on another 4xx", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(409, { error: "cannot delete" })));
        expect(await deleteAccount("tok")).toEqual({ kind: "rejected", status: 409, reason: "cannot delete" });
    });

    it("returns unavailable on 5xx and on network failure", async () =>
    {
        stubFetch(() => Promise.resolve(jsonResponse(502, {})));
        expect(await deleteAccount("tok")).toEqual({ kind: "unavailable" });
        stubFetch(() => Promise.reject(new TypeError("offline")));
        expect(await deleteAccount("tok")).toEqual({ kind: "unavailable" });
    });
});
