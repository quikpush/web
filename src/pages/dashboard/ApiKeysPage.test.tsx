// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";
import { TEST_TOKEN, jsonResponse, mockApi } from "../auth/testHelpers";
import { getTokens } from "./ApiKeysPage";

const TOKEN = { id: "0a".repeat(32), name: "backup script", created_at: 1767225600, permissions: 0 };

describe("getTokens", () =>
{
    it("returns the tokens, with or without the optional fields", async () =>
    {
        const tokens = [TOKEN, { ...TOKEN, description: "Runs every night", expires_at: 1893456000, last_used: 1767225601 }];
        mockApi({ "GET /v1/auth/tokens": jsonResponse(200, { num_tokens: 2, tokens }) });

        expect(await getTokens(TEST_TOKEN)).toEqual({ kind: "success", tokens });
    });

    it.each([
        ["null", null],
        ["no list", {}],
        ["a list that is not an array", { tokens: {} }],
        ["a null token", { tokens: [null] }],
        ["a missing name", { tokens: [{ ...TOKEN, name: undefined }] }],
        ["a malformed id", { tokens: [{ ...TOKEN, id: "../users/me" }] }],
        ["a time that is not a number", { tokens: [{ ...TOKEN, expires_at: "tomorrow" }] }],
        ["one bad token among good ones", { tokens: [TOKEN, { ...TOKEN, permissions: "all" }] }],
    ])("is unexpected on a 200 with %s", async (_name, body) =>
    {
        mockApi({ "GET /v1/auth/tokens": jsonResponse(200, body) });

        expect(await getTokens(TEST_TOKEN)).toEqual({ kind: "unexpected" });
    });

    it("is unexpected on a 200 that is not JSON", async () =>
    {
        mockApi({ "GET /v1/auth/tokens": new Response("<html>", { status: 200 }) });

        expect(await getTokens(TEST_TOKEN)).toEqual({ kind: "unexpected" });
    });

    it("is unauthorized on 401", async () =>
    {
        mockApi({ "GET /v1/auth/tokens": jsonResponse(401) });

        expect(await getTokens(TEST_TOKEN)).toEqual({ kind: "unauthorized" });
    });
});
