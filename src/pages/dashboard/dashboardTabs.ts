// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from "react";

export const DASHBOARD_TABS = [ "overview", "send", "keys", "devices", "account"] as const;
export type DashboardTab = (typeof DASHBOARD_TABS)[number];

export function parseTab(hash: string): DashboardTab
{
    const value = hash.replace(/^#/, "");
    return (DASHBOARD_TABS as readonly string[]).includes(value) ? value as DashboardTab : "overview";
}

export function useDashboardTab(): [DashboardTab, (tab: DashboardTab) => void]
{
    const [tab, setTab] = useState(() => parseTab(window.location.hash));
    useEffect(() =>
    {
        const onHash = (): void =>
        {
            setTab(parseTab(window.location.hash));
        };
        window.addEventListener("hashchange", onHash);
        return () =>
        {
            window.removeEventListener("hashchange", onHash);
        };
    }, []);
    const select = (next: DashboardTab): void =>
    {
        window.location.hash = next;
    };
    return [tab, select];
}
