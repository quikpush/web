// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect } from "react";
import { navigateTo, PAGE_PATHS } from "../../navigation";
import { useSession } from "../../session";

/**
 * @brief Opens the dashboard when a session is stored.
 * @returns True while signed in, so the page can render a loading state instead of flashing its form.
 */
export function useRedirectIfSignedIn(): boolean
{
    const signedIn = useSession() !== null;
    useEffect(() =>
    {
        if (signedIn)
        {
            navigateTo(PAGE_PATHS.dashboard);
        }
    }, [signedIn]);
    return signedIn;
}
