// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "../../i18n";

/** @brief Text of the error page. Each case has a heading and an explanation. */
export const strings = defineStrings(
    {
        titleSuffix: "QuikPush",
        generic: {
            heading: "Server error",
            body: "The server could not complete your request. Please try again in a moment.",
        },
        unavailable: {
            heading: "Service unavailable",
            body: "We could not reach the QuikPush service. Check your connection and try again in a moment.",
        },
        unexpected: {
            heading: "Unexpected response",
            body: "The service sent a response this page could not understand. Please try again later.",
        },
        tryAgain: "Try again",
        backHome: "Back to home",
    },
    {
        titleSuffix: "QuikPush",
        generic: {
            heading: "Erreur du serveur",
            body: "Le serveur n'a pas pu traiter votre demande. Veuillez réessayer dans quelques instants.",
        },
        unavailable: {
            heading: "Service indisponible",
            body: "Nous n'avons pas pu joindre le service QuikPush. Vérifiez votre connexion et réessayez dans quelques instants.",
        },
        unexpected: {
            heading: "Réponse inattendue",
            body: "Le service a envoyé une réponse que cette page n'a pas pu interpréter. Veuillez réessayer plus tard.",
        },
        tryAgain: "Réessayer",
        backHome: "Retour à l'accueil",
    },
);
