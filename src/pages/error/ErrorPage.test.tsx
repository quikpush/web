// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../../i18n";
import { ErrorPage } from "./ErrorPage";

function renderAt(search: string): void
{
    window.history.replaceState(null, "", `/error.html${search}`);
    render(<I18nProvider initialLanguage="en"><ErrorPage /></I18nProvider>);
}

describe("ErrorPage", () =>
{
    it("shows the generic server error without a code", () =>
    {
        renderAt("");
        expect(screen.getByRole("heading", { level: 1, name: "Server error" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Try again" })).toBeNull();
        expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    });

    it("shows the unavailable message and a retry link for an allowed source", () =>
    {
        renderAt("?code=unavailable&from=login");
        expect(screen.getByRole("heading", { level: 1, name: "Service unavailable" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute("href", "/login.html");
        expect(document.title).toBe("Service unavailable | QuikPush");
    });

    it("shows the unexpected message", () =>
    {
        renderAt("?code=unexpected&from=dashboard");
        expect(screen.getByRole("heading", { level: 1, name: "Unexpected response" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute("href", "/dashboard.html");
    });

    it("falls back to the generic error and never reflects or links hostile values", () =>
    {
        renderAt("?code=%3Cimg%20src%3Dx%3E&from=https%3A%2F%2Fevil.example");
        expect(screen.getByRole("heading", { level: 1, name: "Server error" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Try again" })).toBeNull();
        expect(document.body.innerHTML).not.toContain("evil.example");
        expect(document.body.innerHTML).not.toContain("<img");
    });

    it("renders in French", () =>
    {
        window.history.replaceState(null, "", "/error.html?code=unavailable&from=register");
        render(<I18nProvider initialLanguage="fr"><ErrorPage /></I18nProvider>);
        expect(screen.getByRole("heading", { level: 1, name: "Service indisponible" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Réessayer" })).toHaveAttribute("href", "/register.html");
    });
});
