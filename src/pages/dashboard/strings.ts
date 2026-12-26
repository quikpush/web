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
            submitting: "Sending...",
            success: "Message sent",
            error: "Error sending message",
            prompt: "Write your message:",
            message : {
                title : "Dashboard",
            },
        },
        danger: {
            heading: "Delete account",
            warning: "Deleting your account is permanent and cannot be undone. You will be signed out.",
            confirmLabel: "To confirm, type your username: {username}",
            submit: "Delete my account",
            submitting: "Deleting...",
            rejected: "The account could not be deleted. Try again later.",
        },
        tabs : {
            label: "Dashboard sections",
            overview: "Overview",
            send: "Send",
            keys: "API keys",
            devices: "Devices",
            account: "Account",
        },
        listDevices: {
            deviceName: "Device Name",
            platform: "Platform",
            hash: "Hash",
            lastSeen: "Last Seen",
        },
        api : {
            heading: "Access Tokens",
            addNewHeader: "Add new a new access token",
            description: "These are fine-grained, application or account-scoped tokens suitable for API use.",
            createButton: "Generate new token",
            deleteModalTitle: "Are you sure you want to delete this token?",
            deleteModalDescription: "Any applications or scripts using this token will no longer be able to access the QuikPush API. You cannot undo this action.",
            deleteModalConfirm: "I understand, delete this token",
            noTokens: "No tokens are available",
            create: {
                header: "Create new Token",
                prompt: "Complete the following fields. Any fields marked with '*' are required",
                name: "Token Name*",
                description: "Description",
                expiration: {
                    label: "Expiration",
                    presetOption: "{days} days ({date})",
                    custom: "Custom",
                    none: "No expiration",
                    customDate: "Expiration date",
                    expiresOn: "The token will expire on {date}",
                    neverExpires: "The token will never expire!",
                    invalidDate: "Enter a valid date, tomorrow or later.",
                },
                permissionsHeader: "Permissions",
                create: "Create",
                permissions: {
                    account_read: "Read Account",
                    account_write: "Write Account",
                    send_messages: "Send Messages",
                }
            }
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
            submitting: "Envoi en cours...",
            success: "Message envoyé",
            error: "Une erreur est survenue",
            prompt: "Écrire votre message:",
            message : {
                title: "Tableau de bord",
            },
        },
        danger: {
            heading: "Supprimer le compte",
            warning: "La suppression de votre compte est définitive et ne peut pas être annulée. Vous serez déconnecté.",
            confirmLabel: "Pour confirmer, saisissez votre nom d'utilisateur : {username}",
            submit: "Supprimer mon compte",
            submitting: "Suppression en cours...",
            rejected: "Le compte n'a pas pu être supprimé. Réessayez plus tard.",
        },
        tabs : {
            label: "Sections du tableau de bord",
            overview: "Accueil",
            send: "Envoyer",
            keys: "Clés d'API",
            devices: "Appareils",
            account: "Compte",
        },
        listDevices: {
            deviceName: "Nom d'Appareil",
            platform: "Platforme",
            hash: "Hash",
            lastSeen: "Dernière fois vu",
        },
        api : {
            heading: "Jetons d'accès",
            addNewHeader: "Ajouter une nouvelle clé d'API",
            description: "Ce sont des jetons d'accès précise, délimité par application ou compte pour utilisation avec l'API.",
            createButton: "Générer une nouvelle jeton",
            deleteModalTitle: "Est-ce que vous êtes certain que vous aimeriez effacer cet jeton?",
            deleteModalDescription: "N'importe quel applications ou scripts qui utilise cet jeton ne sera plus capable d'acceder l'API de QuikPush. Vous ne pouvez pas annuler cette action une fois complété.",
            deleteModalConfirm: "I understand, delete this token",
            noTokens: "Aucune jetons disponible",
            create: {
                header: "Créer un nouveau Jeton",
                prompt: "Completer les champs suivant. Les champes etiquetté avec '*' sont requis.",
                name: "Nom de Jeton*",
                description: "Description",
                expiration: {
                    label: "Expiration",
                    presetOption: "{days} jours ({date})",
                    custom: "Personnalisée",
                    none: "Aucune expiration",
                    customDate: "Date d'expiration",
                    expiresOn: "Le jeton expirera le {date}",
                    neverExpires: "Le jeton n'expirera jamais!",
                    invalidDate: "Saisissez une date valide, à partir de demain.",
                },
                permissionsHeader: "Droits d'accès",
                create: "Créer",
                permissions: {
                    account_read: "Read Account",
                    account_write: "Write Account",
                    send_messages: "Envoyer des Messages",
                }
            }
        },
    },
);
