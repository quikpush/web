// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { I18nProvider, type Language } from "../../i18n";
import { DOC_PATHS, EXTERNAL_LINKS, PAGE_PATHS, type DocName } from "../../navigation";
import { DocsPage } from "./DocsPage";
import { SIDEBAR, isDocName } from "./sidebar";

function renderIn(language: Language, doc: DocName | null): void
{
    render(<I18nProvider initialLanguage={language}><DocsPage doc={doc} /></I18nProvider>);
}

describe("DocsPage", () =>
{
    it.each([
        ["en", "API call limits", "Breadcrumbs"],
        ["fr", "Limites d'appels d'API", "Fil d'Ariane"],
    ] as const)("shows an entry with its breadcrumbs and its place in the sidebar in %s", (language, title, breadcrumbs) =>
    {
        renderIn(language, "apiCallLimits");

        expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
        expect(document.title).toBe(`${title} | QuikPush`);
        const crumbs = within(screen.getByRole("navigation", { name: breadcrumbs }));
        expect(crumbs.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["", "Documentation", "API", title]);
        expect(crumbs.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", PAGE_PATHS.docs);
        const sidebar = within(screen.getByRole("navigation", { name: "Documentation" }));
        expect(sidebar.getByRole("link", { name: title })).toHaveAttribute("aria-current", "page");
        expect(sidebar.getByRole("link", { name: "Documentation" })).not.toHaveAttribute("aria-current");
    });

    it.each([
        ["en", "Integrations", "add a monitor", "dashboard"],
        ["fr", "Intégrations", "ajoutez une sonde", "tableau de bord"],
    ] as const)("shows the steps of the Uptime Kuma entry with their links in %s", (language, category, monitor, dashboard) =>
    {
        renderIn(language, "uptimeKuma");

        const article = within(screen.getByRole("article"));
        expect(article.getByRole("heading", { level: 1, name: "Uptime Kuma" })).toBeInTheDocument();
        expect(article.getAllByRole("listitem")).toHaveLength(8);
        expect(article.getByRole("link", { name: monitor })).toHaveAttribute("href", EXTERNAL_LINKS.uptimeKumaMonitor);
        expect(article.getByRole("link", { name: dashboard })).toHaveAttribute("href", "/dashboard.html#keys");
        const crumbs = within(screen.getAllByRole("navigation").find((nav) => nav.querySelector("ol") !== null) ?? document.body);
        expect(crumbs.getByText(category)).toBeInTheDocument();
    });

    it("lists the entries on the overview", () =>
    {
        renderIn("en", null);

        expect(screen.getByRole("heading", { level: 1, name: "Documentation" })).toBeInTheDocument();
        expect(document.title).toBe("Documentation | QuikPush");
        expect(within(screen.getByRole("article")).getByRole("link", { name: /API call limits/ })).toHaveAttribute("href", DOC_PATHS.apiCallLimits);
    });

    it("opens the menu of small screens", async () =>
    {
        renderIn("en", null);
        const button = screen.getByRole("button", { name: "Documentation menu" });
        expect(button).toHaveAttribute("aria-expanded", "false");

        await userEvent.click(button);

        expect(button).toHaveAttribute("aria-expanded", "true");
    });
});

describe("the documentation entries", () =>
{
    it("are each in one category", () =>
    {
        expect(SIDEBAR.flatMap((category) => category.docs).toSorted()).toEqual(Object.keys(DOC_PATHS).toSorted());
    });

    it.each(Object.entries(DOC_PATHS))("have an HTML file that names them (%s)", (name, path) =>
    {
        const file = resolve(process.cwd(), path.slice(1));
        expect(existsSync(file)).toBe(true);
        expect(readFileSync(file, "utf8")).toContain(`data-doc="${name}"`);
    });

    it("are the only accepted names", () =>
    {
        expect(isDocName("apiCallLimits")).toBe(true);
        expect(isDocName("toString")).toBe(false);
        expect(isDocName(undefined)).toBe(false);
    });
});
