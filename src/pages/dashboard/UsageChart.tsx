// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { classNames, type TimePeriod } from "../../components";
import { formatString, useLanguage, useStrings } from "../../i18n";
import { strings } from "./strings";
import { DATE_LOCALES } from "./tokenExpiration";
import { axisMaximum, bucketFormatter, type UsageBucket, type UsageMetric } from "./usageBuckets";

/** The highest top of a bar that is not empty, in percent, so that a small value can still be seen. */
const LOWEST_BAR_TOP = 99;

/** @brief Props of UsageChart. */
export interface UsageChartProps
{
    readonly buckets: readonly UsageBucket[];
    /** @brief What the buckets count, for the texts of the chart. */
    readonly metric: UsageMetric;
    readonly period: TimePeriod;
}

function tooltipPosition(index: number, count: number): string
{
    if (index < count / 3)
    {
        return "left-0";
    }
    return index >= count * 2 / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
}

/**
 * @brief Bar chart of the messages or the API calls of each bucket, with the same numbers in a table under it.
 * The sizes are SVG attributes: the Content Security Policy forbids inline styles.
 */
export function UsageChart({ buckets, metric, period }: UsageChartProps): ReactElement
{
    const text = useStrings(strings).overview;
    const metricText = text.metrics[metric];
    const { language } = useLanguage();
    const numbers = new Intl.NumberFormat(DATE_LOCALES[language]);
    const nameOf = bucketFormatter(period, language);
    const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0);

    if (total === 0)
    {
        return <p className="flex h-48 items-center justify-center text-ink-dim">{metricText.empty}</p>;
    }

    const maximum = axisMaximum(Math.max(...buckets.map((bucket) => bucket.count)));
    const axisBuckets = [buckets[0], buckets[Math.floor(buckets.length / 2)], buckets[buckets.length - 1]]
        .filter((bucket) => bucket !== undefined);

    return (
        <div>
            <div role="img" aria-label={formatString(metricText.chartLabel, { total: numbers.format(total) })} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs text-ink-dim">
                <div className="flex h-48 flex-col justify-between text-right leading-none tabular-nums">
                    <span className="-mt-1.5">{numbers.format(maximum)}</span>
                    <span>{numbers.format(maximum / 2)}</span>
                    <span className="-mb-1.5">0</span>
                </div>
                <div className="relative flex h-48 min-w-0">
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                        <div className="h-px bg-line" />
                        <div className="h-px bg-line" />
                        <div className="h-px bg-line-strong" />
                    </div>
                    {buckets.map((bucket, index) => (
                        <div key={bucket.start} className="group relative flex min-w-0 flex-1 justify-center px-px hover:bg-white/5">
                            {bucket.count > 0 && (
                                <svg className="h-full w-full max-w-6 text-gradient-from group-hover:text-accent">
                                    {/* The bar goes past the bottom, where the svg cuts it, so that only its top is rounded. */}
                                    <rect y={`${Math.min(LOWEST_BAR_TOP, 100 - bucket.count / maximum * 100)}%`} width="100%" height="110%" rx="4" fill="currentColor" />
                                </svg>
                            )}
                            <div
                                className={classNames(
                                    "pointer-events-none invisible absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-control border border-line-strong bg-surface-raised px-3 py-2 group-hover:visible",
                                    tooltipPosition(index, buckets.length),
                                )}
                            >
                                <p className="text-sm font-semibold text-ink">{numbers.format(bucket.count)}</p>
                                <p className="text-ink-muted">{nameOf(bucket)}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="col-start-2 grid grid-cols-3">
                    {axisBuckets.map((bucket) => (
                        <span key={bucket.start} className="text-center first:text-left last:text-right">{nameOf(bucket)}</span>
                    ))}
                </div>
            </div>
            <details className="mt-4 text-sm text-ink-muted">
                <summary className="w-fit cursor-pointer hover:text-ink">{text.showTable}</summary>
                <div className="mt-3 max-h-72 overflow-y-auto">
                    <table className="w-full border-collapse text-left">
                        <thead className="bg-surface-raised text-ink">
                            <tr>
                                <th scope="col" className="px-4 py-2 font-medium">{text.periodNames[period]}</th>
                                <th scope="col" className="px-4 py-2 text-right font-medium">{metricText.name}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {buckets.toReversed().map((bucket) => (
                                <tr key={bucket.start}>
                                    <th scope="row" className="px-4 py-2 font-normal">{nameOf(bucket)}</th>
                                    <td className="px-4 py-2 text-right tabular-nums">{numbers.format(bucket.count)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </div>
    );
}
