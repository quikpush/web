// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { DOC_PATHS, type DocName } from "../../navigation";
import { type strings } from "./strings";

/** @brief The name of a category of the sidebar. Its label is in the strings. */
export type CategoryName = keyof (typeof strings)["en"]["categories"];

/** @brief A group of entries in the sidebar. */
export interface Category
{
    readonly name: CategoryName;
    readonly docs: readonly DocName[];
}

/** @brief The sidebar, in the order it is shown. Every entry is in exactly one category. */
export const SIDEBAR: readonly Category[] = [
    { name: "api", docs: ["apiCallLimits"] },
    { name: "integrations", docs: ["uptimeKuma"] },
];

/**
 * @brief Tells whether a value is the name of a documentation entry.
 * @param value Any value.
 */
export function isDocName(value: unknown): value is DocName
{
    return typeof value === "string" && Object.hasOwn(DOC_PATHS, value);
}

/**
 * @brief Returns the category an entry is in.
 * @param doc The entry.
 */
export function categoryOf(doc: DocName): CategoryName | null
{
    return SIDEBAR.find((category) => category.docs.includes(doc))?.name ?? null;
}
