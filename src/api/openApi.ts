// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { apiBaseUrl, REQUEST_TIMEOUT_MS, type Unavailable, type Unexpected } from "../api/send";

/** @brief Languages the API describes itself in. */
export type OpenApiLanguage = "en" | "fr";

/** @brief Result of fetchOpenApi. `text` is the YAML document. */
export type OpenApiResult = { readonly kind: "success"; readonly text: string } | Unavailable | Unexpected;

const PATHS: Readonly<Record<OpenApiLanguage, string>> = {
    en: "/openapi.yaml",
    fr: "/openapi.fr.yaml",
};

/** @brief Longest document accepted, so a wrong answer cannot freeze the page. */
const MAX_DOCUMENT_LENGTH = 1_000_000;

/**
 * @brief Returns the address of the API's own description.
 * @param language The language of the descriptions.
 */
export function openApiUrl(language: OpenApiLanguage): string
{
    return `${apiBaseUrl()}${PATHS[language]}`;
}

function looksLikeOpenApi(text: string): boolean
{
    return text.length <= MAX_DOCUMENT_LENGTH && /^openapi:\s*["']?3\./m.test(text) && /^paths:/m.test(text);
}

/**
 * @brief Fetches the API's own description.
 * @param language The language of the descriptions.
 * @param signal Cancels the request, for example when the language changes.
 */
export async function fetchOpenApi(language: OpenApiLanguage, signal: AbortSignal): Promise<OpenApiResult>
{
    try
    {
        const response = await fetch(openApiUrl(language), {
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
        });
        if (response.status >= 500)
        {
            return { kind: "unavailable" };
        }
        if (!response.ok)
        {
            return { kind: "unexpected" };
        }
        const text = await response.text();
        return looksLikeOpenApi(text) ? { kind: "success", text } : { kind: "unexpected" };
    }
    catch
    {
        return { kind: "unavailable" };
    }
}
