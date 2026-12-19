// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/** Languages the site is available in. */
export const LANGUAGES = ["en", "fr"] as const;

/** @brief A supported language code. */
export type Language = (typeof LANGUAGES)[number];

/** @brief The language used when nothing else matches. */
export const DEFAULT_LANGUAGE: Language = "en";

/** @brief localStorage key holding the language the visitor picked in the switcher. */
export const LANGUAGE_STORAGE_KEY = "quikpush.language";

/** @brief The name of each language written in that language. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
    en: "English",
    fr: "Français",
};

/**
 * @brief Tells whether a value is a supported language code.
 * @param value Any value.
 */
export function isLanguage(value: unknown): value is Language
{
    return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

/**
 * @brief Picks the first supported language from a browser preference list.
 * @param preferred Language tags in order of preference, for example navigator.languages.
 * @returns The match for the first tag whose primary subtag is supported, or the default language.
 */
export function detectLanguage(preferred: readonly string[]): Language
{
    for (const tag of preferred)
    {
        const primary = tag.trim().toLowerCase().split("-")[0];
        if (isLanguage(primary))
        {
            return primary;
        }
    }
    return DEFAULT_LANGUAGE;
}

/**
 * @brief Reads the language stored by the switcher.
 * @returns The stored language, or null when none is stored, it is unknown, or storage fails.
 */
export function readStoredLanguage(): Language | null
{
    try
    {
        const value = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
        return isLanguage(value) ? value : null;
    }
    catch
    {
        return null;
    }
}

/**
 * @brief Remembers the language the visitor picked.
 * @param language The chosen language.
 */
export function storeLanguage(language: Language): void
{
    try
    {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    }
    catch
    {
        // Storage can be blocked. The choice then only lasts until the page is closed.
    }
}

/**
 * @brief Chooses the language for a page load: the stored choice first, then the browser preference.
 */
export function resolveInitialLanguage(): Language
{
    const stored = readStoredLanguage();
    if (stored !== null)
    {
        return stored;
    }
    try
    {
        const preferred = window.navigator.languages.length > 0 ? window.navigator.languages : [window.navigator.language];
        return detectLanguage(preferred);
    }
    catch
    {
        return DEFAULT_LANGUAGE;
    }
}
