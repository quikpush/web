// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import {
    TEST_TOKEN,
    TEST_USERID,
    TEST_USERNAME,
    bodyOfCall,
    callsTo,
    expectNoSecretsInUrls,
    jsonResponse,
    mockApi,
    renderPage,
    spyOnNavigation,
    type ApiAnswer,
} from "../auth/testHelpers";
import { ListApiKeysSection, createToken, getTokens } from "./ApiKeysPage";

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
        ["a time no date can hold", { tokens: [{ ...TOKEN, last_used: 8.64e12 + 1 }] }],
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

describe("token dates", () =>
{
    const seconds = (day: number): number => new Date(2026, 11, day).getTime() / 1000;

    beforeEach(() =>
    {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 26, 12));
    });

    it.each([
        ["en", {}, "Never used • Never expires"],
        ["en", { expires_at: seconds(28) }, "Never used • Expires on Mon, Dec 28, 2026"],
        ["en", { last_used: seconds(24), expires_at: seconds(25) }, "Last used on Thu, Dec 24, 2026 • Expired on Fri, Dec 25, 2026"],
        ["fr", {}, "Jamais utilisé • N'expire jamais"],
        ["fr", { last_used: seconds(24), expires_at: seconds(28) }, /^Dernière utilisation le jeu\. 24 déc\. 2026 • Expire le lun\. 28 déc\. 2026$/],
    ] as const)("in %s with %o", async (language, dates, expected) =>
    {
        mockApi({ "GET /v1/auth/tokens": jsonResponse(200, { tokens: [{ ...TOKEN, ...dates }] }) });
        renderPage(<ListApiKeysSection session={{ username: TEST_USERNAME, token: TEST_TOKEN, userId: TEST_USERID, signedInAt: Date.now() }} />, language);

        expect(await screen.findByText(expected)).toBeInTheDocument();
    });
});

const SECRET = `qkp_${"A".repeat(43)}`;
const CREATED = { id: "1b".repeat(32), token: SECRET };

describe("createToken", () =>
{
    it.each([
        ["no body", null],
        ["no token", { id: CREATED.id }],
        ["a malformed token", { ...CREATED, token: "secret" }],
        ["a malformed id", { ...CREATED, id: "1" }],
    ])("is unexpected on a 201 with %s", async (_name, body) =>
    {
        mockApi({ "POST /v1/auth/tokens": jsonResponse(201, body) });

        expect(await createToken(TEST_TOKEN, { name: "ci", permissions: 1 })).toEqual({ kind: "unexpected" });
    });
});

describe("creating a token", () =>
{
    beforeEach(() =>
    {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 26, 12));
        // jsdom does not implement the dialog methods.
        HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void
        {
            this.setAttribute("open", "");
        };
        HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void
        {
            this.removeAttribute("open");
        };
    });

    async function openAndName(answer: ApiAnswer): Promise<Mock<typeof fetch>>
    {
        const api = mockApi({ "GET /v1/auth/tokens": jsonResponse(200, { tokens: [TOKEN] }), "POST /v1/auth/tokens": answer });
        renderPage(<ListApiKeysSection session={{ username: TEST_USERNAME, token: TEST_TOKEN, userId: TEST_USERID, signedInAt: Date.now() }} />);
        await screen.findByRole("heading", { name: "backup script" });
        await userEvent.click(screen.getByRole("button", { name: "Generate new token" }));
        await userEvent.type(screen.getByLabelText("Token Name*"), "ci");
        return api;
    }

    it.each([
        ["Read Account", 1],
        ["Write Account", 2],
        ["Send Messages", 4],
    ])("sends the bit of %s", async (label, bit) =>
    {
        const api = await openAndName(jsonResponse(201, CREATED));
        await userEvent.click(screen.getByLabelText(label));
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Expiration" }), "none");
        await userEvent.click(screen.getByRole("button", { name: "Create" }));

        await screen.findByText(SECRET);
        expect(bodyOfCall(api, 1)).toEqual({ name: "ci", permissions: bit });
    });

    it("sends every field, shows the token once and lists it", async () =>
    {
        const assign = spyOnNavigation();
        const api = await openAndName(jsonResponse(201, CREATED));
        await userEvent.type(screen.getByLabelText("Description"), "Nightly");
        await userEvent.click(screen.getByLabelText("Read Account"));
        await userEvent.click(screen.getByLabelText("Write Account"));
        await userEvent.click(screen.getByLabelText("Send Messages"));
        await userEvent.click(screen.getByLabelText("Write Account"));
        await userEvent.click(screen.getByRole("button", { name: "Create" }));

        expect(await screen.findByText(SECRET)).toBeInTheDocument();
        expect(bodyOfCall(api, 1)).toEqual({
            name: "ci",
            description: "Nightly",
            permissions: 5,
            expires_at: new Date(2027, 0, 25).getTime() / 1000,
        });
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(screen.getByRole("heading", { name: "ci" })).toBeInTheDocument();
        expect(screen.getByText("Never used • Expires on Mon, Jan 25, 2027")).toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", { name: "Done" }));
        expect(screen.queryByText(SECRET)).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Generate new token" }));
        expect(screen.getByLabelText("Token Name*")).toHaveValue("");
        expect(screen.getByLabelText("Read Account")).not.toBeChecked();
        expect(callsTo(api, "POST /v1/auth/tokens")).toBe(1);
        expectNoSecretsInUrls(assign, [SECRET, TEST_TOKEN]);
    });

    it.each([
        [409, /already have a token with this name/],
        [400, /could not be created/],
    ])("keeps the form and explains a %i", async (status, message) =>
    {
        await openAndName(jsonResponse(status, { error: "server text" }));
        await userEvent.click(screen.getByLabelText("Read Account"));
        await userEvent.click(screen.getByRole("button", { name: "Create" }));

        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(screen.queryByText("server text")).toBeNull();
        expect(screen.getByLabelText("Token Name*")).toHaveValue("ci");
        expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
    });

    it("opens the error page when the API is down", async () =>
    {
        const assign = spyOnNavigation();
        await openAndName(jsonResponse(503));
        await userEvent.click(screen.getByLabelText("Read Account"));
        await userEvent.click(screen.getByRole("button", { name: "Create" }));

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unavailable&from=dashboard");
        });
    });
});

