// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "../../i18n";

/** @brief Text of the documentation pages. `docs` holds the entries, by their name in DOC_PATHS. */
export const strings = defineStrings(
    {
        title: "{title} | QuikPush",
        heading: "Documentation",
        description: "Guides and notes about using QuikPush.",
        intro: "Guides and notes about using QuikPush. Choose a page to start.",
        home: "Home",
        breadcrumbs: "Breadcrumbs",
        menu: "Documentation menu",
        categories: {
            api: "API",
        },
        docs: {
            apiCallLimits: {
                title: "API call limits",
                description: "Which API call limits of your plan are enforced, and what happens when you reach one.",
                paragraphs: [
                    "The monthly API call limit of your plan is not enforced for the moment. If you go over it, your calls still work.",
                    "Your calls are still counted. The dashboard shows how many you made this month, next to the limit of your plan.",
                    "The other limits still apply: the API calls per minute, and the messages per day and per month. When you reach one of them, the API answers with the status 429.",
                    "The monthly API call limit may be enforced later.",
                ],
            },
        },
    },
    {
        title: "{title} | QuikPush",
        heading: "Documentation",
        description: "Des guides et des notes sur l'utilisation de QuikPush.",
        intro: "Des guides et des notes sur l'utilisation de QuikPush. Choisissez une page pour commencer.",
        home: "Accueil",
        breadcrumbs: "Fil d'Ariane",
        menu: "Menu de la documentation",
        categories: {
            api: "API",
        },
        docs: {
            apiCallLimits: {
                title: "Limites d'appels d'API",
                description: "Quelles limites d'appels d'API de votre forfait sont appliquées, et ce qui se passe lorsque vous en atteignez une.",
                paragraphs: [
                    "La limite mensuelle d'appels d'API de votre forfait n'est pas appliquée pour le moment. Si vous la dépassez, vos appels fonctionnent quand même.",
                    "Vos appels sont tout de même comptés. Le tableau de bord indique combien vous en avez fait ce mois-ci, à côté de la limite de votre forfait.",
                    "Les autres limites s'appliquent toujours : les appels d'API par minute, ainsi que les messages par jour et par mois. Lorsque vous en atteignez une, l'API répond avec le statut 429.",
                    "La limite mensuelle d'appels d'API pourrait être appliquée plus tard.",
                ],
            },
        },
    },
);
