// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider, type Language } from "../../i18n";
import { DOC_LINKS, PAGE_PATHS } from "../../navigation";
import { DocsPage } from "./DocsPage";

function renderIn(language: Language): void
{
    render(<I18nProvider initialLanguage={language}><DocsPage /></I18nProvider>);
}

describe("DocsPage", () =>
{
    it.each([
        ["en", "API call limits"],
        ["fr", "Limites d'appels d'API"],
    ] as const)("shows the API call limits entry in %s", (language, title) =>
    {
        renderIn(language);
        expect(screen.getByRole("heading", { level: 1, name: "Documentation" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: title })).toBeInTheDocument();
        expect(document.title).toBe("Documentation | QuikPush");
    });

    it.each(["en", "fr"] as const)("has a target for every link to an entry in %s", (language) =>
    {
        renderIn(language);
        for (const link of Object.values(DOC_LINKS))
        {
            const [path, id] = link.split("#");
            expect(path).toBe(PAGE_PATHS.docs);
            expect(document.getElementById(id ?? "")).not.toBeNull();
        }
    });
});
