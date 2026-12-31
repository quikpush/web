// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/** @brief Root-absolute paths of every page. Always link and redirect through these. */
export const PAGE_PATHS = {
    index: "/index.html",
    login: "/login.html",
    register: "/register.html",
    dashboard: "/dashboard.html",
    api: "/api.html",
    docs: "/docs/index.html",
    error: "/error.html",
    privacyPolicy: "/privacy-policy.html",
} as const;

/** @brief The name of a page in PAGE_PATHS. */
export type PageName = keyof typeof PAGE_PATHS;

/** @brief One of the page paths. */
export type PagePath = (typeof PAGE_PATHS)[PageName];

/** @brief The site root, used by the logo and "back to home" links. */
export const HOME_PATH = "/";

/** @brief Anchors on the landing page, as root-absolute links. */
export const SECTION_LINKS = {
    features: "/#features",
    howItWorks: "/#how-it-works",
    openSource: "/#open-source",
} as const;

/** @brief Root-absolute paths of the documentation entries. Each one is an HTML file whose #root has the name in data-doc. */
export const DOC_PATHS = {
    apiCallLimits: "/docs/api-call-limits.html",
    uptimeKuma: "/docs/uptime-kuma.html",
} as const;

/** @brief The name of a documentation entry in DOC_PATHS. */
export type DocName = keyof typeof DOC_PATHS;

/** @brief External links. */
export const EXTERNAL_LINKS = {
    github: "https://github.com/quikpush",
    pushServer: "https://github.com/quikpush/push-server",
    androidApp: "https://github.com/quikpush/android-app",
    web: "https://github.com/quikpush/web",
    uptimeKumaMonitor: "https://uptimekuma.co/wiki/add-a-monitor-in-uptime-kuma/",
    license: "https://www.gnu.org/licenses/agpl-3.0.html",
} as const;

/** @brief Error codes error.html understands. Anything else shows the generic server error. */
export const ERROR_CODES = ["unavailable", "unexpected"] as const;

/** @brief A code error.html understands. */
export type ErrorCode = (typeof ERROR_CODES)[number];

/** @brief Pages error.html may offer a "Try again" link to. */
export const ERROR_SOURCES = ["login", "register", "dashboard", "index"] as const;

/** @brief A page error.html may link back to. */
export type ErrorSource = (typeof ERROR_SOURCES)[number];

/** @brief The page each error source retries. */
export const RETRY_PATHS: Readonly<Record<ErrorSource, PagePath>> = {
    login: PAGE_PATHS.login,
    register: PAGE_PATHS.register,
    dashboard: PAGE_PATHS.dashboard,
    index: PAGE_PATHS.index,
};

/** @brief Result of reading the query string of error.html. Unknown values become null. */
export interface ErrorParams
{
    readonly code: ErrorCode | null;
    readonly from: ErrorSource | null;
}

/**
 * @brief Tells whether a value is an allowed error code.
 * @param value Any value.
 */
export function isErrorCode(value: unknown): value is ErrorCode
{
    return typeof value === "string" && (ERROR_CODES as readonly string[]).includes(value);
}

/**
 * @brief Tells whether a value is an allowed error source.
 * @param value Any value.
 */
export function isErrorSource(value: unknown): value is ErrorSource
{
    return typeof value === "string" && (ERROR_SOURCES as readonly string[]).includes(value);
}

/**
 * @brief Builds the URL of error.html for a failure.
 * @param code What went wrong.
 * @param from The page to offer "Try again" for. Omit for no retry link.
 * @returns For example "/error.html?code=unavailable&from=login".
 */
export function buildErrorUrl(code: ErrorCode, from?: ErrorSource): string
{
    const params = new URLSearchParams({ code });
    if (from !== undefined)
    {
        params.set("from", from);
    }
    return `${PAGE_PATHS.error}?${params.toString()}`;
}

/**
 * @brief Reads code and from from a query string. Values outside the allowlists are dropped, never reflected.
 * @param search A query string such as window.location.search.
 */
export function parseErrorParams(search: string): ErrorParams
{
    const params = new URLSearchParams(search);
    const code = params.get("code");
    const from = params.get("from");
    return {
        code: isErrorCode(code) ? code : null,
        from: isErrorSource(from) ? from : null,
    };
}

/**
 * @brief Returns the path of the page a "Try again" link should open.
 * @param from The error source, or null for none.
 * @returns The path, or null when there is no allowed source.
 */
export function retryPathFor(from: ErrorSource | null): PagePath | null
{
    return from === null ? null : RETRY_PATHS[from];
}

/**
 * @brief The one place that changes window.location, so tests can spy on it.
 */
export const browserNavigation = {
    /**
     * @brief Opens a URL in this tab.
     * @param url A root-absolute URL.
     */
    assign(url: string): void
    {
        window.location.assign(url);
    },
};

/**
 * @brief Opens one of the site's pages.
 * @param path A path from PAGE_PATHS, or HOME_PATH.
 */
export function navigateTo(path: PagePath | typeof HOME_PATH): void
{
    browserNavigation.assign(path);
}

/**
 * @brief Opens the error page.
 * @param code What went wrong.
 * @param from The page to offer "Try again" for.
 */
export function navigateToError(code: ErrorCode, from?: ErrorSource): void
{
    browserNavigation.assign(buildErrorUrl(code, from));
}
