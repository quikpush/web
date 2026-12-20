// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NOTICE_STORAGE_KEY, saveSession } from "../../session";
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
import { RegisterPage } from "./RegisterPage";

const PASSWORD = "correct horse battery";
const EMAIL = "alice@example.com";

interface Entries
{
    readonly username?: string;
    readonly email?: string;
    readonly password?: string;
    readonly confirm?: string;
}

async function fill(user: UserEvent, entries: Entries): Promise<void>
{
    if (entries.username !== undefined)
    {
        await user.type(screen.getByLabelText("Username"), entries.username);
    }
    if (entries.email !== undefined)
    {
        await user.type(screen.getByLabelText("Email address"), entries.email);
    }
    if (entries.password !== undefined)
    {
        await user.type(screen.getByLabelText("Password"), entries.password);
    }
    if (entries.confirm !== undefined)
    {
        await user.type(screen.getByLabelText("Confirm password"), entries.confirm);
    }
}

async function submit(user: UserEvent): Promise<void>
{
    await user.click(screen.getByRole("button", { name: "Create account" }));
}

const VALID: Entries = { username: TEST_USERNAME, email: EMAIL, password: PASSWORD, confirm: PASSWORD };

describe("RegisterPage validation", () =>
{
    it("requires every field, marks each invalid and focuses the first", async () =>
    {
        const api = mockApi({});
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await submit(user);

        const username = screen.getByLabelText("Username");
        expect(username).toHaveAccessibleDescription("Enter a username.");
        expect(screen.getByLabelText("Email address")).toHaveAccessibleDescription("Enter your email address.");
        expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(/Enter a password\./);
        expect(screen.getByLabelText("Confirm password")).toHaveAccessibleDescription("Confirm your password.");
        for (const label of ["Username", "Email address", "Password", "Confirm password"])
        {
            expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "true");
        }
        expect(username).toHaveFocus();
        expect(api).not.toHaveBeenCalled();
    });

    it("treats a blank username as empty", async () =>
    {
        const api = mockApi({});
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, { ...VALID, username: "   " });
        await submit(user);

        expect(screen.getByLabelText("Username")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByLabelText("Username")).toHaveFocus();
        expect(api).not.toHaveBeenCalled();
    });

    it("rejects an email without a valid format and focuses it", async () =>
    {
        const api = mockApi({});
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, { ...VALID, email: "not-an-email" });
        await submit(user);

        const email = screen.getByLabelText("Email address");
        expect(email).toHaveAttribute("aria-invalid", "true");
        expect(email).toHaveAccessibleDescription("Enter a valid email address.");
        expect(email).toHaveFocus();
        expect(screen.getByLabelText("Username")).not.toHaveAttribute("aria-invalid");
        expect(api).not.toHaveBeenCalled();
    });

    it("rejects a password shorter than 12 characters and accepts exactly 12", async () =>
    {
        const api = mockApi({ "POST /v1/auth/register": jsonResponse(200, { username: TEST_USERNAME, identity_id: "id-1" }) });
        spyOnNavigation();
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, { ...VALID, password: "elevenchars", confirm: "elevenchars" });
        await submit(user);

        const password = screen.getByLabelText("Password");
        expect(password).toHaveAttribute("aria-invalid", "true");
        expect(password).toHaveAccessibleDescription(/at least 12 characters/);
        expect(password).toHaveFocus();
        expect(api).not.toHaveBeenCalled();

        await user.clear(password);
        await user.clear(screen.getByLabelText("Confirm password"));
        await user.type(password, "twelve_chars");
        await user.type(screen.getByLabelText("Confirm password"), "twelve_chars");
        await submit(user);

        await waitFor(() =>
        {
            expect(callsTo(api, "POST /v1/auth/register")).toBe(1);
        });
    });

    it("rejects passwords that do not match and focuses the confirmation", async () =>
    {
        const api = mockApi({});
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, { ...VALID, confirm: "a different password" });
        await submit(user);

        const confirm = screen.getByLabelText("Confirm password");
        expect(confirm).toHaveAttribute("aria-invalid", "true");
        expect(confirm).toHaveAccessibleDescription("The passwords do not match.");
        expect(confirm).toHaveFocus();
        expect(api).not.toHaveBeenCalled();
    });

    it("uses the right autocomplete attributes", () =>
    {
        renderPage(<RegisterPage />);
        expect(screen.getByLabelText("Username")).toHaveAttribute("autocomplete", "username");
        expect(screen.getByLabelText("Email address")).toHaveAttribute("autocomplete", "email");
        expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
        expect(screen.getByLabelText("Confirm password")).toHaveAttribute("autocomplete", "new-password");
    });

    it("links to the privacy policy and states the minimum age", () =>
    {
        renderPage(<RegisterPage />);
        expect(screen.getByRole("link", { name: "privacy policy" })).toHaveAttribute("href", "/privacy-policy.html");
        expect(screen.getByText(/You must be at least 16 years old/)).toBeInTheDocument();
    });
});

