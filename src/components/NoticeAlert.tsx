// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { useCommon } from "../i18n";
import { type Notice } from "../session/notice";
import { Alert } from "./Alert";

/** @brief Props of NoticeAlert. */
export interface NoticeAlertProps
{
    /** @brief The notice from useNotice, or null to render nothing. */
    readonly notice: Notice | null;
    readonly className?: string | undefined;
}

/**
 * @brief Shows a one-time notice (registered, signed out, session expired, account deleted).
 */
export function NoticeAlert({ notice, className }: NoticeAlertProps): ReactElement | null
{
    const common = useCommon();
    if (notice === null)
    {
        return null;
    }
    switch (notice.kind)
    {
        case "registered":
            return <Alert variant="success" className={className}>{common.notices.registered}</Alert>;
        case "signed-out":
            return <Alert variant="info" className={className}>{common.notices.signedOut}</Alert>;
        case "session-expired":
            return <Alert variant="warning" className={className}>{common.notices.sessionExpired}</Alert>;
        case "account-deleted":
            return <Alert variant="info" className={className}>{common.notices.accountDeleted}</Alert>;
    }
}
