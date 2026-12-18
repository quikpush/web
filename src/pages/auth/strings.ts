// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "../../i18n";

/** @brief Text shared by the login and register pages. */
export const authStrings = defineStrings(
    {
        panelLabel: "Push notifications",
        bullets: [
            "Open source under the AGPL-3.0",
            "Delivery through Firebase Cloud Messaging",
            "An Android app with channels, mute, snooze and quiet hours",
        ],
    },
    {
        panelLabel: "Notifications push",
        bullets: [
            "Code source ouvert sous licence AGPL-3.0",
            "Livraison par Firebase Cloud Messaging",
            "Une application Android avec canaux, sourdine, mise en veille et heures de silence",
        ],
    },
);
