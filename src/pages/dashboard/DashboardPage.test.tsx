// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { NOTICE_STORAGE_KEY, SESSION_STORAGE_KEY, readSession, saveSession } from "../../session";
import {
    TEST_TOKEN,
    TEST_USERNAME,
    TEST_USERID,
    callsTo,
    deferred,
    expectNoSecretsInUrls,
    headerOfCall,
    jsonResponse,
    mockApi,
    renderPage,
    spyOnNavigation,
    type ApiRoutes,
} from "../auth/testHelpers";
import { DashboardPage } from "./DashboardPage";

const VALID_SESSION: ApiRoutes = {
    "POST /v1/auth/validate": jsonResponse(200),
    "GET /v1/devices": jsonResponse(200, { devices: [] }),
    "GET /v1/auth/tokens": jsonResponse(200, { tokens: [] }),
    "GET /v1/users/me/usage": jsonResponse(200, {
        plan: "free",
        limits: { calls_per_minute: 60, calls_per_month: 100000, messages_per_day: 5000, messages_per_month: 25000 },
        current: { calls_this_month: 0, messages_today: 0, messages_this_month: 0 },
        granularity: "day",
        usage: [],
    }),
};

beforeEach(() =>
{
    // The selected tab is kept in the URL hash, which would otherwise carry over to the next test.
    window.history.replaceState(null, "", window.location.pathname);
});

function noticeOnNextPage(): unknown
{
    return JSON.parse(window.sessionStorage.getItem(NOTICE_STORAGE_KEY) ?? "null");
}

function signInAndRender(routes: ApiRoutes): ReturnType<typeof mockApi>
{
    saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID);
    const api = mockApi({ ...VALID_SESSION, ...routes });
    renderPage(<DashboardPage />);
    return api;
}

async function showDeleteSection(): Promise<void>
{
    await userEvent.click(await screen.findByRole("tab", { name: "Account" }));
    await screen.findByRole("heading", { level: 2, name: "Delete account" });
}

function deleteButton(): HTMLElement
{
    return screen.getByRole("button", { name: /Delete my account|Deleting/ });
}

describe("DashboardPage session", () =>
{
    it("opens the login page without calling the API when there is no session", async () =>
    {
        const assign = spyOnNavigation();
        const api = mockApi({});
        renderPage(<DashboardPage />);

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/login.html");
        });
        expect(api).not.toHaveBeenCalled();
        expect(screen.queryByRole("heading", { name: "Delete account" })).toBeNull();
    });

    it("shows a loading state and no account content until the session is validated", async () =>
    {
        const assign = spyOnNavigation();
        const pending = deferred<Response>();
        const api = signInAndRender({ "POST /v1/auth/validate": pending.promise });

        expect(screen.getByRole("status")).toHaveTextContent("Checking your session");
        expect(screen.queryByText(TEST_USERNAME)).toBeNull();
        expect(screen.queryByRole("heading", { name: "Delete account" })).toBeNull();

        pending.resolve(jsonResponse(200));

        expect(await screen.findByText(TEST_USERNAME)).toBeInTheDocument();
        expect(screen.getByText("Signed in as")).toBeInTheDocument();
        expect(headerOfCall(api, 0, "Authorization")).toBe(`Bearer ${TEST_TOKEN}`);
        expect(assign).not.toHaveBeenCalled();
    });

    it("clears an invalid session and opens the login page with the expired notice", async () =>
    {
        const assign = spyOnNavigation();
        signInAndRender({ "POST /v1/auth/validate": jsonResponse(401, { error: "invalid session" }) });

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/login.html");
        });
        expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
        expect(noticeOnNextPage()).toEqual({ kind: "session-expired" });
        expect(screen.queryByText(TEST_USERNAME)).toBeNull();
        expectNoSecretsInUrls(assign, [TEST_TOKEN, TEST_USERNAME]);
    });

    it("opens the error page when the API is unavailable and keeps the session", async () =>
    {
        const assign = spyOnNavigation();
        signInAndRender({
            "POST /v1/auth/validate": new TypeError("network down"),
        });

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unavailable&from=dashboard");
        });
        expect(readSession()).not.toBeNull();
        expect(screen.queryByText(TEST_USERNAME)).toBeNull();
        expectNoSecretsInUrls(assign, [TEST_TOKEN, TEST_USERNAME]);
    });

    it("renders in French", async () =>
    {
        saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID);
        mockApi(VALID_SESSION);
        renderPage(<DashboardPage />, "fr");

        expect(await screen.findByRole("heading", { level: 1, name: "Tableau de bord" })).toBeInTheDocument();
        expect(screen.getByText("Connecté en tant que")).toBeInTheDocument();
    });
});