describe("deleting a token", () =>
{
    const OTHER = { ...TOKEN, id: "2c".repeat(32), name: "ci" };
    const ROUTE = `DELETE /v1/auth/tokens/${TOKEN.id}`;
    const CONFIRM = "I understand, delete this token";

    beforeEach(() =>
    {
        // jsdom does not implement the dialog methods.
        HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void
        {
            this.setAttribute("open", "");
        };
        HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void
        {
            this.removeAttribute("open");
        };
    });

    async function confirmDelete(answer: ApiAnswer): Promise<Mock<typeof fetch>>
    {
        const api = mockApi({ "GET /v1/auth/tokens": jsonResponse(200, { tokens: [TOKEN, OTHER] }), [ROUTE]: answer });
        renderPage(<ListApiKeysSection session={{ username: TEST_USERNAME, token: TEST_TOKEN, userId: TEST_USERID, signedInAt: Date.now() }} />);
        const [first] = await screen.findAllByRole("button", { name: "Delete" });
        if (first === undefined)
        {
            throw new Error("No delete button");
        }
        await userEvent.click(first);
        expect(callsTo(api, ROUTE)).toBe(0);
        await userEvent.click(screen.getByRole("button", { name: CONFIRM }));
        return api;
    }

    it.each([
        ["204", new Response(null, { status: 204 })],
        ["404, as it is already gone", jsonResponse(404, { error: "Token could not be found" })],
    ])("removes only that token on a %s", async (_name, answer) =>
    {
        const api = await confirmDelete(answer);

        await waitFor(() =>
        {
            expect(screen.queryByRole("heading", { name: "backup script" })).toBeNull();
        });
        expect(screen.getByRole("heading", { name: "ci" })).toBeInTheDocument();
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(callsTo(api, ROUTE)).toBe(1);
    });

    it("keeps the token and the dialog on another 4xx, and clears the error on reopening", async () =>
    {
        await confirmDelete(jsonResponse(429, { error: "server text" }));

        expect(await screen.findByText("The token could not be deleted. Try again later.")).toBeInTheDocument();
        expect(screen.queryByText("server text")).toBeNull();
        expect(screen.getByRole("heading", { name: "backup script" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: CONFIRM })).toBeEnabled();

        await userEvent.click(screen.getByRole("button", { name: "Close" }));
        for (const button of screen.getAllByRole("button", { name: "Delete" }).slice(0, 1))
        {
            await userEvent.click(button);
        }
        expect(screen.queryByText("The token could not be deleted. Try again later.")).toBeNull();
    });

    it("opens the error page when the API is down", async () =>
    {
        const assign = spyOnNavigation();
        await confirmDelete(jsonResponse(503));

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unavailable&from=dashboard");
        });
    });

    it("ends the session on 401", async () =>
    {
        const assign = spyOnNavigation();
        await confirmDelete(jsonResponse(401));

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/login.html");
        });
    });
});
