// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "../../i18n";

/** @brief Text of the Dashboard page. */
export const strings = defineStrings(
    {
        title: "Dashboard | QuikPush",
        description: "Manage your QuikPush account.",
        heading: "Dashboard",
        checking: "Checking your session",
        account: "Account",
        signedInAs: "Signed in as",
        logOut: "Log out",
        loggingOut: "Logging out...",
        sendMessage: {
            heading: "Send Message",
            submit: "Send",
            submitting: "Deleting...",
            success: "Message sent",
            error: "Error sending message",
            prompt: "Write your message:",
            message : {
                title : "Dashboard"
            }
        },
        danger: {
            heading: "Delete account",
            warning: "Deleting your account is permanent and cannot be undone. You will be signed out.",
            confirmLabel: "To confirm, type your username: {username}",
            submit: "Delete my account",
            submitting: "Deleting...",
            rejected: "The account could not be deleted. Try again later.",
        },
    },
    {
        title: "Tableau de bord | QuikPush",
        description: "Gérez votre compte QuikPush.",
        heading: "Tableau de bord",
        checking: "Vérification de votre session",
        account: "Compte",
        signedInAs: "Connecté en tant que",
        logOut: "Se déconnecter",
        loggingOut: "Déconnexion en cours...",
        sendMessage: {
            heading: "Envoyer un message",
            submit: "Envoyer",
            submitting: "Suppression en cours...",
            success: "Message envoyé",
            error: "Une erreur est survenu",
            prompt: "Écrire votre message:",
            message : {
                title: "Tableau de bord"
            }
        },
        danger: {
            heading: "Supprimer le compte",
            warning: "La suppression de votre compte est définitive et ne peut pas être annulée. Vous serez déconnecté.",
            confirmLabel: "Pour confirmer, saisissez votre nom d'utilisateur : {username}",
            submit: "Supprimer mon compte",
            submitting: "Suppression en cours...",
            rejected: "Le compte n'a pas pu être supprimé. Réessayez plus tard.",
        },
    },
);
