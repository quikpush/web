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

const SUMMARY = { sent: 1, failed: 0, removed: 0, skipped: 0 };
const DEVICES_ROUTE = "GET /v1/devices";
const DEVICES = {
    num_devices: 2,
    devices: [
        { name: "Pixel 8", token: "fcm-pixel", last_seen: 1_767_225_600_123, platform: "android" },
        { name: "Tablet", token: "fcm-tablet", last_seen: 1_767_225_600_123, platform: "android" },
    ],
};

function renderSection(answer: ApiAnswer, language: Language = "en", devices: ApiAnswer = jsonResponse(200, DEVICES)): ReturnType<typeof mockApi>
{
    const api = mockApi({ [SEND_ROUTE]: answer, [DEVICES_ROUTE]: devices });
    renderPage(
        <>
            <Toaster />
            <SendMessageSection session={SESSION} onSent={() => undefined} />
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
        renderSection(jsonResponse(200, SUMMARY));

        expect(screen.getByRole("region", { name: "Send Message" })).toBeInTheDocument();
    });

    it("sends the message to the signed-in user", async () =>
    {
        const api = renderSection(jsonResponse(200, SUMMARY));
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
        renderSection(jsonResponse(200, SUMMARY));
        const user = userEvent.setup();

        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText("Message sent")).toBeInTheDocument();
        expect(document.querySelector("style")).toBeNull();
    });

    it("clears the field after a success so another message can be sent", async () =>
    {
        const api = renderSection(jsonResponse(200, SUMMARY));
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

        pending.resolve(jsonResponse(200, SUMMARY));

        expect(await screen.findByRole("button", { name: "Send" })).toBeEnabled();
        expect(messageField()).toBeEnabled();
    });

    it.each<[string, ApiAnswer]>([
        ["a 401", jsonResponse(401, { error: "invalid session" })],
        ["a 404", jsonResponse(404, { error: "not found" })],
        ["a 500", jsonResponse(500, { error: "down" })],
        ["a network failure", new TypeError("network down")],
        ["a 200 with the wrong shape", jsonResponse(200, { sent: "1" })],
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

    it("sends every option of the API", async () =>
    {
        const api = renderSection(jsonResponse(202, { status: "accepted" }));
        const user = userEvent.setup();

        await user.clear(screen.getByLabelText("Title:"));
        await user.type(screen.getByLabelText("Title:"), "Deploy finished");
        await user.type(messageField(), "It is live");
        expect(callsTo(api, DEVICES_ROUTE)).toBe(0);
        await user.click(screen.getByText("Advanced options"));
        await user.selectOptions(screen.getByLabelText("Priority"), "high");
        await user.type(screen.getByLabelText("Channel"), "deploys");
        await user.selectOptions(screen.getByLabelText("Exclude a device"), await screen.findByRole("option", { name: /^Tablet/ }));
        await user.click(screen.getByLabelText("Wait for the result"));
        await user.click(screen.getByRole("button", { name: "Send" }));

        expect(await screen.findByText("Message accepted. It is being sent in the background.")).toBeInTheDocument();
        expect(messageField()).toHaveValue("");
        expect(bodyOfCall(api, 1)).toEqual({
            data: {
                title: "Deploy finished",
                message: "It is live",
                timestamp: expect.stringMatching(/^\d+$/) as string,
                priority: "high",
                channel: "deploys",
            },
            exclude_device_token: "fcm-tablet",
            wait: false,
        });
    });

    it.each([
        { name: "resets the title and the channel once devices got the message", answer: jsonResponse(200, SUMMARY), toastText: "Message sent", title: "Dashboard", channel: "" },
        { name: "resets the title and the channel once the message is accepted", answer: jsonResponse(202, { status: "accepted" }), toastText: "Message accepted. It is being sent in the background.", title: "Dashboard", channel: "" },
        { name: "keeps the title and the channel when no device got the message", answer: jsonResponse(200, { ...SUMMARY, sent: 0 }), toastText: "No device got the message", title: "Deploy finished", channel: "deploys" },
    ])("$name", async ({ answer, toastText, title, channel }) =>
    {
        renderSection(answer);
        const user = userEvent.setup();

        await user.clear(screen.getByLabelText("Title:"));
        await user.type(screen.getByLabelText("Title:"), "Deploy finished");
        await user.click(screen.getByText("Advanced options"));
        await user.type(screen.getByLabelText("Channel"), "deploys");
        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText(toastText)).toBeInTheDocument();
        expect(screen.getByLabelText("Title:")).toHaveValue(title);
        expect(screen.getByLabelText("Channel")).toHaveValue(channel);
    });

    it("leaves an empty title out", async () =>
    {
        const api = renderSection(jsonResponse(200, SUMMARY));
        const user = userEvent.setup();

        await user.clear(screen.getByLabelText("Title:"));
        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText("Message sent")).toBeInTheDocument();
        expect(bodyOfCall(api, 0)).not.toHaveProperty("data.title");
    });

    it("shows how many devices got the message", async () =>
    {
        renderSection(jsonResponse(200, { sent: 2, failed: 1, removed: 0, skipped: 3 }));
        const user = userEvent.setup();

        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText("Sent: 2, failed: 1, removed: 0, skipped: 3")).toBeInTheDocument();
    });

    it("says so and keeps the message when no device got it", async () =>
    {
        renderSection(jsonResponse(200, { sent: 0, failed: 0, removed: 0, skipped: 1 }));
        const user = userEvent.setup();

        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText("No device got the message")).toBeInTheDocument();
        expect(screen.queryByText("Message sent")).toBeNull();
        expect(messageField()).toHaveValue("Hello");
    });

    it("refuses data over 4096 bytes, counted in UTF-8", async () =>
    {
        const api = renderSection(jsonResponse(200, SUMMARY));
        const user = userEvent.setup();

        await user.click(messageField());
        await user.paste("é".repeat(2100));
        await user.click(screen.getByRole("button", { name: "Send" }));

        expect(messageField()).toBeInvalid();
        expect(callsTo(api, SEND_ROUTE)).toBe(0);
    });

    it("can still send when the devices cannot be loaded", async () =>
    {
        renderSection(jsonResponse(200, SUMMARY), "en", jsonResponse(503, { error: "down" }));
        const user = userEvent.setup();

        await user.click(screen.getByText("Advanced options"));
        expect(await screen.findByText(/Your devices could not be loaded/)).toBeInTheDocument();
        await user.type(messageField(), "Hello{Enter}");

        expect(await screen.findByText("Message sent")).toBeInTheDocument();
    });

    it("renders and sends in French", async () =>
    {
        const api = renderSection(jsonResponse(200, SUMMARY), "fr");
        const user = userEvent.setup();

        expect(screen.getByRole("region", { name: "Envoyer un message" })).toBeInTheDocument();
        await user.type(screen.getByLabelText("Écrivez votre message :"), "Bonjour{Enter}");

        expect(await screen.findByText("Message envoyé")).toBeInTheDocument();
        expect(bodyOfCall(api, 0)).toMatchObject({ data: { title: "Tableau de bord", message: "Bonjour" } });
    });
});
