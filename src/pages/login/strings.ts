// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "../../i18n";

/** @brief Text of the Login page. */
export const strings = defineStrings(
    {
        title: "Sign in | QuikPush",
        description: "Sign in to your QuikPush account.",
        headline: "Welcome back",
        intro: "Sign in to manage your QuikPush account.",
        cardTitle: "Sign in",
        cardText: "Use the username and password of your account.",
        username: "Username",
        password: "Password",
        submit: "Sign in",
        submitting: "Signing in...",
        noAccount: "No account yet?",
        createAccount: "Create an account",
        errors: {
            usernameRequired: "Enter your username.",
            passwordRequired: "Enter your password.",
            invalidCredentials: "Wrong username or password.",
            rejected: "The sign in was refused. Check what you entered and try again.",
            storageBlocked: "Your browser blocks storage for this site, so the session cannot be kept. Allow site data for quikpu.sh and try again.",
        },
    },
    {
        title: "Se connecter | QuikPush",
        description: "Connectez-vous à votre compte QuikPush.",
        headline: "Content de vous revoir",
        intro: "Connectez-vous pour gérer votre compte QuikPush.",
        cardTitle: "Se connecter",
        cardText: "Utilisez le nom d'utilisateur et le mot de passe de votre compte.",
        username: "Nom d'utilisateur",
        password: "Mot de passe",
        submit: "Se connecter",
        submitting: "Connexion en cours...",
        noAccount: "Pas encore de compte?",
        createAccount: "Créer un compte",
        errors: {
            usernameRequired: "Entrez votre nom d'utilisateur.",
            passwordRequired: "Entrez votre mot de passe.",
            invalidCredentials: "Nom d'utilisateur ou mot de passe incorrect.",
            rejected: "La connexion a été refusée. Vérifiez ce que vous avez saisi et réessayez.",
            storageBlocked: "Votre navigateur bloque le stockage pour ce site, la session ne peut donc pas être conservée. Autorisez les données du site pour quikpu.sh et réessayez.",
        },
    },
);
