// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { type ApiFailure } from "../../api/authApi";
import { Alert, Button, LoadingIndicator, TimePeriodSwitcher, classNames, type TimePeriod } from "../../components";
import { useStrings } from "../../i18n";
import { type LoadedUsage } from "./OverviewSection";
import { strings } from "./strings";
import { UsageChart } from "./UsageChart";
import { bucketsOf, type UsageMetric } from "./usageBuckets";

interface UsageCardProps
{
    readonly metric: UsageMetric;
    readonly headingId: string;
    readonly heading: string;
    readonly period: TimePeriod;
    readonly loading: boolean;
    readonly failure: ApiFailure | null;
    readonly loaded: LoadedUsage | null;
    readonly onPeriodChange: (period: TimePeriod) => void;
    readonly onRetry: () => void;
}

/** @brief A card with the period buttons and the chart of the messages or the API calls. */
export function UsageCard({ metric, headingId, heading, period, loading, failure, loaded, onPeriodChange, onRetry }: UsageCardProps): ReactElement
{
    const text = useStrings(strings).overview;

    return (
        <section aria-labelledby={headingId} aria-busy={loading} className="rounded-card border border-line bg-surface p-6 md:col-span-2">
            <div className="mb-16 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 id={headingId} className="text-lg font-semibold">{heading}</h2>
                    <p className="text-sm text-ink-dim">{text.ranges[period]}</p>
                </div>
                <TimePeriodSwitcher label={text.periodLabel} names={text.periods} value={period} onChange={onPeriodChange} />
            </div>
            {failure !== null && (
                <Alert variant="error">
                    <p>{failure.kind === "rejected" && failure.status === 429 ? text.tooManyCalls : text.failed}</p>
                    <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>{text.retry}</Button>
                </Alert>
            )}
            {failure === null && loaded === null && <LoadingIndicator className="h-48 justify-center" />}
            {failure === null && loaded !== null && (
                <div className={classNames("transition-opacity", loading && "opacity-50")}>
                    <UsageChart
                        buckets={bucketsOf(loaded.usage.usage, metric, loaded.usage.granularity, loaded.receivedAt)}
                        metric={metric}
                        period={loaded.usage.granularity}
                    />
                </div>
            )}
        </section>
    );
}
