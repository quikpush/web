// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { logout } from "../api/authApi";
import { navigateTo, PAGE_PATHS } from "../navigation";
import { setNotice } from "./notice";
import { clearSession, readSession, saveSession } from "./session";

/**
 * @brief Stores a new session and opens the dashboard.
 * @param username The signed-in username.
 * @param token The session token from the API.
 * @returns False, without navigating, when the browser refuses to store the session.
 */
export function startSession(username: string, token: string, userId: string): boolean
{
    if (!saveSession(username, token, userId))
    {
        return false;
    }
    navigateTo(PAGE_PATHS.dashboard);
    return true;
}

/**
 * @brief Leaves the "registered" notice and opens the login page.
 * @param username The new account's username, used to fill in the login form.
 */
export function finishRegistration(username: string): void
{
    setNotice({ kind: "registered", username });
    navigateTo(PAGE_PATHS.login);
}

/**
 * @brief Signs out: asks the API to end the session, then always clears it locally and opens the login page.
 */
export async function signOut(): Promise<void>
{
    const session = readSession();
    if (session !== null)
    {
        // The result is ignored on purpose: the local session is cleared even when the call fails.
        await logout(session.token);
    }
    clearSession();
    setNotice({ kind: "signed-out" });
    navigateTo(PAGE_PATHS.login);
}

/**
 * @brief Ends a session the API no longer accepts: clears it, leaves a notice and opens the login page.
 */
export function expireSession(): void
{
    clearSession();
    setNotice({ kind: "session-expired" });
    navigateTo(PAGE_PATHS.login);
}

/**
 * @brief Finishes account deletion: clears the session, leaves a notice and opens the home page.
 */
export function finishAccountDeletion(): void
{
    clearSession();
    setNotice({ kind: "account-deleted" });
    navigateTo(PAGE_PATHS.index);
}