describe("RegisterPage submit", () =>
{
    it("registers, leaves the registered notice and opens the login page", async () =>
    {
        const assign = spyOnNavigation();
        const api = mockApi({ "POST /v1/auth/register": jsonResponse(200, { username: TEST_USERNAME, identity_id: "id-1" }) });
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, { ...VALID, username: " alice ", email: " alice@example.com " });
        await submit(user);

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/login.html");
        });
        expect(bodyOfCall(api, 0)).toEqual({ username: "alice", password: PASSWORD, email: EMAIL });
        expect(JSON.parse(window.sessionStorage.getItem(NOTICE_STORAGE_KEY) ?? "null")).toEqual({ kind: "registered", username: TEST_USERNAME });
        expectNoSecretsInUrls(assign, [TEST_USERNAME, EMAIL, PASSWORD]);
    });

    it("shows the reason the server gave", async () =>
    {
        const assign = spyOnNavigation();
        mockApi({ "POST /v1/auth/register": jsonResponse(400, { error: "username already taken" }) });
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, VALID);
        await submit(user);

        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent("username already taken");
        await waitFor(() =>
        {
            expect(alert.parentElement).toHaveFocus();
        });
        expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled();
        expect(assign).not.toHaveBeenCalled();
    });

    it("opens the error page when the API is unavailable", async () =>
    {
        const assign = spyOnNavigation();
        mockApi({ "POST /v1/auth/register": jsonResponse(503, { error: "down" }) });
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, VALID);
        await submit(user);

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unavailable&from=register");
        });
        expectNoSecretsInUrls(assign, [TEST_USERNAME, EMAIL, PASSWORD]);
    });

    it("disables the button with a busy label and sends only once", async () =>
    {
        spyOnNavigation();
        const pending = deferred<Response>();
        const api = mockApi({ "POST /v1/auth/register": pending.promise });
        renderPage(<RegisterPage />);
        const user = userEvent.setup();

        await fill(user, VALID);
        await submit(user);

        const busy = screen.getByRole("button", { name: "Creating account..." });
        expect(busy).toBeDisabled();
        await user.click(busy);
        expect(callsTo(api, "POST /v1/auth/register")).toBe(1);

        pending.resolve(jsonResponse(200, { username: TEST_USERNAME, identity_id: "id-1" }));
        await waitFor(() =>
        {
            expect(window.sessionStorage.getItem(NOTICE_STORAGE_KEY)).not.toBeNull();
        });
    });

    it("redirects a signed-in visitor without showing the form", async () =>
    {
        const assign = spyOnNavigation();
        saveSession(TEST_USERNAME, TEST_TOKEN, TEST_USERID);
        renderPage(<RegisterPage />);

        expect(screen.queryByLabelText("Username")).toBeNull();
        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/dashboard.html");
        });
    });

    it("renders in French", () =>
    {
        renderPage(<RegisterPage />, "fr");
        expect(screen.getByRole("heading", { level: 1, name: "Créez votre compte" })).toBeInTheDocument();
        expect(screen.getByText(/Vous devez avoir au moins 16 ans/)).toBeInTheDocument();
        expect(document.title).toBe("Créer un compte | QuikPush");
    });
});
