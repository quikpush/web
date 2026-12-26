// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type Language } from "../../i18n";

/** @brief The locale that formats dates in each language. */
export const DATE_LOCALES: Readonly<Record<Language, string>> = {
    en: "en-US",
    fr: "fr-CA",
};

/** @brief The preset lifetimes, in days. */
export const PRESET_DAYS = [7, 30, 60, 90] as const;

/** @brief What can be picked in the expiration list: a preset number of days, a custom date or no expiration. */
export type ExpirationChoice = `${typeof PRESET_DAYS[number]}` | "custom" | "none";

/** @brief The state of the expiration field. `customDate` is YYYY-MM-DD or empty, and only used for "custom". */
export interface ExpirationValue
{
    readonly choice: ExpirationChoice;
    readonly customDate: string;
}

/** @brief The expiry of a value. `unresolved` means the custom date is missing or invalid. */
export type ResolvedExpiration =
    | { readonly kind: "date"; readonly date: Date }
    | { readonly kind: "never" }
    | { readonly kind: "unresolved" };

/** @brief The value of a new token. */
export const DEFAULT_EXPIRATION: ExpirationValue = { choice: "30", customDate: "" };

/**
 * @brief Adds calendar days in local time, so a daylight saving change does not shift the day.
 * @param date The starting date. Its time of day is dropped.
 * @param days How many days to add.
 * @returns Local midnight of the resulting day.
 */
export function addDays(date: Date, days: number): Date
{
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/**
 * @brief Formats a date for reading, with its weekday, in local time.
 * @param date The date.
 * @param language The language of the page.
 */
export function formatDay(date: Date, language: Language): string
{
    return new Intl.DateTimeFormat(DATE_LOCALES[language], { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(date);
}

/**
 * @brief Formats a date as the YYYY-MM-DD value of a date input, in local time.
 * @param date The date.
 */
export function toDateInputValue(date: Date): string
{
    const year = String(date.getFullYear()).padStart(4, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

/**
 * @brief Parses YYYY-MM-DD as local midnight. `new Date(value)` would read it as UTC.
 * @param value The text to parse.
 * @returns The date, or null when the text is not a real calendar date.
 */
export function parseLocalDate(value: string): Date | null
{
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    {
        return null;
    }
    const date = new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)));
    // An impossible date such as 2027-02-30 rolls over to another day.
    return toDateInputValue(date) === value ? date : null;
}

/**
 * @brief Works out when a token would expire.
 * @param value The state of the expiration field.
 * @param now The current time.
 */
export function resolveExpiration(value: ExpirationValue, now: Date): ResolvedExpiration
{
    if (value.choice === "none")
    {
        return { kind: "never" };
    }
    if (value.choice !== "custom")
    {
        return { kind: "date", date: addDays(now, Number(value.choice)) };
    }
    const date = parseLocalDate(value.customDate);
    if (date === null || date < addDays(now, 1))
    {
        return { kind: "unresolved" };
    }
    return { kind: "date", date };
}
