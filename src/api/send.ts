// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/** @brief API address used when VITE_API_BASE_URL is not set at build time. */
export const DEFAULT_API_BASE_URL = "https://api.quikpu.sh";

/** @brief How long a request may take before it counts as unavailable. */
export const REQUEST_TIMEOUT_MS = 15000;

/** @brief The network failed, the request timed out, or the server answered 5xx. */
export interface Unavailable
{
    readonly kind: "unavailable";
}

/** @brief The server answered in a way this client does not understand, for example a 200 with the wrong shape. */
export interface Unexpected
{
    readonly kind: "unexpected";
}

/** @brief The outcome of a request: the unchecked response, or no usable answer. */
export type RawResponse =
    | { readonly kind: "response"; readonly status: number; readonly body: unknown }
    | Unavailable;

export interface RequestOptions
{
    readonly token?: string;
    readonly body?: unknown;
}

export function isSuccessStatus(status: number): boolean
{
    return status >= 200 && status <= 299;
}

/**
 * @brief Returns the API base URL without a trailing slash.
 */
export function apiBaseUrl(): string
{
    const configured = import.meta.env.VITE_API_BASE_URL;
    const base = configured !== undefined && configured !== "" ? configured : DEFAULT_API_BASE_URL;
    return base.replace(/\/+$/, "");
}

export async function send(method: string, path: string, options: RequestOptions): Promise<RawResponse>
{
    const controller = new AbortController();
    const timer = setTimeout(() =>
    {
        controller.abort();
    }, REQUEST_TIMEOUT_MS);
    try
    {
        const headers: Record<string, string> = { Accept: "application/json" };
        if (options.token !== undefined)
        {
            headers.Authorization = `Bearer ${options.token}`;
        }
        const init: RequestInit = {
            method,
            headers,
            credentials: "omit",
            cache: "no-store",
            referrerPolicy: "no-referrer",
            signal: controller.signal,
        };
        if (options.body !== undefined)
        {
            headers["Content-Type"] = "application/json";
            init.body = JSON.stringify(options.body);
        }
        const response = await fetch(`${apiBaseUrl()}${path}`, init);
        let body: unknown;
        try
        {
            body = await response.json();
        }
        catch
        {
            body = undefined;
        }
        if (controller.signal.aborted)
        {
            return { kind: "unavailable" };
        }
        return { kind: "response", status: response.status, body };
    }
    catch
    {
        return { kind: "unavailable" };
    }
    finally
    {
        clearTimeout(timer);
    }
}
