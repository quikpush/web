// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * @brief Joins class names, skipping falsy values.
 * @param parts Class names, or false, null and undefined to skip.
 */
export function classNames(...parts: readonly (string | false | null | undefined)[]): string
{
    return parts.filter((part): part is string => typeof part === "string" && part !== "").join(" ");
}
