// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { isSuccessStatus, send, type Unavailable, type Unexpected } from "../api/send";

/** @brief Longest server reason kept, so a hostile body cannot flood the page. */
const MAX_REASON_LENGTH = 300;

/** @brief The server answered 4xx. `reason` is the server's "error" text, or "" when it sent none. */
export interface Rejected
{
    readonly kind: "rejected";
    readonly status: number;
    readonly reason: string;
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
export function failureOf(raw: { readonly status: number; readonly body: unknown }): ApiFailure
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
