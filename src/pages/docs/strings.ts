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
            integrations: "Integrations",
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
                steps: [],
            },
            uptimeKuma: {
                title: "Uptime Kuma",
                description: "How to get the notifications of your Uptime Kuma monitors through QuikPush.",
                paragraphs: [
                    "Uptime Kuma can send a message to your devices through QuikPush when one of your monitors goes down or comes back up. You need a QuikPush account and an Uptime Kuma server.",
                ],
                steps: [
                    "In Uptime Kuma, [add a monitor](monitor) or edit an existing one.",
                    "Under the \"Notifications\" heading, select \"Set Up Notification\".",
                    "In \"Notification Type\", choose \"QuikPush\" from the \"Push Services\" group. In \"Friendly Name\", enter a name you will recognize.",
                    "In QuikPush, open the \"Tokens\" tab of your [dashboard](tokens) and generate a new token. Give it the \"Send Messages\" permission; it does not need any other. If you choose an expiration date, the notifications stop working when the token expires.",
                    "Copy the token with the \"Copy\" button. It starts with qkp_, followed by letters and numbers. It is only shown once.",
                    "Back in Uptime Kuma, paste the token into the \"Access Token\" field.",
                    "Select \"Test\". If everything works, a green message appears at the bottom right of the page. If a red one appears instead, check that you pasted the whole token and that it has the \"Send Messages\" permission.",
                    "Select \"Save\" to keep the notification, then save the monitor.",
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
            integrations: "Intégrations",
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
                steps: [],
            },
            uptimeKuma: {
                title: "Uptime Kuma",
                description: "Comment recevoir les notifications de vos sondes Uptime Kuma par QuikPush.",
                paragraphs: [
                    "Uptime Kuma peut envoyer un message à vos appareils par QuikPush lorsqu'une de vos sondes tombe en panne ou se rétablit. Vous avez besoin d'un compte QuikPush et d'un serveur Uptime Kuma.",
                ],
                steps: [
                    "Dans Uptime Kuma, [ajoutez une sonde](monitor) (page en anglais) ou modifiez une sonde existante.",
                    "Sous le titre « Notifications », sélectionnez « Créer une notification ».",
                    "Dans « Type de notification », choisissez « QuikPush » dans le groupe « Services push ». Dans « Nom d'affichage », saisissez un nom que vous reconnaîtrez.",
                    "Dans QuikPush, ouvrez l'onglet « Jetons » de votre [tableau de bord](tokens) et générez un nouveau jeton. Accordez-lui le droit d'accès « Envoyer des messages »; il n'a besoin d'aucun autre. Si vous choisissez une date d'expiration, les notifications cesseront de fonctionner à l'expiration du jeton.",
                    "Copiez le jeton avec le bouton « Copier ». Il commence par qkp_, suivi de lettres et de chiffres. Il n'est affiché qu'une seule fois.",
                    "De retour dans Uptime Kuma, collez le jeton dans le champ « Jeton d'accès ».",
                    "Sélectionnez « Tester ». Si tout fonctionne, un message vert apparaît en bas à droite de la page. Si un message rouge apparaît plutôt, vérifiez que vous avez collé le jeton au complet et qu'il a le droit d'accès « Envoyer des messages ».",
                    "Sélectionnez « Sauvegarder » pour conserver la notification, puis sauvegardez la sonde.",
                ],
            },
        },
    },
);