describe("DashboardPage overview refresh", () =>
{
    const SEND_ROUTE = `POST /v1/users/${TEST_USERID}/messages`;
    const USAGE_ROUTE = "GET /v1/users/me/usage";
    const USAGE_AFTER_SEND = jsonResponse(200, {
        plan: "free",
        limits: { calls_per_minute: 60, calls_per_month: 100000, messages_per_day: 5000, messages_per_month: 25000 },
        current: { calls_this_month: 1, messages_today: 1, messages_this_month: 1 },
        granularity: "day",
        usage: [],
    });

    /** Loads the overview, then sends a message while the API has a newer usage to give. */
    async function sendMessage(answer: Response): Promise<ReturnType<typeof mockApi>>
    {
        signInAndRender({});
        await screen.findByText("0 / 5,000");
        return sendFromTab(answer);
    }

    async function sendFromTab(answer: Response): Promise<ReturnType<typeof mockApi>>
    {
        const api = mockApi({ ...VALID_SESSION, [USAGE_ROUTE]: USAGE_AFTER_SEND, [SEND_ROUTE]: answer });

        await userEvent.click(screen.getByRole("tab", { name: "Send" }));
        await userEvent.type(screen.getByLabelText("Write your message:"), "Hello");
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        return api;
    }

    it("loads the usage again after a message is sent", async () =>
    {
        const api = await sendMessage(jsonResponse(200, { sent: 1, failed: 0, removed: 0, skipped: 0 }));

        expect(await screen.findByText("1 / 5,000")).toBeInTheDocument();
        expect(callsTo(api, SEND_ROUTE)).toBe(1);
        expect(callsTo(api, USAGE_ROUTE)).toBe(1);
    });

    it("removes an earlier error when the usage loads after a message is sent", async () =>
    {
        signInAndRender({ [USAGE_ROUTE]: jsonResponse(429, { error: "too many calls" }) });
        expect(await screen.findByText("Too many requests.", { exact: false })).toBeInTheDocument();

        await sendFromTab(jsonResponse(200, { sent: 1, failed: 0, removed: 0, skipped: 0 }));

        expect(await screen.findByText("1 / 5,000")).toBeInTheDocument();
        expect(screen.queryByText("Too many requests.", { exact: false })).toBeNull();
    });

    it("does not load the usage again when the message is refused", async () =>
    {
        const api = await sendMessage(jsonResponse(400, { error: "bad request" }));

        await waitFor(() =>
        {
            expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
        });
        expect(callsTo(api, SEND_ROUTE)).toBe(1);
        expect(callsTo(api, USAGE_ROUTE)).toBe(0);
        expect(screen.getByText("0 / 5,000")).toBeInTheDocument();
    });
});

describe("DashboardPage log out", () =>
{
    it("clears the session even when the logout call fails", async () =>
    {
        const assign = spyOnNavigation();
        const api = signInAndRender({
            "POST /v1/auth/logout": new TypeError("network down"),
        });
        await showDeleteSection();
        const user = userEvent.setup();

        await user.click(within(screen.getByRole("main")).getByRole("button", { name: "Log out" }));

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/login.html");
        });
        expect(callsTo(api, "POST /v1/auth/logout")).toBe(1);
        expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
        expect(noticeOnNextPage()).toEqual({ kind: "signed-out" });
        expectNoSecretsInUrls(assign, [TEST_TOKEN, TEST_USERNAME]);
    });
});

