// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineStrings } from "../../i18n";

/**
 * @brief One table of a section. An empty rows list means the section has no table.
 */
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- alias keeps the implicit index signature defineStrings needs
type TableText = {
    readonly caption: string;
    readonly head: readonly string[];
    readonly rows: readonly (readonly string[])[];
};

/**
 * @brief One numbered section. Text may hold links written as [label](key), see PrivacyPolicyPage.
 */
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- alias keeps the implicit index signature defineStrings needs
type SectionText = {
    readonly id: string;
    readonly title: string;
    readonly intro: readonly string[];
    readonly items: readonly string[];
    readonly table: TableText;
    readonly after: readonly string[];
};

const NO_TABLE: TableText = { caption: "", head: [], rows: [] };

/**
 * @brief Builds a section with empty parts left out.
 */
function section(id: string, title: string, parts: Partial<Omit<SectionText, "id" | "title">>): SectionText
{
    return {
        id,
        title,
        intro: parts.intro ?? [],
        items: parts.items ?? [],
        table: parts.table ?? NO_TABLE,
        after: parts.after ?? [],
    };
}

/** @brief Text of the privacy policy page. */
export const strings = defineStrings(
    {
        title: "Privacy policy | QuikPush",
        description: "How QuikPush handles your personal data: what we keep, why, for how long, and your rights.",
        heading: "Privacy policy",
        effective: "Effective date: 2026-12-31",
        updated: "Last updated: 2026-12-31",
        summaryTitle: "In short",
        summary: [
            "We keep only the data listed in this policy, and nothing else.",
            "We never sell, rent or share your data for advertising. There is no tracking and no analytics. We use your browser's local storage, not cookies, and only for what the website needs to work, such as keeping you signed in.",
            "No personally targeted or behavioural marketing, no profiling and no automated decisions about people.",
            "Marketing emails are off by default. You only get them if you opt in.",
            "Account data is hosted in Quebec. Google, Apple, Mozilla or Microsoft delivers your notifications. Cloudflare carries the traffic to our website and API.",
            "You can delete your account yourself, at any time, from the dashboard. It is permanent.",
            "You must be at least 16 years old.",
        ],
        tocLabel: "Contents",
        sections: [
            section("responsible", "Who is responsible", {
                intro: [
                    "This policy explains how QuikPush handles your personal data when you use the QuikPush website, service and app.",
                    "The person responsible is the Privacy Officer, QuikPush. You can reach them at [privacy@quikpu.sh](mail).",
                    "QuikPush is operated from Quebec, Canada. The laws of Quebec and Canada apply: Quebec's Act respecting the protection of personal information in the private sector, and the Personal Information Protection and Electronic Documents Act (PIPEDA) where it applies.",
                ],
            }),
            section("data", "The personal data we handle", {
                intro: ["This is the complete list of the personal data QuikPush handles, why we need each item and how long we keep it."],
                table: {
                    caption: "Personal data, purpose and retention",
                    head: ["Data", "Why we need it", "How long we keep it"],
                    rows: [
                        ["Username", "To identify your account and sign you in.", "Until you delete your account."],
                        ["Email address", "To send account and security messages and notices of changes to this policy, and marketing emails only if you opt in.", "Until you delete your account."],
                        ["Password", "To check that it is you when you sign in. It is stored only as a hash, never in a readable form.", "Until you delete your account."],
                        ["Account identifier and times", "A random identifier (a UUID) that designates your account, with the times the account was created and updated.", "Until you delete your account."],
                        ["Sessions", "To keep you signed in. A session has a token, a creation time and an expiry time.", "Up to 30 days per session, and they are deleted with your account."],
                        ["Access tokens", "To let you create tokens for your own applications and scripts. For each token you create, we keep a hash of the token, its name, the description you give it, its permissions, and the times it was created, expires and was last used.", "Until you delete the token or your account. An expired token stays in your list until then."],
                        ["Registered devices", "To send your notifications to your devices. For each device the app registers, we keep its name, its push token, its platform and the time it last registered. For each browser you subscribe on the website, we keep a random identifier in place of the push token, its name (the browser, the operating system and the start of the identifier), the browser as its platform, the time it last registered, and its push subscription: the address its push service gave it and its keys.", "Until you unsubscribe the browser on the website. A device that has not registered again for 30 days is no longer sent to. Its entry is removed at the next message to your account, or when the account is deleted."],
                        ["Notification contents", "To deliver the notification to your devices. We pass them on to do so.", "Not stored in our database. Received messages are kept on your device."],
                        ["Server logs", "To check that delivery works and to find errors. They hold your account identifier, a hash of the device token, delivery counts and error details.", "At most 30 days."],
                        ["IP addresses", "They are used to carry connections, including by Cloudflare.", "Not written to our logs."],
                        ["Emails you send to the privacy address", "To answer you.", "As long as needed to answer."],
                    ],
                },
                after: ["We do not collect personal data from third parties, data brokers or purchased lists."],
            }),
            section("browser", "Data stored in your browser", {
                intro: ["When you use the website, it stores the following in your browser. It stays on your device, except your session token and the identifier and name of your browser, which are sent to our API when it needs them."],
                table: {
                    caption: "Browser storage used by the website",
                    head: ["Key", "Kind", "Contents", "Why", "How long"],
                    rows: [
                        ["quikpush.session", "localStorage", "Your username, your session token and the time you signed in.", "To keep you signed in.", "Up to 30 days, or until it is removed."],
                        ["quikpush.language", "localStorage", "The language you chose.", "To show the website in your language.", "Until you clear your browser data."],
                        ["quikpush.device", "localStorage", "A random identifier for this browser, its name and the kind of browser.", "To register this browser as one of your devices when you subscribe it to notifications.", "Until you clear your browser data."],
                        ["quikpush.webpush", "localStorage", "The identifier of each account that subscribed this browser to notifications, and the time it was last registered.", "To show if this browser is subscribed, and to register it again at most once an hour.", "Until you unsubscribe, the website finds that notifications are no longer allowed, or you clear your browser data."],
                        ["quikpush.notice", "sessionStorage", "A one-time message, for example after signing out.", "To show that message on the next page.", "Removed as soon as it is shown."],
                    ],
                },
                after: [
                    "If you subscribe to notifications, your browser also keeps a push subscription and a small script (a service worker) that shows them. To create the subscription, your browser contacts the push service of its maker.",
                    "QuikPush sets no cookies and has no analytics, advertising or tracking.",
                    "Cloudflare, which sits in front of the website and the API, may set strictly necessary security cookies.",
                ],
            }),
            section("use", "How we use your data", {
                intro: ["We use your data only to provide the service, for the reasons given in the list above."],
                items: [
                    "We never sell it, rent it or share it for advertising.",
                    "We do not use personally targeted or behavioural marketing. We do not profile people and we make no automated decisions about people.",
                    "Marketing emails are off by default and are sent only to people who opt in. They are only about QuikPush, are sent by QuikPush, are not targeted using your personal data, and each one has an unsubscribe link. You can also opt out by writing to [privacy@quikpu.sh](mail).",
                    "We use your data for no other non-critical purpose.",
                ],
            }),
            section("providers", "Service providers", {
                intro: ["We share data with exactly five service providers, and only to deliver the service."],
                table: {
                    caption: "Service providers",
                    head: ["Provider", "What it does for us", "Data it handles"],
                    rows: [
                        ["Google (Firebase Cloud Messaging)", "Delivers notifications to Android devices. Also to browsers that use its push service, such as Chrome.", "Push token and notification contents. For browsers: the push subscription address and the notification contents."],
                        ["Apple (Apple Push Notification service)", "Delivers notifications to iOS devices and to Safari.", "The same data as Google."],
                        ["Mozilla (Mozilla Push Service)", "Delivers notifications to Firefox.", "Push subscription address and notification contents."],
                        ["Microsoft (Windows Push Notification Services)", "Delivers notifications to Edge.", "Push subscription address and notification contents."],
                        ["Cloudflare", "DNS and protection in front of the website and the API. It carries the traffic.", "Traffic to the website and the API, including IP addresses. See below for what it can read."],
                    ],
                },
                after: [
                    "QuikPush, Google, Apple, Mozilla, Microsoft and Cloudflare can technically read the notification contents they carry. They also see what is needed to deliver them: the push token or the push subscription address (Google, Apple, Mozilla and Microsoft), the recipient account (QuikPush and Cloudflare), and the time and size of each notification.",
                    "To be honest about the rest: Cloudflare also carries the other traffic to the website and the API, and it can technically read that traffic. This includes the username, email address and password you send when you sign in or register, your session tokens, and your access tokens when you create them.",
                ],
            }),
            section("location", "Where your data is", {
                intro: [
                    "Account data is hosted in Quebec.",
                    "Google, Apple, Mozilla, Microsoft and Cloudflare may process data outside Quebec and Canada.",
                ],
            }),
            section("deletion", "Deleting your account", {
                intro: ["You can delete your account at any time, by yourself, from the [dashboard](dashboard). Deletion is permanent."],
                items: [
                    "Your account, your sessions, your access tokens and your registered devices are deleted right away.",
                    "Backups and logs are gone within 30 days.",
                ],
            }),
            section("authorities", "Requests from authorities", {
                intro: [
                    "We give data to authorities only when a court order or subpoena legally requires it, and only what is required.",
                ],
            }),
            section("security", "Security", {
                intro: ["These are the security practices we follow:"],
                items: [
                    "Data is sent over HTTPS.",
                    "Passwords are stored only as hashes.",
                    "The website sends a strict Content-Security-Policy.",
                    "IP addresses are not written to our logs.",
                    "The source code is public, so anyone can inspect it, at [github.com/quikpush](github).",
                ],
                after: ["The code has not had an independent security audit."],
            }),
            section("breaches", "Data breaches", {
                intro: ["If a breach affects your personal data, we tell you by email within 72 hours of becoming aware of it. We also tell the authorities as the law requires."],
            }),
            section("rights", "Your rights", {
                intro: ["You have the right to:"],
                items: [
                    "access your personal data;",
                    "have it corrected;",
                    "have it deleted;",
                    "receive a portable copy of it;",
                    "withdraw your consent.",
                ],
                after: [
                    "For any of this, or for a question or complaint, write to the Privacy Officer at [privacy@quikpu.sh](mail). We answer within 30 days.",
                    "You can also complain to the [Commission d'accès à l'information du Québec](cai) or to the [Office of the Privacy Commissioner of Canada](opc).",
                ],
            }),
            section("age", "Minimum age", {
                intro: ["You must be at least 16 years old to use QuikPush."],
            }),
            section("changes", "Changes to this policy", {
                intro: [
                    "We email users before a meaningful change takes effect.",
                    "All versions of this policy are public in the [GitHub history](history).",
                ],
            }),
            section("changelog", "Changelog", {
                table: {
                    caption: "Changes to this policy",
                    head: ["Date", "Change"],
                    rows: [
                        ["2026-12-31", "Added notifications in browsers: the data we keep for a subscribed browser, what the website stores in it, and Mozilla and Microsoft as service providers."],
                        ["2026-12-26", "Removed the statements that notifications are end-to-end encrypted and that devices have a public key. The policy now says that QuikPush and its providers can technically read notification contents."],
                        ["2026-12-26", "Added access tokens, which you can create in the dashboard, and the name of each registered device to the data we handle."],
                        ["2026-12-18", "First version."],
                    ],
                },
            }),
        ],
    },
    {
        title: "Politique de confidentialité | QuikPush",
        description: "Comment QuikPush traite vos renseignements personnels : ce que nous conservons, pourquoi, pendant combien de temps, et vos droits.",
        heading: "Politique de confidentialité",
        effective: "Date d'entrée en vigueur : 2026-12-31",
        updated: "Dernière mise à jour : 2026-12-31",
        summaryTitle: "En bref",
        summary: [
            "Nous ne conservons que les données énumérées dans cette politique, et rien d'autre.",
            "Nous ne vendons ni ne louons vos données, et nous ne les partageons jamais à des fins publicitaires. Il n'y a ni pistage ni analyse d'audience. Nous utilisons le stockage local de votre navigateur, et non des témoins (cookies), uniquement pour ce qui est nécessaire au fonctionnement du site web, comme vous garder connecté.",
            "Aucun marketing ciblé personnellement ou comportemental, aucun profilage et aucune décision automatisée au sujet des personnes.",
            "Les courriels de marketing sont désactivés par défaut. Vous ne les recevez que si vous y consentez.",
            "Les données de compte sont hébergées au Québec. Google, Apple, Mozilla ou Microsoft livre vos notifications. Cloudflare achemine le trafic vers notre site web et notre API.",
            "Vous pouvez supprimer votre compte vous-même, en tout temps, depuis le tableau de bord. La suppression est définitive.",
            "Vous devez avoir au moins 16 ans.",
        ],
        tocLabel: "Table des matières",
        sections: [
            section("responsible", "Responsable", {
                intro: [
                    "Cette politique explique comment QuikPush traite vos renseignements personnels lorsque vous utilisez le site web, le service et l'application QuikPush.",
                    "La personne responsable est le responsable de la protection des renseignements personnels (Privacy Officer), QuikPush. Vous pouvez le joindre à [privacy@quikpu.sh](mail).",
                    "QuikPush est exploité depuis le Québec, au Canada. Les lois du Québec et du Canada s'appliquent : la Loi sur la protection des renseignements personnels dans le secteur privé du Québec, et la Loi sur la protection des renseignements personnels et les documents électroniques (LPRPDE) lorsqu'elle s'applique.",
                ],
            }),
            section("data", "Les renseignements personnels que nous traitons", {
                intro: ["Voici la liste complète des renseignements personnels que traite QuikPush, la raison pour laquelle nous avons besoin de chacun et la durée pendant laquelle nous le conservons."],
                table: {
                    caption: "Renseignements personnels, raison et durée de conservation",
                    head: ["Donnée", "Pourquoi nous en avons besoin", "Durée de conservation"],
                    rows: [
                        ["Nom d'utilisateur", "Pour identifier votre compte et vous connecter.", "Jusqu'à la suppression de votre compte."],
                        ["Adresse courriel", "Pour envoyer les messages liés au compte et à la sécurité ainsi que les avis de changement de cette politique, et des courriels de marketing seulement si vous y consentez.", "Jusqu'à la suppression de votre compte."],
                        ["Mot de passe", "Pour vérifier qu'il s'agit bien de vous lors de la connexion. Il est conservé uniquement sous forme d'empreinte (hash), jamais sous une forme lisible.", "Jusqu'à la suppression de votre compte."],
                        ["Identifiant du compte et dates", "Un identifiant aléatoire (un UUID) qui désigne votre compte, avec les dates de création et de mise à jour du compte.", "Jusqu'à la suppression de votre compte."],
                        ["Sessions", "Pour vous garder connecté. Une session comporte un jeton, une date de création et une date d'expiration.", "Jusqu'à 30 jours par session, et elles sont supprimées avec votre compte."],
                        ["Jetons d'accès", "Pour vous permettre de créer des jetons pour vos propres applications et scripts. Pour chaque jeton que vous créez, nous conservons une empreinte du jeton, son nom, la description que vous lui donnez, ses droits d'accès, ainsi que ses dates de création, d'expiration et de dernière utilisation.", "Jusqu'à ce que vous supprimiez le jeton ou votre compte. D'ici là, un jeton expiré reste dans votre liste."],
                        ["Appareils enregistrés", "Pour envoyer vos notifications à vos appareils. Pour chaque appareil que l'application enregistre, nous conservons son nom, son jeton push, sa plateforme et la date de son dernier enregistrement. Pour chaque navigateur que vous abonnez sur le site web, nous conservons un identifiant aléatoire au lieu du jeton push, son nom (le navigateur, le système d'exploitation et le début de l'identifiant), le navigateur comme plateforme, la date de son dernier enregistrement et son abonnement push : l'adresse que son service push lui a donnée et ses clés.", "Jusqu'à ce que vous désabonniez le navigateur sur le site web. Un appareil qui ne s'est pas enregistré de nouveau depuis 30 jours ne reçoit plus d'envois. Son entrée est supprimée lors du prochain message adressé à votre compte, ou lors de la suppression du compte."],
                        ["Contenu des notifications", "Pour livrer la notification à vos appareils. Nous le transmettons à cette fin.", "Non conservé dans notre base de données. Les messages reçus sont conservés sur votre appareil."],
                        ["Journaux du serveur", "Pour vérifier que la livraison fonctionne et pour repérer les erreurs. Ils contiennent l'identifiant de votre compte, une empreinte du jeton de l'appareil, des compteurs de livraison et le détail des erreurs.", "30 jours au maximum."],
                        ["Adresses IP", "Elles servent à acheminer les connexions, y compris par Cloudflare.", "Non inscrites dans nos journaux."],
                        ["Courriels que vous envoyez à l'adresse de confidentialité", "Pour vous répondre.", "Aussi longtemps que nécessaire pour répondre."],
                    ],
                },
                after: ["Nous ne recueillons aucun renseignement personnel auprès de tiers, de courtiers en données ou de listes achetées."],
            }),
            section("browser", "Données stockées dans votre navigateur", {
                intro: ["Lorsque vous utilisez le site web, il stocke les éléments suivants dans votre navigateur. Ils restent sur votre appareil, sauf votre jeton de session ainsi que l'identifiant et le nom de votre navigateur, qui sont envoyés à notre API lorsqu'elle en a besoin."],
                table: {
                    caption: "Stockage du navigateur utilisé par le site web",
                    head: ["Clé", "Type", "Contenu", "Pourquoi", "Durée"],
                    rows: [
                        ["quikpush.session", "localStorage", "Votre nom d'utilisateur, votre jeton de session et l'heure de votre connexion.", "Pour vous garder connecté.", "Jusqu'à 30 jours, ou jusqu'à ce qu'il soit supprimé."],
                        ["quikpush.language", "localStorage", "La langue que vous avez choisie.", "Pour afficher le site web dans votre langue.", "Jusqu'à ce que vous effaciez les données de votre navigateur."],
                        ["quikpush.device", "localStorage", "Un identifiant aléatoire pour ce navigateur, son nom et le type de navigateur.", "Pour enregistrer ce navigateur parmi vos appareils lorsque vous l'abonnez aux notifications.", "Jusqu'à ce que vous effaciez les données de votre navigateur."],
                        ["quikpush.webpush", "localStorage", "L'identifiant de chaque compte qui a abonné ce navigateur aux notifications, et l'heure de son dernier enregistrement.", "Pour indiquer si ce navigateur est abonné, et pour l'enregistrer de nouveau au plus une fois par heure.", "Jusqu'à ce que vous vous désabonniez, que le site web constate que les notifications ne sont plus autorisées ou que vous effaciez les données de votre navigateur."],
                        ["quikpush.notice", "sessionStorage", "Un message unique, par exemple après une déconnexion.", "Pour afficher ce message sur la page suivante.", "Supprimé dès qu'il est affiché."],
                    ],
                },
                after: [
                    "Si vous vous abonnez aux notifications, votre navigateur conserve aussi un abonnement push et un petit script (un service worker) qui les affiche. Pour créer l'abonnement, votre navigateur communique avec le service push de son éditeur.",
                    "QuikPush ne dépose aucun témoin (cookie) et n'utilise ni analyse d'audience, ni publicité, ni pistage.",
                    "Cloudflare, qui se trouve devant le site web et l'API, peut déposer des témoins de sécurité strictement nécessaires.",
                ],
            }),
            section("use", "Comment nous utilisons vos données", {
                intro: ["Nous utilisons vos données uniquement pour fournir le service, pour les raisons indiquées dans la liste ci-dessus."],
                items: [
                    "Nous ne les vendons jamais, ne les louons jamais et ne les partageons jamais à des fins publicitaires.",
                    "Nous n'utilisons aucun marketing ciblé personnellement ou comportemental. Nous ne faisons pas de profilage et ne prenons aucune décision automatisée au sujet des personnes.",
                    "Les courriels de marketing sont désactivés par défaut et ne sont envoyés qu'aux personnes qui y consentent. Ils portent uniquement sur QuikPush, sont envoyés par QuikPush, ne sont pas ciblés à partir de vos renseignements personnels, et chacun contient un lien de désabonnement. Vous pouvez aussi vous désabonner en écrivant à [privacy@quikpu.sh](mail).",
                    "Nous n'utilisons vos données à aucune autre fin non essentielle.",
                ],
            }),
            section("providers", "Fournisseurs de services", {
                intro: ["Nous partageons des données avec exactement cinq fournisseurs de services, et uniquement pour fournir le service."],
                table: {
                    caption: "Fournisseurs de services",
                    head: ["Fournisseur", "Ce qu'il fait pour nous", "Données traitées"],
                    rows: [
                        ["Google (Firebase Cloud Messaging)", "Livre les notifications aux appareils Android. Les livre aussi aux navigateurs qui utilisent son service push, comme Chrome.", "Jeton push et contenu des notifications. Pour les navigateurs : l'adresse de l'abonnement push et le contenu des notifications."],
                        ["Apple (Apple Push Notification service)", "Livre les notifications aux appareils iOS et à Safari.", "Les mêmes données que Google."],
                        ["Mozilla (Mozilla Push Service)", "Livre les notifications à Firefox.", "Adresse de l'abonnement push et contenu des notifications."],
                        ["Microsoft (Windows Push Notification Services)", "Livre les notifications à Edge.", "Adresse de l'abonnement push et contenu des notifications."],
                        ["Cloudflare", "DNS et protection devant le site web et l'API. Il achemine le trafic.", "Le trafic vers le site web et l'API, y compris les adresses IP. Voir ci-dessous ce qu'il peut lire."],
                    ],
                },
                after: [
                    "QuikPush, Google, Apple, Mozilla, Microsoft et Cloudflare peuvent techniquement lire le contenu des notifications qu'ils acheminent. Ils voient aussi ce qui est nécessaire à la livraison : le jeton push ou l'adresse de l'abonnement push (Google, Apple, Mozilla et Microsoft), le compte destinataire (QuikPush et Cloudflare), ainsi que l'heure et la taille de chaque notification.",
                    "Soyons honnêtes pour le reste : Cloudflare achemine aussi le reste du trafic vers le site web et l'API, et peut techniquement le lire. Cela comprend le nom d'utilisateur, l'adresse courriel et le mot de passe que vous envoyez lorsque vous vous connectez ou créez un compte, vos jetons de session, ainsi que vos jetons d'accès lorsque vous les créez.",
                ],
            }),
            section("location", "Où se trouvent vos données", {
                intro: [
                    "Les données de compte sont hébergées au Québec.",
                    "Google, Apple, Mozilla, Microsoft et Cloudflare peuvent traiter des données à l'extérieur du Québec et du Canada.",
                ],
            }),
            section("deletion", "Supprimer votre compte", {
                intro: ["Vous pouvez supprimer votre compte en tout temps, vous-même, depuis le [tableau de bord](dashboard). La suppression est définitive."],
                items: [
                    "Votre compte, vos sessions, vos jetons d'accès et vos appareils enregistrés sont supprimés immédiatement.",
                    "Les copies de sauvegarde et les journaux disparaissent dans un délai de 30 jours.",
                ],
            }),
            section("authorities", "Demandes des autorités", {
                intro: [
                    "Nous ne communiquons des données aux autorités que lorsqu'une ordonnance d'un tribunal ou une assignation l'exige légalement, et seulement ce qui est exigé.",
                ],
            }),
            section("security", "Sécurité", {
                intro: ["Voici les pratiques de sécurité que nous suivons :"],
                items: [
                    "Les données circulent par HTTPS.",
                    "Les mots de passe sont conservés uniquement sous forme d'empreintes (hash).",
                    "Le site web envoie une politique de sécurité du contenu (Content-Security-Policy) stricte.",
                    "Les adresses IP ne sont pas inscrites dans nos journaux.",
                    "Le code source est public, de sorte que chacun peut l'examiner, à [github.com/quikpush](github).",
                ],
                after: ["Le code n'a pas fait l'objet d'un audit de sécurité indépendant."],
            }),
            section("breaches", "Incidents de confidentialité", {
                intro: ["Si un incident touche vos renseignements personnels, nous vous en informons par courriel dans les 72 heures suivant le moment où nous en prenons connaissance. Nous en informons aussi les autorités comme la loi l'exige."],
            }),
            section("rights", "Vos droits", {
                intro: ["Vous avez le droit :"],
                items: [
                    "d'accéder à vos renseignements personnels;",
                    "de les faire corriger;",
                    "de les faire supprimer;",
                    "d'en recevoir une copie portable;",
                    "de retirer votre consentement.",
                ],
                after: [
                    "Pour tout cela, ou pour une question ou une plainte, écrivez au responsable de la protection des renseignements personnels à [privacy@quikpu.sh](mail). Nous répondons dans un délai de 30 jours.",
                    "Vous pouvez aussi porter plainte auprès de la [Commission d'accès à l'information du Québec](cai) ou du [Commissariat à la protection de la vie privée du Canada](opc).",
                ],
            }),
            section("age", "Âge minimum", {
                intro: ["Vous devez avoir au moins 16 ans pour utiliser QuikPush."],
            }),
            section("changes", "Modifications de cette politique", {
                intro: [
                    "Nous envoyons un courriel aux utilisateurs avant l'entrée en vigueur de toute modification importante.",
                    "Toutes les versions de cette politique sont publiques dans l'[historique GitHub](history).",
                ],
            }),
            section("changelog", "Historique des modifications", {
                table: {
                    caption: "Modifications de cette politique",
                    head: ["Date", "Modification"],
                    rows: [
                        ["2026-12-31", "Ajout des notifications dans les navigateurs : les données que nous conservons pour un navigateur abonné, ce que le site web y stocke, et Mozilla et Microsoft comme fournisseurs de services."],
                        ["2026-12-26", "Retrait des énoncés selon lesquels les notifications sont chiffrées de bout en bout et les appareils ont une clé publique. La politique précise maintenant que QuikPush et ses fournisseurs peuvent techniquement lire le contenu des notifications."],
                        ["2026-12-26", "Ajout, aux données que nous traitons, des jetons d'accès, que vous pouvez créer dans le tableau de bord, et du nom de chaque appareil enregistré."],
                        ["2026-12-18", "Première version."],
                    ],
                },
            }),
        ],
    },
);
