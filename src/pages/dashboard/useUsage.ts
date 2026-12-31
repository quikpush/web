// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from "react";
import { type ApiFailure } from "../../api/authApi";
import { type TimePeriod } from "../../components";
import { expireSession } from "../../session";
import { getUsage, type LoadedUsage } from "./usage";

/** @brief The usage of the account for the selected period, and how to change the period or try again. */
export interface UsageState
{
    readonly period: TimePeriod;
    readonly loading: boolean;
    readonly failure: ApiFailure | null;
    /** @brief The last usage received. It is kept while another period loads. */
    readonly loaded: LoadedUsage | null;
    readonly onPeriodChange: (period: TimePeriod) => void;
    readonly onRetry: () => void;
}

/**
 * @brief Loads the usage of the account, and loads it again when the period or the refresh key changes.
 * @param token The session token.
 * @param refreshKey Any change of this number loads the usage again.
 */
export function useUsage(token: string, refreshKey: number): UsageState
{
    const [period, setPeriod] = useState<TimePeriod>("day");
    const [attempt, setAttempt] = useState(0);
    const [loading, setLoading] = useState(true);
    const [failure, setFailure] = useState<ApiFailure | null>(null);
    const [loaded, setLoaded] = useState<LoadedUsage | null>(null);

    useEffect(() =>
    {
        let cancelled = false;
        void getUsage(token, period).then((result) =>
        {
            if (cancelled)
            {
                return;
            }
            switch (result.kind)
            {
                case "success":
                    setLoaded({ usage: result.usage, receivedAt: Date.now() });
                    setFailure(null);
                    setLoading(false);
                    break;
                case "unauthorized":
                    expireSession();
                    break;
                case "unavailable":
                case "rejected":
                case "unexpected":
                    setFailure(result);
                    setLoading(false);
                    break;
            }
        });
        return () =>
        {
            cancelled = true;
        };
    }, [token, period, attempt, refreshKey]);

    function startLoading(): void
    {
        setLoading(true);
        setFailure(null);
    }

    function changePeriod(next: TimePeriod): void
    {
        startLoading();
        setPeriod(next);
    }

    function retry(): void
    {
        startLoading();
        setAttempt(attempt + 1);
    }

    return { period, loading, failure, loaded, onPeriodChange: changePeriod, onRetry: retry };
}
