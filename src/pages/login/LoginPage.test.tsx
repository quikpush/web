// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NOTICE_STORAGE_KEY, SESSION_STORAGE_KEY, readSession, saveSession, setNotice } from "../../session";
import {
    TEST_TOKEN,
    TEST_USERNAME,
    TEST_USERID,
    bodyOfCall,
    callsTo,
    deferred,
    expectNoSecretsInUrls,
    jsonResponse,
    mockApi,
    renderPage,
    spyOnNavigation,
} from "../auth/testHelpers";
import { LoginPage } from "./LoginPage";

const LOGIN_OK = { username: TEST_USERNAME, session_token: TEST_TOKEN, identity_id: "id-1" };

async function fillAndSubmit(username: string, password: string): Promise<void>
{
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Username"), username);
    await user.type(screen.getByLabelText("Password"), password);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginPage", () =>
{
    it("signs in, stores the session and opens the dashboard", async () =>
    {
        const assign = spyOnNavigation();
        const api = mockApi({ "POST /v1/auth/login": jsonResponse(200, LOGIN_OK) });
        renderPage(<LoginPage />);

        await fillAndSubmit(TEST_USERNAME, "correct horse battery");

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/dashboard.html");
        });
        expect(bodyOfCall(api, 0)).toEqual({ username: TEST_USERNAME, password: "correct horse battery" });
        expect(readSession()).toMatchObject({ token: TEST_TOKEN, username: TEST_USERNAME });
        expectNoSecretsInUrls(assign, [TEST_TOKEN, TEST_USERNAME]);
    });

    it("trims the username but never the password", async () =>
    {
        spyOnNavigation();
        const api = mockApi({ "POST /v1/auth/login": jsonResponse(200, LOGIN_OK) });
        renderPage(<LoginPage />);

        await fillAndSubmit("  alice  ", "  spaced pass  ");

        await waitFor(() =>
        {
            expect(callsTo(api, "POST /v1/auth/login")).toBe(1);
        });
        expect(bodyOfCall(api, 0)).toEqual({ username: "alice", password: "  spaced pass  " });
    });

    it("uses the right autocomplete attributes and has no forgot-password link", () =>
    {
        renderPage(<LoginPage />);
        expect(screen.getByLabelText("Username")).toHaveAttribute("autocomplete", "username");
        expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
        expect(screen.queryByText(/forgot/i)).toBeNull();
    });

    it("shows a translated error for a 400 and focuses it", async () =>
    {
        const assign = spyOnNavigation();
        mockApi({ "POST /v1/auth/login": jsonResponse(400, { error: "invalid credentials" }) });
        renderPage(<LoginPage />);

        await fillAndSubmit(TEST_USERNAME, "wrong password!");

        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent("Wrong username or password.");
        expect(alert).not.toHaveTextContent("invalid credentials");
        await waitFor(() =>
        {
            expect(alert.parentElement).toHaveFocus();
        });
        expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
        expect(assign).not.toHaveBeenCalled();
        expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it("opens the error page when the API is unavailable", async () =>
    {
        const assign = spyOnNavigation();
        mockApi({
            "POST /v1/auth/login": new TypeError("network down"),
        });
        renderPage(<LoginPage />);

        await fillAndSubmit(TEST_USERNAME, "correct horse battery");

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unavailable&from=login");
        });
        expectNoSecretsInUrls(assign, [TEST_USERNAME]);
    });

    it("opens the error page for a 503", async () =>
    {
        const assign = spyOnNavigation();
        mockApi({ "POST /v1/auth/login": jsonResponse(503, { error: "down" }) });
        renderPage(<LoginPage />);

        await fillAndSubmit(TEST_USERNAME, "correct horse battery");

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unavailable&from=login");
        });
    });

    it("says the browser blocks storage when the session cannot be saved", async () =>
    {
        const assign = spyOnNavigation();
        mockApi({ "POST /v1/auth/login": jsonResponse(200, LOGIN_OK) });
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
        renderPage(<LoginPage />);

        await fillAndSubmit(TEST_USERNAME, "correct horse battery");

        expect(await screen.findByRole("alert")).toHaveTextContent("Your browser blocks storage");
        expect(assign).not.toHaveBeenCalled();
        expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
    });

    it("shows the registered notice, fills in the username and focuses the password", () =>
    {
        setNotice({ kind: "registered", username: TEST_USERNAME });
        renderPage(<LoginPage />);

        expect(screen.getByRole("status")).toHaveTextContent("Your account was created. You can now sign in.");
        expect(screen.getByLabelText("Username")).toHaveValue(TEST_USERNAME);
        expect(screen.getByLabelText("Password")).toHaveFocus();
        expect(window.sessionStorage.getItem(NOTICE_STORAGE_KEY)).toBeNull();
    });

    it("shows the session-expired notice", () =>
    {
        setNotice({ kind: "session-expired" });
        renderPage(<LoginPage />);
        expect(screen.getByRole("status")).toHaveTextContent("Your session has expired.");
        expect(screen.getByLabelText("Username")).toHaveValue("");
    });

    it("asks for empty fields without calling the API and focuses the first", async () =>
    {
        const api = mockApi({});
        renderPage(<LoginPage />);
        const user = userEvent.setup();

        await user.click(screen.getByRole("button", { name: "Sign in" }));

        const username = screen.getByLabelText("Username");
        expect(username).toHaveAttribute("aria-invalid", "true");
        expect(username).toHaveAccessibleDescription("Enter your username.");
        expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
        expect(username).toHaveFocus();
        expect(api).not.toHaveBeenCalled();
    });

    it("disables the button with a busy label and sends only once", async () =>
    {
        spyOnNavigation();
        const pending = deferred<Response>();
        const api = mockApi({ "POST /v1/auth/login": pending.promise });
        renderPage(<LoginPage />);
        const user = userEvent.setup();
        await user.type(screen.getByLabelText("Username"), TEST_USERNAME);
        await user.type(screen.getByLabelText("Password"), "correct horse battery{Enter}");

        const busy = screen.getByRole("button", { name: "Signing in..." });
        expect(busy).toBeDisabled();
        await user.click(busy);
        await user.keyboard("{Enter}");
        expect(callsTo(api, "POST /v1/auth/login")).toBe(1);

        pending.resolve(jsonResponse(200, LOGIN_OK));
        await waitFor(() =>
        {
            expect(readSession()).not.toBeNull();
        });
    });

    it("redirects a signed-in visitor without showing the form", async () =>
    {
        const assign = spyOnNavigation();
        saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID);
        renderPage(<LoginPage />);

        expect(screen.queryByLabelText("Username")).toBeNull();
        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/dashboard.html");
        });
        expectNoSecretsInUrls(assign, [TEST_TOKEN, TEST_USERNAME]);
    });

    it("renders in French", () =>
    {
        renderPage(<LoginPage />, "fr");
        expect(screen.getByRole("heading", { level: 1, name: "Content de vous revoir" })).toBeInTheDocument();
        expect(screen.getByLabelText("Mot de passe")).toBeInTheDocument();
        expect(document.title).toBe("Se connecter | QuikPush");
    });
});
