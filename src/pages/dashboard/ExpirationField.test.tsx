// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Language } from "../../i18n";
import { TEST_TOKEN, TEST_USERID, TEST_USERNAME, jsonResponse, mockApi, renderPage } from "../auth/testHelpers";
import { ListApiKeysSection } from "./ApiKeysPage";
import { ExpirationField } from "./ExpirationField";
import { DEFAULT_EXPIRATION } from "./tokenExpiration";

function Field(): ReactElement
{
    const [value, setValue] = useState(DEFAULT_EXPIRATION);
    return <ExpirationField value={value} onChange={setValue} />;
}

function renderField(language: Language = "en"): HTMLElement
{
    renderPage(<Field />, language);
    return screen.getByRole("combobox", { name: "Expiration" });
}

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

describe("ExpirationField", () =>
{
    it("starts at 30 days and lists every choice with its date", () =>
    {
        const select = renderField();

        expect(select).toHaveValue("30");
        expect(select).toHaveAccessibleDescription("The token will expire on Mon, Jan 25, 2027");
        expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
            "7 days (Jan 02, 2027)",
            "30 days (Jan 25, 2027)",
            "60 days (Feb 24, 2027)",
            "90 days (Mar 26, 2027)",
            "Custom",
            "No expiration",
        ]);
        expect(screen.queryByLabelText("Expiration date")).toBeNull();
    });

    it("says when the token never expires", async () =>
    {
        const select = renderField();
        await userEvent.selectOptions(select, "none");

        expect(select).toHaveAccessibleDescription("The token will never expire!");
    });

    it("shows a date input for a custom date", async () =>
    {
        const select = renderField();
        await userEvent.selectOptions(select, "custom");
        const input = screen.getByLabelText("Expiration date");

        expect(input).toHaveAttribute("type", "date");
        expect(input).toHaveAttribute("min", "2026-12-27");
        expect(input).not.toHaveAttribute("aria-invalid");
        expect(select).not.toHaveAccessibleDescription();

        fireEvent.change(input, { target: { value: "2027-01-01" } });
        expect(select).toHaveAccessibleDescription("The token will expire on Fri, Jan 1, 2027");
    });

    it("reports a date before tomorrow", async () =>
    {
        const select = renderField();
        await userEvent.selectOptions(select, "custom");
        const input = screen.getByLabelText("Expiration date");
        fireEvent.change(input, { target: { value: "2026-12-26" } });

        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription("Enter a valid date, tomorrow or later.");
        expect(select).not.toHaveAccessibleDescription();
    });

    it("renders in French", async () =>
    {
        const select = renderField("fr");

        expect(screen.getByRole("option", { name: /^7 jours \(.*2027\)$/ })).toBeInTheDocument();
        expect(select).toHaveAccessibleDescription(/^Le jeton expirera le lun\. 25 janv\. 2027$/);
        await userEvent.selectOptions(select, "Aucune expiration");
        expect(select).toHaveAccessibleDescription("Le jeton n'expirera jamais!");
        await userEvent.selectOptions(select, "Personnalisée");
        fireEvent.change(screen.getByLabelText("Date d'expiration"), { target: { value: "2026-01-01" } });
        expect(screen.getByText("Saisissez une date valide, à partir de demain.")).toBeInTheDocument();
    });
});

describe("ListApiKeysSection expiration", () =>
{
    it("keeps Create disabled while the custom date is missing or invalid", async () =>
    {
        mockApi({ "GET /v1/auth/tokens": jsonResponse(200, { tokens: [] }) });
        renderPage(<ListApiKeysSection session={{ username: TEST_USERNAME, token: TEST_TOKEN, userId: TEST_USERID, signedInAt: Date.now() }} />);
        const user = userEvent.setup();

        await user.click(screen.getByRole("button", { name: "Generate new token" }));
        await user.type(screen.getByLabelText("Token Name*"), "ci");
        await user.click(screen.getByLabelText("Read Account"));
        const create = screen.getByRole("button", { name: "Create" });
        expect(create).toBeEnabled();

        await user.selectOptions(screen.getByRole("combobox", { name: "Expiration" }), "custom");
        expect(create).toBeDisabled();
        const input = screen.getByLabelText("Expiration date");
        fireEvent.change(input, { target: { value: "2026-12-26" } });
        expect(create).toBeDisabled();
        fireEvent.change(input, { target: { value: "2027-01-01" } });
        expect(create).toBeEnabled();

        fireEvent.change(input, { target: { value: "" } });
        expect(create).toBeDisabled();
        await user.selectOptions(screen.getByRole("combobox", { name: "Expiration" }), "none");
        expect(create).toBeEnabled();
    });
});
