// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { defineStrings, formatString } from "./defineStrings";
import { I18nProvider, useLanguage, useStrings } from "./I18nContext";
import { LANGUAGE_STORAGE_KEY, detectLanguage, readStoredLanguage, resolveInitialLanguage, storeLanguage } from "./language";

function setBrowserLanguages(languages: readonly string[]): void
{
    vi.spyOn(window.navigator, "languages", "get").mockReturnValue(languages);
    vi.spyOn(window.navigator, "language", "get").mockReturnValue(languages[0] ?? "");
}

describe("detectLanguage", () =>
{
    it.each([
        [["fr-CA", "en"], "fr"],
        [["en-US", "fr"], "en"],
        [["de-DE", "fr-FR", "en"], "fr"],
        [["FR"], "fr"],
        [["es", "de"], "en"],
        [[], "en"],
    ] as const)("%j gives %s", (preferred, expected) =>
    {
        expect(detectLanguage(preferred)).toBe(expected);
    });
});

describe("resolveInitialLanguage", () =>
{
    it("follows the browser on a first visit", () =>
    {
        setBrowserLanguages(["fr-CA", "en"]);
        expect(resolveInitialLanguage()).toBe("fr");
    });

    it("prefers the stored choice over the browser", () =>
    {
        setBrowserLanguages(["fr-CA"]);
        storeLanguage("en");
        expect(resolveInitialLanguage()).toBe("en");
    });

    it("ignores an unknown stored value", () =>
    {
        setBrowserLanguages(["fr"]);
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "klingon");
        expect(readStoredLanguage()).toBeNull();
        expect(resolveInitialLanguage()).toBe("fr");
    });

    it("tolerates storage that throws", () =>
    {
        setBrowserLanguages(["fr"]);
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
        expect(resolveInitialLanguage()).toBe("fr");
        expect(() =>
        {
            storeLanguage("en");
        }).not.toThrow();
    });
});

describe("I18nProvider", () =>
{
    const strings = defineStrings({ hello: "Hello", list: ["a", "b"] }, { hello: "Bonjour", list: ["x", "y"] });

    function Probe(): React.ReactElement
    {
        const text = useStrings(strings);
        const { setLanguage } = useLanguage();
        return (
            <div>
                <p>{text.hello}</p>
                <button type="button" onClick={() =>
                {
                    setLanguage("en");
                }}>to-en</button>
            </div>
        );
    }

    it("renders the browser language, sets the lang attribute, and switches and stores", async () =>
    {
        setBrowserLanguages(["fr-CA"]);
        render(<I18nProvider><Probe /></I18nProvider>);
        expect(screen.getByText("Bonjour")).toBeInTheDocument();
        expect(document.documentElement.lang).toBe("fr");

        await userEvent.click(screen.getByRole("button", { name: "to-en" }));
        expect(screen.getByText("Hello")).toBeInTheDocument();
        expect(document.documentElement.lang).toBe("en");
        expect(readStoredLanguage()).toBe("en");
    });
});

describe("defineStrings", () =>
{
    it("requires French to have the same keys as English", () =>
    {
        // @ts-expect-error French is missing the "b" key.
        defineStrings({ a: "A", b: "B" }, { a: "A" });
        // @ts-expect-error French has an extra key.
        defineStrings({ a: "A" }, { a: "A", c: "C" });
        // @ts-expect-error French has the wrong type for a nested key.
        defineStrings({ nested: { a: "A" } }, { nested: "A" });
        expect(defineStrings({ a: "A" }, { a: "AA" }).fr.a).toBe("AA");
    });
});

describe("formatString", () =>
{
    it("fills placeholders and leaves unknown ones", () =>
    {
        expect(formatString("Hi {name}, {n} left, {missing}", { name: "Ada", n: 3 })).toBe("Hi Ada, 3 left, {missing}");
    });
});
