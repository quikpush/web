// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from "react";

/** @brief sessionStorage key of the one-time notice. */
export const NOTICE_STORAGE_KEY = "quikpush.notice";

/** @brief Notice kinds passed between pages. */
export const NOTICE_KINDS = ["registered", "signed-out", "session-expired", "account-deleted"] as const;

/** @brief One kind of notice. */
export type NoticeKind = (typeof NOTICE_KINDS)[number];

/** @brief A message to show once on the next page. */
export interface Notice
{
    readonly kind: NoticeKind;
    /** @brief Only used by "registered", to fill in the login form. */
    readonly username?: string;
}

/**
 * @brief Tells whether a value is a notice kind.
 * @param value Any value.
 */
export function isNoticeKind(value: unknown): value is NoticeKind
{
    return typeof value === "string" && (NOTICE_KINDS as readonly string[]).includes(value);
}

/**
 * @brief Leaves a notice for the next page. Never throws.
 * @param notice The notice.
 */
export function setNotice(notice: Notice): void
{
    try
    {
        window.sessionStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify(notice));
    }
    catch
    {
        // The notice is optional, so a blocked storage is not an error.
    }
}

/**
 * @brief Reads the pending notice and removes it.
 * @returns The notice, or null when there is none or it is malformed.
 */
export function takeNotice(): Notice | null
{
    let raw: string | null;
    try
    {
        raw = window.sessionStorage.getItem(NOTICE_STORAGE_KEY);
        if (raw !== null)
        {
            window.sessionStorage.removeItem(NOTICE_STORAGE_KEY);
        }
    }
    catch
    {
        return null;
    }
    if (raw === null)
    {
        return null;
    }
    try
    {
        const value: unknown = JSON.parse(raw);
        if (typeof value !== "object" || value === null)
        {
            return null;
        }
        const { kind, username } = value as Record<string, unknown>;
        if (!isNoticeKind(kind))
        {
            return null;
        }
        return typeof username === "string" && username !== "" ? { kind, username } : { kind };
    }
    catch
    {
        return null;
    }
}

/**
 * @brief Reads the pending notice once, when the component first renders.
 * @returns The notice, or null.
 */
export function useNotice(): Notice | null
{
    const [notice] = useState<Notice | null>(takeNotice);
    return notice;
}
