// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { isSuccessStatus, send, type RawResponse } from "../../api/send";
import { getBrowserDevice } from "./browser";

/** @brief Result of registerBrowser and unregisterBrowser. `unauthorized` means the session is no longer valid. */
export type WebPushResult = { readonly kind: "success" } | Unauthorized | ApiFailure;

function resultOf(raw: RawResponse): WebPushResult
{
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

/**
 * @brief Subscribes this browser to web push and registers it as a device of the account.
 * Rejects when the browser refuses the service worker or the subscription.
 * @param token The session token.
 * @param vapidPublicKey The public key of the server.
 */
export async function registerBrowser(token: string, vapidPublicKey: string): Promise<WebPushResult>
{
    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidPublicKey,
    });

    const device = getBrowserDevice();
    const body = { device_token: device.id, platform: device.browser, device_name: device.name, extra: subscription };
    return resultOf(await send("PUT", "/v1/devices", { token, body }));
}

/**
 * @brief Removes this browser from the devices of the account.
 * @param token The session token.
 */
export async function unregisterBrowser(token: string): Promise<WebPushResult>
{
    const raw = await send("DELETE", "/v1/devices", { token, body: { device_token: getBrowserDevice().id } });
    // 404: the device is not registered for this account, which is what was asked for.
    return raw.kind === "response" && raw.status === 404 ? { kind: "success" } : resultOf(raw);
}

/**
 * @brief Drops the push subscription of the browser. It is shared by all the accounts used in this browser.
 * Never rejects: once the device is removed from the account, a subscription left behind receives nothing.
 */
export async function dropPushSubscription(): Promise<void>
{
    try
    {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        await subscription?.unsubscribe();
    }
    catch
    {
        // Nothing more can be done when the browser refuses.
    }
}
