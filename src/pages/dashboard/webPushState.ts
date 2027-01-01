// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/** @brief localStorage key of the web push subscriptions of this browser. */
export const WEB_PUSH_STORAGE_KEY = "quikpush.webpush";

/** @brief The device is registered again automatically at most once per this time. */
export const WEB_PUSH_REFRESH_MS = 60 * 60 * 1000;

/** When the device was last registered, in epoch milliseconds, by user id. An account without an entry is not subscribed. */
type Subscriptions = ReadonlyMap<string, number>;

function readSubscriptions(): Subscriptions
{
    try
    {
        const value: unknown = JSON.parse(window.localStorage.getItem(WEB_PUSH_STORAGE_KEY) ?? "null");
        if (typeof value !== "object" || value === null)
        {
            return new Map();
        }
        return new Map(Object.entries(value).filter((entry): entry is [string, number] => Number.isFinite(entry[1])));
    }
    catch
    {
        return new Map();
    }
}

function writeSubscriptions(subscriptions: Subscriptions): void
{
    try
    {
        if (subscriptions.size === 0)
        {
            window.localStorage.removeItem(WEB_PUSH_STORAGE_KEY);
        }
        else
        {
            window.localStorage.setItem(WEB_PUSH_STORAGE_KEY, JSON.stringify(Object.fromEntries(subscriptions)));
        }
    }
    catch
    {
        // Storage is blocked: the state lasts for this page only.
    }
}

/**
 * @brief Tells if the account subscribed this browser to web push.
 * @param userId The id of the account.
 */
export function isSubscribed(userId: string): boolean
{
    return readSubscriptions().has(userId);
}

/**
 * @brief Tells if the account is subscribed and its device was last registered an hour ago or more.
 * @param userId The id of the account.
 * @param now Current time in epoch milliseconds, for tests.
 */
export function isRefreshDue(userId: string, now: number = Date.now()): boolean
{
    const last = readSubscriptions().get(userId);
    // A time in the future means that the clock changed, so it says nothing about the last hour.
    return last !== undefined && (last > now || now - last >= WEB_PUSH_REFRESH_MS);
}

/**
 * @brief Remembers that the device of the account was just registered.
 * @param userId The id of the account.
 * @param now Current time in epoch milliseconds, for tests.
 */
export function saveSubscribed(userId: string, now: number = Date.now()): void
{
    writeSubscriptions(new Map(readSubscriptions()).set(userId, now));
}

/**
 * @brief Forgets the subscription of the account.
 * @param userId The id of the account.
 * @returns True when no other account is subscribed in this browser.
 */
export function clearSubscribed(userId: string): boolean
{
    const subscriptions = new Map(readSubscriptions());
    subscriptions.delete(userId);
    writeSubscriptions(subscriptions);
    return subscriptions.size === 0;
}

/** @brief Forgets the subscriptions of all accounts, for when the browser has dropped its own. */
export function clearAllSubscribed(): void
{
    writeSubscriptions(new Map());
}
