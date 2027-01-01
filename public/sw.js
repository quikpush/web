// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

self.addEventListener("push", (e) =>
{
    const d = e.data?.json() ?? {};
    e.waitUntil(self.registration.showNotification(d.title ?? "QuikPush",
        {
            body: d.body,
            data: { url: d.url ?? "/" },
        }));
});

self.addEventListener("notificationclick", (e) =>
{
    e.notification.close();
    e.waitUntil(clients.openWindow(e.notification.data.url));
});
