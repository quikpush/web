// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/** @brief API address used when VITE_API_BASE_URL is not set at build time. */
export const DEFAULT_API_BASE_URL = "https://api.quikpu.sh";

/** @brief How long a request may take before it counts as unavailable. */
export const REQUEST_TIMEOUT_MS = 15000;

/** @brief Longest server reason kept, so a hostile body cannot flood the page. */
const MAX_REASON_LENGTH = 300;

/** @brief The server answered 4xx. `reason` is the server's "error" text, or "" when it sent none. */
export interface Rejected
{
    readonly kind: "rejected";
    readonly status: number;
    readonly reason: string;
}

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

/** @brief The session token was refused (401 or 403). */
export interface Unauthorized
{
    readonly kind: "unauthorized";
}

/** @brief Failures every call can return. */
export type ApiFailure = Rejected | Unavailable | Unexpected;

/** @brief Result of login. A 400 is `rejected`: show a translated "wrong username or password". */
export type LoginResult =
    | { readonly kind: "success"; readonly username: string; readonly sessionToken: string; readonly identityId: string }
    | ApiFailure;

/** @brief Result of register. A 4xx carries the server's reason. */
export type RegisterResult =
    | { readonly kind: "success"; readonly username: string; readonly identityId: string }
    | ApiFailure;

/** @brief Result of logout. Callers ignore it and clear the local session either way. */
export type LogoutResult = { readonly kind: "success" } | ApiFailure;

/** @brief Result of validate: `valid` for 200, `invalid` for 401 and 403. */
export type ValidateResult = { readonly kind: "valid" } | { readonly kind: "invalid" } | Unavailable | Unexpected;

/** @brief Result of deleteAccount. `unauthorized` means the session is no longer valid. */
export type DeleteAccountResult = { readonly kind: "success" } | Unauthorized | ApiFailure;

type RawResponse =
    | { readonly kind: "response"; readonly status: number; readonly body: unknown }
    | Unavailable;

interface RequestOptions
{
    readonly token?: string;
    readonly body?: unknown;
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

async function send(method: string, path: string, options: RequestOptions): Promise<RawResponse>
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

function reasonOf(body: unknown): string
{
    if (typeof body === "object" && body !== null && "error" in body)
    {
        const reason = (body).error;
        if (typeof reason === "string")
        {
            return reason.slice(0, MAX_REASON_LENGTH);
        }
    }
    return "";
}

function fieldOf(body: unknown, name: string): string | null
{
    if (typeof body === "object" && body !== null && name in body)
    {
        const value = (body as Record<string, unknown>)[name];
        if (typeof value === "string" && value !== "")
        {
            return value;
        }
    }
    return null;
}

/**
 * @brief Maps a status that is not a success to a failure.
 * @returns Unavailable for 5xx, rejected for 4xx, unexpected for anything else.
 */
function failureOf(raw: { readonly status: number; readonly body: unknown }): ApiFailure
{
    if (raw.status >= 500 && raw.status <= 599)
    {
        return { kind: "unavailable" };
    }
    if (raw.status >= 400 && raw.status <= 499)
    {
        return { kind: "rejected", status: raw.status, reason: reasonOf(raw.body) };
    }
    return { kind: "unexpected" };
}

function isSuccessStatus(status: number): boolean
{
    return status >= 200 && status <= 299;
}

/**
 * @brief Signs in.
 * @param username The username.
 * @param password The password.
 */
export async function login(username: string, password: string): Promise<LoginResult>
{
    const raw = await send("POST", "/v1/auth/login", { body: { username, password } });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (!isSuccessStatus(raw.status))
    {
        return failureOf(raw);
    }
    const name = fieldOf(raw.body, "username");
    const sessionToken = fieldOf(raw.body, "session_token");
    const identityId = fieldOf(raw.body, "identity_id");
    if (name === null || sessionToken === null || identityId === null)
    {
        return { kind: "unexpected" };
    }
    return { kind: "success", username: name, sessionToken, identityId };
}

/**
 * @brief Creates an account. It does not sign in.
 * @param username The username.
 * @param password The password.
 * @param email The email address.
 */
export async function register(username: string, password: string, email: string): Promise<RegisterResult>
{
    const raw = await send("POST", "/v1/auth/register", { body: { username, password, email } });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (!isSuccessStatus(raw.status))
    {
        return failureOf(raw);
    }
    const name = fieldOf(raw.body, "username");
    const identityId = fieldOf(raw.body, "identity_id");
    if (name === null || identityId === null)
    {
        return { kind: "unexpected" };
    }
    return { kind: "success", username: name, identityId };
}

/**
 * @brief Ends a session on the server.
 * @param token The session token.
 */
export async function logout(token: string): Promise<LogoutResult>
{
    const raw = await send("POST", "/v1/auth/logout", { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    return isSuccessStatus(raw.status) ? { kind: "success" } : failureOf(raw);
}

/**
 * @brief Checks that a session token is still valid. Only the status is used, never the body.
 * @param token The session token.
 */
export async function validate(token: string): Promise<ValidateResult>
{
    const raw = await send("POST", "/v1/auth/validate", { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        return { kind: "valid" };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "invalid" };
    }
    const failure = failureOf(raw);
    return failure.kind === "unavailable" ? failure : { kind: "unexpected" };
}

/**
 * @brief Permanently deletes the signed-in account.
 * @param token The session token.
 */
export async function deleteAccount(token: string): Promise<DeleteAccountResult>
{
    const raw = await send("DELETE", "/v1/users/me", { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        return { kind: "success" };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}
