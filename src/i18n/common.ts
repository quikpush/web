// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "./defineStrings";

/** @brief The shape of the shared text. */
export type CommonStrings = (typeof commonStrings)["en"];

/** @brief Text shared by every page: header, footer, notices and generic labels. */
export const commonStrings = defineStrings(
    {
        brand: "QuikPush",
        skipToContent: "Skip to main content",
        loading: "Loading",
        close: "Close",
        nav: {
            label: "Main navigation",
            features: "Features",
            howItWorks: "How it works",
            openSource: "Open source",
            docs: "Docs",
            api: "API",
            github: "GitHub",
            openMenu: "Open menu",
            closeMenu: "Close menu",
        },
        auth: {
            signIn: "Sign in",
            createAccount: "Create account",
            dashboard: "Dashboard",
            logOut: "Log out",
        },
        language: {
            label: "Language",
        },
        footer: {
            label: "Footer",
            docs: "Documentation",
            api: "API reference",
            privacyPolicy: "Privacy policy",
            sourceCode: "Source code",
            repositories: "GitHub repositories",
            pushServer: "Push server",
            androidApp: "Android app",
            website: "Website",
            license: "Licensed under the",
        },
        notices: {
            registered: "Your account was created. You can now sign in.",
            signedOut: "You have been signed out.",
            sessionExpired: "Your session has expired. Please sign in again.",
            accountDeleted: "Your account has been deleted.",
        },
        alerts: {
            error: "Error",
            success: "Success",
            warning: "Warning",
            info: "Information",
        },
    },
    {
        brand: "QuikPush",
        skipToContent: "Passer au contenu principal",
        loading: "Chargement",
        close: "Fermer",
        nav: {
            label: "Navigation principale",
            features: "Fonctionnalités",
            howItWorks: "Fonctionnement",
            openSource: "Code source ouvert",
            docs: "Docs",
            api: "API",
            github: "GitHub",
            openMenu: "Ouvrir le menu",
            closeMenu: "Fermer le menu",
        },
        auth: {
            signIn: "Se connecter",
            createAccount: "Créer un compte",
            dashboard: "Tableau de bord",
            logOut: "Se déconnecter",
        },
        language: {
            label: "Langue",
        },
        footer: {
            label: "Pied de page",
            docs: "Documentation",
            api: "Référence de l'API",
            privacyPolicy: "Politique de confidentialité",
            sourceCode: "Code source",
            repositories: "Dépôts GitHub",
            pushServer: "Serveur push",
            androidApp: "Application Android",
            website: "Site web",
            license: "Sous licence",
        },
        notices: {
            registered: "Votre compte a été créé. Vous pouvez maintenant vous connecter.",
            signedOut: "Vous avez été déconnecté.",
            sessionExpired: "Votre session a expiré. Veuillez vous reconnecter.",
            accountDeleted: "Votre compte a été supprimé.",
        },
        alerts: {
            error: "Erreur",
            success: "Succès",
            warning: "Avertissement",
            info: "Information",
        },
    },
);
