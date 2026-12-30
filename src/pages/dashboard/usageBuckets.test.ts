// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";
import { axisMaximum, bucketFormatter, bucketsOf } from "./usageBuckets";

const NOW = Date.UTC(2026, 11, 29, 23, 45);

function seconds(...parts: [number, number, number?, number?]): number
{
    return Date.UTC(...parts) / 1000;
}

describe("bucketsOf", () =>
{
    it.each([
        ["hour", 73, Date.UTC(2026, 11, 26, 23), Date.UTC(2026, 11, 29, 23)],
        ["day", 34, Date.UTC(2026, 10, 26), Date.UTC(2026, 11, 29)],
        ["month", 13, Date.UTC(2025, 11), Date.UTC(2026, 11)],
    ] as const)("fills every %s without usage with 0", (period, count, first, last) =>
    {
        const buckets = bucketsOf([], period, NOW);

        expect(buckets).toHaveLength(count);
        expect(buckets[0]).toEqual({ start: first, messages: 0 });
        expect(buckets.at(-1)).toEqual({ start: last, messages: 0 });
        expect(new Set(buckets.map((bucket) => bucket.start)).size).toBe(count);
    });

    it("adds up the credentials and routes of a bucket", () =>
    {
        const start = seconds(2026, 11, 28);
        const buckets = bucketsOf([{ start, messages: 3 }, { start, messages: 4 }], "day", NOW);

        expect(buckets.at(-2)).toEqual({ start: start * 1000, messages: 7 });
        expect(buckets.reduce((sum, bucket) => sum + bucket.messages, 0)).toBe(7);
    });

    it("ends at the newest row when the clock of the server is ahead", () =>
    {
        const buckets = bucketsOf([{ start: seconds(2026, 11, 30), messages: 2 }], "day", NOW);

        expect(buckets).toHaveLength(34);
        expect(buckets.at(-1)).toEqual({ start: Date.UTC(2026, 11, 30), messages: 2 });
    });
});

describe("axisMaximum", () =>
{
    it.each([[1, 2], [3, 4], [10, 10], [11, 20], [41, 60], [100, 100], [4300, 6000]])("rounds %i up to %i", (value, expected) =>
    {
        expect(axisMaximum(value)).toBe(expected);
    });
});

describe("bucketFormatter", () =>
{
    it("names days and months in UTC", () =>
    {
        const bucket = { start: Date.UTC(2026, 11, 1), messages: 0 };

        expect(bucketFormatter("day", "en")(bucket)).toBe("Dec 1");
        expect(bucketFormatter("month", "en")(bucket)).toBe("Dec 2026");
        expect(bucketFormatter("month", "fr")(bucket)).toBe("déc. 2026");
    });
});
