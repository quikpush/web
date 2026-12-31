// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { isSuccessStatus, send } from "../../api/send";
import { getBrowserDevice } from "./browser";

/** @brief Result of registerBrowser. `unauthorized` means the session is no longer valid. */
export type RegisterBrowserResult = { readonly kind: "success" } | Unauthorized | ApiFailure;

/**
 * @brief Shows a notification, if the browser supports them and the user allowed them.
 * @param title The title of the notification.
 */
export async function showNotification(title: string): Promise<void>
{
    if (!("Notification" in window) || Notification.permission !== "granted")
    {
        return;
    }

    // Only use the service worker if one is already active, don't hang waiting
    const registration = "serviceWorker" in navigator && navigator.serviceWorker.controller
        ? await navigator.serviceWorker.getRegistration()
        : null;

    if (registration)
    {
        await registration.showNotification(title);
    }
    else
    {
        try
        {
            new Notification(title);
        }
        catch
        {
            /* Chrome on Android only shows notifications through a service worker */
        }
    }
}

/**
 * @brief Subscribes this browser to web push and registers it as a device of the account.
 * Rejects when the browser refuses the service worker or the subscription.
 * @param token The session token.
 * @param vapidPublicKey The public key of the server.
 */
export async function registerBrowser(token: string, vapidPublicKey: string): Promise<RegisterBrowserResult>
{
    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidPublicKey,
    });

    const device = getBrowserDevice();
    const body = { device_token: device.id, platform: device.browser, device_name: device.name, extra: subscription };
    const raw = await send("PUT", "/v1/devices", { token, body });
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
