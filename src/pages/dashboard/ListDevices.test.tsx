// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { type Language } from "../../i18n";
import { TEST_TOKEN, TEST_USERID, TEST_USERNAME, jsonResponse, mockApi, renderPage, spyOnNavigation } from "../auth/testHelpers";
import { ListDevicesSection, getDevices } from "./ListDevices";

const DEVICE = { name: "Pixel 8", token: "example-fcm-token", last_seen: new Date(2026, 11, 24, 15, 30).getTime(), platform: "android" };

function renderDevices(devices: unknown, language: Language = "en"): void
{
    mockApi({ "GET /v1/devices": jsonResponse(200, { devices }) });
    renderPage(<ListDevicesSection session={{ username: TEST_USERNAME, token: TEST_TOKEN, userId: TEST_USERID, signedInAt: Date.now() }} />, language);
}

describe("getDevices", () =>
{
    it("returns the devices", async () =>
    {
        mockApi({ "GET /v1/devices": jsonResponse(200, { num_devices: 1, devices: [DEVICE] }) });

        expect(await getDevices(TEST_TOKEN)).toEqual({ kind: "success", devices: [DEVICE] });
    });

    it.each([
        ["null", null],
        ["no list", {}],
        ["a list that is not an array", { devices: {} }],
        ["a null device", { devices: [null] }],
        ["a missing name", { devices: [{ ...DEVICE, name: undefined }] }],
        ["an empty token", { devices: [{ ...DEVICE, token: "" }] }],
        ["a time that is not a number", { devices: [{ ...DEVICE, last_seen: "today" }] }],
        ["a time no date can hold", { devices: [{ ...DEVICE, last_seen: 8.64e15 + 1 }] }],
        ["one bad device among good ones", { devices: [DEVICE, { ...DEVICE, platform: 1 }] }],
    ])("is unexpected on a 200 with %s", async (_name, body) =>
    {
        mockApi({ "GET /v1/devices": jsonResponse(200, body) });

        expect(await getDevices(TEST_TOKEN)).toEqual({ kind: "unexpected" });
    });
});

describe("ListDevicesSection", () =>
{
    it("opens the error page when the list has the wrong shape", async () =>
    {
        const assign = spyOnNavigation();
        renderDevices("none");

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/error.html?code=unexpected&from=dashboard");
        });
    });

    it.each([
        ["en", "No devices registered."],
        ["fr", "Aucun appareil enregistré."],
    ] as const)("says in %s that there are no devices", async (language, message) =>
    {
        renderDevices([], language);

        expect(await screen.findByText(message)).toBeInTheDocument();
    });

    it.each([
        ["en", "Copy full device ID", "Copy", "Copied!", "12/24/2026"],
        ["fr", "Copier l'identifiant complet de l'appareil", "Copier", "Copié!", "2026-12-24"],
    ] as const)("lists and copies a device in %s", async (language, label, copy, copied, date) =>
    {
        const user = userEvent.setup();
        renderDevices([DEVICE], language);
        const button = await screen.findByRole("button", { name: label });

        expect(screen.getByText("Pixel 8")).toBeInTheDocument();
        expect(screen.getByText((content) => content.startsWith(date))).toBeInTheDocument();
        expect(button).toHaveTextContent(copy);
        await user.click(button);
        expect(button).toHaveTextContent(copied);
        expect(await navigator.clipboard.readText()).toBe(DEVICE.token);
    });
});
