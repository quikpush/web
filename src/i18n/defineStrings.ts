// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type Language } from "./language";

/**
 * @brief Gives a string tree the same shape with every leaf widened to string.
 * French must match the shape of English, so a missing or extra key is a compile error.
 */
export type Widen<T> = T extends string
    ? string
    : T extends readonly (infer U)[]
        ? readonly Widen<U>[]
        : { readonly [K in keyof T]: Widen<T[K]> };

/** @brief A tree of translated text: strings, lists and nested objects. */
export type StringTree = string | readonly StringTree[] | { readonly [key: string]: StringTree };

/** @brief The dictionaries of one page area, one per language. */
export type Strings<T> = Readonly<Record<Language, T>>;

/**
 * @brief Declares the dictionaries of a page area.
 * @param en The English text. Its shape defines the keys.
 * @param fr The French text. It must have exactly the same keys as English.
 * @returns The dictionaries, to pass to useStrings.
 */
export function defineStrings<T extends Readonly<Record<string, StringTree>>>(en: T, fr: Widen<T>): Strings<Widen<T>>
{
    // T is assignable to Widen<T> by construction, but TypeScript cannot prove it for a generic T.
    return { en: en as unknown as Widen<T>, fr };
}

/**
 * @brief Fills {name} placeholders in a translated string.
 * @param template Text such as "Signed in as {username}".
 * @param values Replacement values by placeholder name. A placeholder without a value is left as is.
 */
export function formatString(template: string, values: Readonly<Record<string, string | number>>): string
{
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    {
        const value = values[name];
        return value === undefined ? match : String(value);
    });
}
