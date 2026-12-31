// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { send, type RawResponse } from "../../api/send";
import { getBrowserDevice } from "./browser";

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
        new Notification(title);
    }
}

/**
 * @brief Subscribes this browser to web push and registers it as a device of the account.
 * @param token The session token.
 * @param vapidPublicKey The public key of the server.
 */
export async function registerBrowser(token: string, vapidPublicKey: string): Promise<RawResponse>
{
    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidPublicKey,
    });

    const device = getBrowserDevice();
    const body = { device_token: device.id, platform: device.browser, device_name: device.name, extra: subscription };
    return send("PUT", "/v1/devices", { token, body });
}