describe("DashboardPage delete account", () =>
{
    it("enables the button only when the typed username matches exactly", async () =>
    {
        spyOnNavigation();
        signInAndRender({});
        await showDeleteSection();
        const user = userEvent.setup();
        const input = screen.getByLabelText(/To confirm, type your username/);

        expect(deleteButton()).toBeDisabled();
        await user.type(input, "alic");
        expect(deleteButton()).toBeDisabled();
        await user.type(input, "e");
        expect(deleteButton()).toBeEnabled();
        await user.type(input, " ");
        expect(deleteButton()).toBeDisabled();
        await user.clear(input);
        await user.type(input, "Alice");
        expect(deleteButton()).toBeDisabled();
    });

    it("deletes the account, clears the session and opens the home page with a notice", async () =>
    {
        const assign = spyOnNavigation();
        const api = signInAndRender({ "DELETE /v1/users/me": jsonResponse(200) });
        await showDeleteSection();
        const user = userEvent.setup();

        await user.type(screen.getByLabelText(/To confirm, type your username/), TEST_USERNAME);
        await user.click(deleteButton());

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/index.html");
        });
        expect(callsTo(api, "DELETE /v1/users/me")).toBe(1);
        expect(headerOfCall(api, 2, "Authorization")).toBe(`Bearer ${TEST_TOKEN}`);
        expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
        expect(noticeOnNextPage()).toEqual({ kind: "account-deleted" });
        expectNoSecretsInUrls(assign, [TEST_TOKEN, TEST_USERNAME]);
    });

    it("shows a busy state and sends only once", async () =>
    {
        spyOnNavigation();
        const pending = deferred<Response>();
        const api = signInAndRender({ "DELETE /v1/users/me": pending.promise });
        await showDeleteSection();
        const user = userEvent.setup();

        await user.type(screen.getByLabelText(/To confirm, type your username/), `${TEST_USERNAME}{Enter}`);

        const busy = screen.getByRole("button", { name: "Deleting..." });
        expect(busy).toBeDisabled();
        await user.click(busy);
        expect(callsTo(api, "DELETE /v1/users/me")).toBe(1);

        pending.resolve(jsonResponse(200));
        await waitFor(() =>
        {
            expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
        });
    });

    it("treats a 401 as an expired session", async () =>
    {
        const assign = spyOnNavigation();
        signInAndRender({ "DELETE /v1/users/me": jsonResponse(401, { error: "invalid session" }) });
        await showDeleteSection();
        const user = userEvent.setup();

        await user.type(screen.getByLabelText(/To confirm, type your username/), TEST_USERNAME);
        await user.click(deleteButton());

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/login.html");
        });
        expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
        expect(noticeOnNextPage()).toEqual({ kind: "session-expired" });
    });

    it("shows an inline error for another 4xx and keeps the session", async () =>
    {
        const assign = spyOnNavigation();
        signInAndRender({ "DELETE /v1/users/me": jsonResponse(409, { error: "conflict" }) });
        await showDeleteSection();
        const user = userEvent.setup();

        await user.type(screen.getByLabelText(/To confirm, type your username/), TEST_USERNAME);
        await user.click(deleteButton());

        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent("The account could not be deleted.");
        await waitFor(() =>
        {
            expect(alert.parentElement).toHaveFocus();
        });
        expect(deleteButton()).toBeEnabled();
        expect(readSession()).not.toBeNull();
        expect(assign).not.toHaveBeenCalled();
    });

    it("opens the error page when the API is unavailable", async () =>
    {
        const assign = spyOnNavigation();
        signInAndRender({ "DELETE /v1/users/me": jsonResponse(503, { error: "down" }) });
        await showDeleteSection();
        const user = userEvent.setup();

        await user.type(screen.getByLabelText(/To confirm, type your username/), TEST_USERNAME);
        await user.click(deleteButton());

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unavailable&from=dashboard");
        });
        expect(readSession()).not.toBeNull();
    });
});
