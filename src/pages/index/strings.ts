// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "../../i18n";

/** @brief Text of the landing page. */
export const strings = defineStrings(
    {
        title: "QuikPush | Push notifications with one HTTP call",
        description: "QuikPush is an open source push notification service with end-to-end encryption. Send an encrypted message from your backend with one HTTP call and get it as a notification on your Android phone.",
        hero: {
            badge: "Early development",
            titleLine1: "Push notifications",
            titleLine2: "with a single HTTP call.",
            subtitle: "Send a message from any backend and get it as a notification in the QuikPush Android app. End-to-end encrypted, open source and self-hostable.",
            createAccount: "Create account",
            viewOnGithub: "View on GitHub",
            phoneCaption: "Example notifications, for illustration.",
            phoneTime: "now",
            markRead: "Mark read",
            notifications: [
                { channel: "deploys", time: "now", title: "Deploy finished", body: "Version 1.4.2 is live." },
                { channel: "servers", time: "2 min", title: "Disk almost full", body: "/var is at 91%" },
                { channel: "alerts", time: "5 min", title: "Database unreachable", body: "Urgent. Repeats until you mark it read." },
            ],
        },
        code: {
            heading: "Send a push in one request",
            intro: "Your backend encrypts the data, then calls the push server with the API key and the user id. Pick your language.",
            tabsLabel: "Code sample language",
            copy: "Copy",
            copied: "Copied",
            copyFailed: "Copy failed",
            copyLabel: "Copy the code sample",
            apiReference: "See the full API reference",
            placeholders: "Replace <user-uuid> and <session-token> with your own values. In the samples, encrypt() stands for the end-to-end encryption step. It is a placeholder and is not available yet.",
            dataNote: "The whole data object is encrypted before it is sent. Every value in data is a string, and what you send in data may hold up to 4096 bytes in all after encryption. After decrypting, the Android app reads title, message, priority and channel.",
            responseLabel: "On success the server answers",
            responseStatus: "202",
        },
        how: {
            heading: "How it works",
            steps: [
                {
                    title: "Your backend",
                    body: "Your code encrypts the message, then sends one HTTP request with an API key to the push server, for the user you want to notify.",
                },
                {
                    title: "QuikPush",
                    body: "The push server accepts the encrypted message and delivers it through Firebase Cloud Messaging to every device registered for that user. It cannot read the message.",
                },
                {
                    title: "Your devices",
                    body: "The Android app decrypts the message, shows it as a notification and keeps it in a searchable list.",
                },
            ],
        },
        features: {
            heading: "Features",
            intro: "What the Android app does today.",
            statusTitle: "Android works now. iOS is not there yet.",
            statusBody: "Pushes are delivered to Android devices. iOS devices can register, but they are not sent to yet. QuikPush is in early development and the API may still change.",
            items: [
                {
                    title: "End-to-end encryption",
                    body: "Your backend encrypts the whole data object, and only your devices can decrypt it: QuikPush, Google, Apple and Cloudflare cannot read it. It is on by default, and the app refuses notifications that are not encrypted.",
                },
                {
                    title: "Channels",
                    body: "Group messages by channel, such as deploys or servers, and filter the list by channel.",
                },
                {
                    title: "Five priorities",
                    body: "Set a priority from 1 (min) to 5 (urgent), or use the names min, low, default, high and urgent. Each channel gets one Android notification channel per priority, so sounds and importance can be tuned in the system settings.",
                },
                {
                    title: "Urgent alerts",
                    body: "Urgent messages alert again until you acknowledge them. By default they repeat every 5 minutes for up to an hour, and you can change both with retry and expire.",
                },
                {
                    title: "Markdown",
                    body: "Message bodies support basic Markdown: bold, italic, code, links, headings, lists and quotes.",
                },
                {
                    title: "Searchable list",
                    body: "Every message stays in a list you can search, with unread state, swipe to delete with undo, and multi-select to mark read, share or delete.",
                },
                {
                    title: "Mute and snooze",
                    body: "Mute or snooze a single channel without touching the others.",
                },
                {
                    title: "Quiet hours",
                    body: "Set quiet hours, and have old messages deleted automatically after the number of days you choose.",
                },
                {
                    title: "Notification actions",
                    body: "Mark a message read, open its link or copy it straight from the notification. Add url and url_title to a message to attach a link.",
                },
            ],
        },
        openSource: {
            heading: "Open source",
            intro: "QuikPush is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0-only), with an additional attribution term in the NOTICE file of each repository.",
            licenseLink: "Read the AGPL-3.0",
            selfHostTitle: "Self-host the push server",
            selfHostBody: "The push server is published as a Docker image, quikpush/push-server. You need a Postgres database, a Firebase service account, an HTTP endpoint that checks your session tokens, and a reverse proxy for TLS. The mounted folder holds server.toml and the private key.",
            commandLabel: "Run the image",
            command: "docker run --rm -p 127.0.0.1:8080:8080 -v ./quikpush:/etc/quikpush:ro quikpush/push-server:latest",
            reposTitle: "Repositories",
            repos: {
                pushServer: { name: "push-server", description: "The push server, in C++." },
                androidApp: { name: "android-app", description: "The Android app." },
                web: { name: "web", description: "This website." },
            },
        },
    },
    {
        title: "QuikPush | Des notifications push en un seul appel HTTP",
        description: "QuikPush est un service de notifications push à code source ouvert, avec chiffrement de bout en bout. Envoyez un message chiffré depuis votre serveur avec un seul appel HTTP et recevez-le comme notification sur votre téléphone Android.",
        hero: {
            badge: "En début de développement",
            titleLine1: "Des notifications push",
            titleLine2: "en un seul appel HTTP.",
            subtitle: "Envoyez un message depuis n'importe quel serveur et recevez-le comme notification dans l'application Android QuikPush. Chiffrement de bout en bout, code source ouvert et auto-hébergeable.",
            createAccount: "Créer un compte",
            viewOnGithub: "Voir sur GitHub",
            phoneCaption: "Exemples de notifications, à titre d'illustration.",
            phoneTime: "maintenant",
            markRead: "Marquer comme lu",
            notifications: [
                { channel: "deploys", time: "maintenant", title: "Déploiement terminé", body: "La version 1.4.2 est en ligne." },
                { channel: "servers", time: "2 min", title: "Disque presque plein", body: "/var est à 91\u00a0%" },
                { channel: "alerts", time: "5 min", title: "Base de données inaccessible", body: "Urgent. Se répète jusqu'à ce que vous la marquiez comme lue." },
            ],
        },
        code: {
            heading: "Envoyez une notification en une requête",
            intro: "Votre serveur chiffre les données, puis appelle le serveur de notifications avec la clé d'API et l'identifiant de l'utilisateur. Choisissez votre langage.",
            tabsLabel: "Langage de l'exemple de code",
            copy: "Copier",
            copied: "Copié",
            copyFailed: "Échec de la copie",
            copyLabel: "Copier l'exemple de code",
            apiReference: "Consulter la référence complète de l'API",
            placeholders: "Remplacez <user-uuid> et <session-token> par vos propres valeurs. Dans les exemples, encrypt() représente l'étape de chiffrement de bout en bout. C'est un substitut, qui n'est pas encore disponible.",
            dataNote: "L'objet data au complet est chiffré avant son envoi. Chaque valeur de data est une chaîne de caractères, et ce que vous envoyez dans data peut contenir 4096 octets au total après le chiffrement. Une fois le message déchiffré, l'application Android lit title, message, priority et channel.",
            responseLabel: "En cas de succès, le serveur répond",
            responseStatus: "202",
        },
        how: {
            heading: "Comment ça fonctionne",
            steps: [
                {
                    title: "Votre serveur",
                    body: "Votre code chiffre le message, puis envoie une requête HTTP avec une clé d'API au serveur de notifications, pour l'utilisateur à avertir.",
                },
                {
                    title: "QuikPush",
                    body: "Le serveur accepte le message chiffré et le transmet par Firebase Cloud Messaging à chaque appareil enregistré pour cet utilisateur. Il ne peut pas lire le message.",
                },
                {
                    title: "Vos appareils",
                    body: "L'application Android déchiffre le message, l'affiche comme notification et le conserve dans une liste où l'on peut faire des recherches.",
                },
            ],
        },
        features: {
            heading: "Fonctionnalités",
            intro: "Ce que fait l'application Android aujourd'hui.",
            statusTitle: "Android fonctionne déjà. Pas encore iOS.",
            statusBody: "Les notifications sont livrées aux appareils Android. Les appareils iOS peuvent s'enregistrer, mais aucune notification ne leur est envoyée pour l'instant. QuikPush est en début de développement et l'API peut encore changer.",
            items: [
                {
                    title: "Chiffrement de bout en bout",
                    body: "Votre serveur chiffre l'objet data au complet, et seuls vos appareils peuvent le déchiffrer : QuikPush, Google, Apple et Cloudflare ne peuvent pas le lire. Le chiffrement est activé par défaut, et l'application refuse les notifications qui ne sont pas chiffrées.",
                },
                {
                    title: "Canaux",
                    body: "Regroupez les messages par canal, par exemple deploys ou servers, et filtrez la liste par canal.",
                },
                {
                    title: "Cinq priorités",
                    body: "Choisissez une priorité de 1 (min) à 5 (urgent), ou utilisez les noms min, low, default, high et urgent. Chaque canal obtient un canal de notification Android par priorité, ce qui permet de régler les sons et l'importance dans les paramètres du système.",
                },
                {
                    title: "Alertes urgentes",
                    body: "Les messages urgents sonnent de nouveau jusqu'à ce que vous en accusiez réception. Par défaut, ils se répètent toutes les 5 minutes pendant une heure au plus, et vous pouvez modifier les deux avec retry et expire.",
                },
                {
                    title: "Markdown",
                    body: "Le corps des messages accepte le Markdown de base : gras, italique, code, liens, titres, listes et citations.",
                },
                {
                    title: "Liste avec recherche",
                    body: "Chaque message reste dans une liste où l'on peut faire des recherches, avec l'état non lu, le balayage pour supprimer avec annulation, et la sélection multiple pour marquer comme lu, partager ou supprimer.",
                },
                {
                    title: "Sourdine et mise en veille",
                    body: "Mettez un seul canal en sourdine ou en veille sans toucher aux autres.",
                },
                {
                    title: "Heures de silence",
                    body: "Définissez des heures de silence et faites supprimer automatiquement les anciens messages après le nombre de jours de votre choix.",
                },
                {
                    title: "Actions de notification",
                    body: "Marquez un message comme lu, ouvrez son lien ou copiez-le directement depuis la notification. Ajoutez url et url_title à un message pour y joindre un lien.",
                },
            ],
        },
        openSource: {
            heading: "Code source ouvert",
            intro: "QuikPush est distribué sous la licence publique générale GNU Affero v3.0 (AGPL-3.0-only), avec une clause d'attribution supplémentaire dans le fichier NOTICE de chaque dépôt.",
            licenseLink: "Lire l'AGPL-3.0",
            selfHostTitle: "Auto-hébergez le serveur de notifications",
            selfHostBody: "Le serveur est publié sous forme d'image Docker, quikpush/push-server. Il vous faut une base de données Postgres, un compte de service Firebase, un point d'accès HTTP qui vérifie vos jetons de session et un mandataire inverse pour le TLS. Le dossier monté contient server.toml et la clé privée.",
            commandLabel: "Lancer l'image",
            command: "docker run --rm -p 127.0.0.1:8080:8080 -v ./quikpush:/etc/quikpush:ro quikpush/push-server:latest",
            reposTitle: "Dépôts",
            repos: {
                pushServer: { name: "push-server", description: "Le serveur de notifications, en C++." },
                androidApp: { name: "android-app", description: "L'application Android." },
                web: { name: "web", description: "Ce site web." },
            },
        },
    },
);
