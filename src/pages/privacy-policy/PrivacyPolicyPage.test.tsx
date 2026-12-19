// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider, type Language } from "../../i18n";
import { PrivacyPolicyPage } from "./PrivacyPolicyPage";
import { strings } from "./strings";

const LANGUAGES: readonly Language[] = ["en", "fr"];

function renderIn(language: Language): void
{
    render(<I18nProvider initialLanguage={language}><PrivacyPolicyPage /></I18nProvider>);
}

describe("PrivacyPolicyPage", () =>
{
    it("renders in English", () =>
    {
        renderIn("en");
        expect(screen.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeInTheDocument();
        expect(document.title).toBe("Privacy policy | QuikPush");
    });

    it("renders in French", () =>
    {
        renderIn("fr");
        expect(screen.getByRole("heading", { level: 1, name: "Politique de confidentialité" })).toBeInTheDocument();
        expect(document.title).toBe("Politique de confidentialité | QuikPush");
    });

    it.each(LANGUAGES)("has a target for every table of contents link in %s", (language) =>
    {
        renderIn(language);
        const toc = screen.getByRole("navigation", { name: strings[language].tocLabel });
        const links = Array.from(toc.querySelectorAll("a"));
        expect(links).toHaveLength(strings[language].sections.length);
        for (const link of links)
        {
            const href = link.getAttribute("href") ?? "";
            expect(href.startsWith("#")).toBe(true);
            expect(document.getElementById(href.slice(1))).not.toBeNull();
        }
    });

    it("has the same sections, tables and rows in both languages", () =>
    {
        const shape = (language: Language): unknown => strings[language].sections.map((item) => ({
            id: item.id,
            intro: item.intro.length,
            items: item.items.length,
            after: item.after.length,
            columns: item.table.head.length,
            rows: item.table.rows.length,
            cells: item.table.rows.map((row) => row.length),
        }));
        expect(shape("fr")).toEqual(shape("en"));
        expect(strings.fr.summary).toHaveLength(strings.en.summary.length);
    });

    it("renders the same number of table rows in both languages", () =>
    {
        const counts: number[] = [];
        for (const language of LANGUAGES)
        {
            const { container, unmount } = render(
                <I18nProvider initialLanguage={language}><PrivacyPolicyPage /></I18nProvider>,
            );
            counts.push(container.querySelectorAll("tbody tr").length);
            unmount();
        }
        expect(counts[0]).toBeGreaterThan(0);
        expect(counts[1]).toBe(counts[0]);
    });

    it("links the contact address and the public history", () =>
    {
        renderIn("en");
        expect(screen.getAllByRole("link", { name: "privacy@quikpu.sh" })[0]).toHaveAttribute("href", "mailto:privacy@quikpu.sh");
        expect(screen.getByRole("link", { name: "GitHub history" })).toHaveAttribute(
            "href",
            "https://github.com/quikpush/web/commits/master/src/pages/privacy-policy",
        );
    });
});
