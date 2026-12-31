// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type TimePeriod } from "../../components";
import { type Language } from "../../i18n";
import { DATE_LOCALES } from "./tokenExpiration";

/** @brief How many buckets the API keeps for each period, with the current one. */
export const BUCKET_COUNTS: Readonly<Record<TimePeriod, number>> = {
    hour: 73,
    day: 34,
    month: 13,
};

/** @brief What a chart counts. */
export type UsageMetric = "messages" | "calls";

/** @brief The messages or the API calls of one hour, day or month. */
export interface UsageBucket
{
    /** @brief In milliseconds since 1970-01-01 UTC. */
    readonly start: number;
    readonly count: number;
}

/** The start of the bucket that holds a time, or of one that is `back` buckets before it. In UTC, like the API. */
function bucketStart(time: number, period: TimePeriod, back = 0): number
{
    const date = new Date(time);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    switch (period)
    {
        case "hour":
            return Date.UTC(year, month, day, date.getUTCHours() - back);
        case "day":
            return Date.UTC(year, month, day - back);
        case "month":
            return Date.UTC(year, month - back);
    }
}

/**
 * @brief Adds up the rows of each bucket, and adds the empty buckets that the API leaves out.
 * @param rows The rows of the API: one per bucket, credential and route, with `start` in seconds.
 * @param metric What to add up.
 * @param period The size of the buckets.
 * @param now The time the rows were read, in milliseconds.
 * @returns Every bucket of the history, oldest first.
 */
export function bucketsOf<Metric extends UsageMetric>(
    rows: readonly (Readonly<Record<Metric, number>> & { readonly start: number })[],
    metric: Metric,
    period: TimePeriod,
    now: number,
): readonly UsageBucket[]
{
    const totals = new Map<number, number>();
    let last = bucketStart(now, period);
    for (const row of rows)
    {
        const start = bucketStart(row.start * 1000, period);
        totals.set(start, (totals.get(start) ?? 0) + row[metric]);
        // The clock of the server may already be in the next bucket.
        last = Math.max(last, start);
    }
    const count = BUCKET_COUNTS[period];
    return Array.from({ length: count }, (_, index) =>
    {
        const start = bucketStart(last, period, count - 1 - index);
        return { start, count: totals.get(start) ?? 0 };
    });
}

/**
 * @brief Finds a round top for the axis, whose half is a whole number.
 * @param value The largest value to show.
 */
export function axisMaximum(value: number): number
{
    let scale = 1;
    while (value > scale * 10)
    {
        scale *= 10;
    }
    return Math.max(2, Math.ceil(value / (scale * 2)) * scale * 2);
}

const FORMATS: Readonly<Record<TimePeriod, Intl.DateTimeFormatOptions>> = {
    hour: { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" },
    // Days and months start at midnight UTC, which is another day in most time zones.
    day: { month: "short", day: "numeric", timeZone: "UTC" },
    month: { month: "short", year: "numeric", timeZone: "UTC" },
};

/**
 * @brief Builds the function that names a bucket: hours in local time, days and months in UTC.
 * @param period The size of the buckets.
 * @param language The language.
 */
export function bucketFormatter(period: TimePeriod, language: Language): (bucket: UsageBucket) => string
{
    const format = new Intl.DateTimeFormat(DATE_LOCALES[language], FORMATS[period]);
    return (bucket) => format.format(bucket.start);
}
