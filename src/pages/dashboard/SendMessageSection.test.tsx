// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast/headless";
import { afterEach, describe, expect, it } from "vitest";
import { type Language } from "../../i18n";
import { type Session } from "../../session";
import {
    TEST_TOKEN,
    TEST_USERID,
    TEST_USERNAME,
    bodyOfCall,
    callsTo,
    deferred,
    headerOfCall,
    jsonResponse,
    mockApi,
    renderPage,
    type ApiAnswer,
} from "../auth/testHelpers";
import { SendMessageSection } from "./SendMessageSection";
import { Toaster } from "./Toaster";

const SEND_ROUTE = `POST /v1/users/${TEST_USERID}/messages`;
const SESSION: Session = { token: TEST_TOKEN, username: TEST_USERNAME, userId: TEST_USERID, signedInAt: 1_800_000_000_000 };

function renderSection(answer: ApiAnswer, language: Language = "en"): ReturnType<typeof mockApi>
{
    const api = mockApi({ [SEND_ROUTE]: answer });
    renderPage(
        <>
            <Toaster />
            <SendMessageSection session={SESSION} />
        </>,
        language,
    );
    return api;
}

function messageField(): HTMLElement
{
    return screen.getByLabelText("Write your message:");
}

afterEach(() =>
{
    // Toasts live outside React, so they would carry over to the next test.
    act(() =>
    {
        toast.remove();
    });
});

describe("SendMessageSection", () =>
{
    it("names the section after its heading", () =>
    {
        renderSection(jsonResponse(200));

        expect(screen.getByRole("region", { name: "Send Message" })).toBeInTheDocument();
    });

    it("sends the message to the signed-in user", async () =>
    {
        const api = renderSection(jsonResponse(200));
        const user = userEvent.setup();

        await user.type(messageField(), "Hello there");
        await user.click(screen.getByRole("button", { name: "Send" }));

        expect(await screen.findByText("Message sent")).toBeInTheDocument();
        expect(callsTo(api, SEND_ROUTE)).toBe(1);
        expect(headerOfCall(api, 0, "Authorization")).toBe(`Bearer ${TEST_TOKEN}`);
        expect(bodyOfCall(api, 0)).toEqual({
            data: { title: "Dashboard", message: "Hello there", timestamp: expect.stringMatching(/^\d+$/) as string },
            wait: true,
        });
    });

    it("injects no style element, which the Content Security Policy would block", async () =>
    {
        renderSection(jsonResponse(200));
        const user = userEvent.setup();

        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText("Message sent")).toBeInTheDocument();
        expect(document.querySelector("style")).toBeNull();
    });

    it("clears the field after a success so another message can be sent", async () =>
    {
        const api = renderSection(jsonResponse(200));
        const user = userEvent.setup();

        await user.type(messageField(), "First{Enter}");
        await waitFor(() =>
        {
            expect(messageField()).toHaveValue("");
        });
        await waitFor(() =>
        {
            expect(messageField()).toBeEnabled();
        });
        await user.type(messageField(), "Second{Enter}");

        await waitFor(() =>
        {
            expect(callsTo(api, SEND_ROUTE)).toBe(2);
        });
        expect(bodyOfCall(api, 1)).toMatchObject({ data: { message: "Second" } });
    });

    it("shows a busy state and sends only once", async () =>
    {
        const pending = deferred<Response>();
        const api = renderSection(pending.promise);
        const user = userEvent.setup();

        await user.type(messageField(), "Hello{Enter}");

        const busy = screen.getByRole("button", { name: "Sending..." });
        expect(busy).toBeDisabled();
        expect(busy).toHaveAttribute("aria-busy", "true");
        expect(messageField()).toBeDisabled();
        await user.click(busy);
        expect(callsTo(api, SEND_ROUTE)).toBe(1);

        pending.resolve(jsonResponse(200));

        expect(await screen.findByRole("button", { name: "Send" })).toBeEnabled();
        expect(messageField()).toBeEnabled();
    });

    it.each<[string, ApiAnswer]>([
        ["a 401", jsonResponse(401, { error: "invalid session" })],
        ["a 404", jsonResponse(404, { error: "not found" })],
        ["a 500", jsonResponse(500, { error: "down" })],
        ["a network failure", new TypeError("network down")],
    ])("shows an error and keeps the message after %s", async (_name, answer) =>
    {
        renderSection(answer);
        const user = userEvent.setup();

        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText("Error sending message")).toBeInTheDocument();
        expect(screen.queryByText("Message sent")).toBeNull();
        expect(messageField()).toHaveValue("Hello");
        expect(await screen.findByRole("button", { name: "Send" })).toBeEnabled();
    });

    it("renders and sends in French", async () =>
    {
        const api = renderSection(jsonResponse(200), "fr");
        const user = userEvent.setup();

        expect(screen.getByRole("region", { name: "Envoyer un message" })).toBeInTheDocument();
        await user.type(screen.getByLabelText("Écrivez votre message :"), "Bonjour{Enter}");

        expect(await screen.findByText("Message envoyé")).toBeInTheDocument();
        expect(bodyOfCall(api, 0)).toMatchObject({ data: { title: "Tableau de bord", message: "Bonjour" } });
    });
});
