// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, describe, expect, it, vi } from "vitest";
import {
    DEFAULT_EXPIRATION,
    PRESET_DAYS,
    addDays,
    parseLocalDate,
    resolveExpiration,
    toDateInputValue,
    type ExpirationValue,
} from "./tokenExpiration";

const NOW = new Date(2026, 11, 26, 15, 30);

function custom(customDate: string): ExpirationValue
{
    return { choice: "custom", customDate };
}

function resolvedDay(value: ExpirationValue, now: Date = NOW): string
{
    const resolved = resolveExpiration(value, now);
    return resolved.kind === "date" ? toDateInputValue(resolved.date) : resolved.kind;
}

afterEach(() =>
{
    vi.unstubAllEnvs();
});

describe("resolveExpiration", () =>
{
    it("defaults to 30 days", () =>
    {
        expect(resolvedDay(DEFAULT_EXPIRATION)).toBe("2027-01-25");
    });

    it("adds each preset across the month and year", () =>
    {
        const days = PRESET_DAYS.map((preset) => resolvedDay({ choice: `${preset}`, customDate: "" }));
        expect(days).toEqual(["2027-01-02", "2027-01-25", "2027-02-24", "2027-03-26"]);
    });

    it("has no date for no expiration", () =>
    {
        expect(resolveExpiration({ choice: "none", customDate: "" }, NOW)).toEqual({ kind: "never" });
    });

    it("accepts a custom date from tomorrow on", () =>
    {
        expect(resolvedDay(custom("2026-12-27"))).toBe("2026-12-27");
        expect(resolvedDay(custom("2026-12-26"))).toBe("unresolved");
        expect(resolvedDay(custom("2025-01-01"))).toBe("unresolved");
    });

    it("leaves a missing or impossible custom date unresolved", () =>
    {
        for (const value of ["", "2027-02-30", "2027-13-01", "2027-1-5", "20270105", "275760-01-01"])
        {
            expect(resolvedDay(custom(value))).toBe("unresolved");
        }
    });
});

describe("calendar days", () =>
{
    it("parses a date as local midnight, west and east of UTC", () =>
    {
        for (const zone of ["America/Toronto", "Asia/Tokyo"])
        {
            vi.stubEnv("TZ", zone);
            const date = parseLocalDate("2027-01-01");
            expect([date?.getFullYear(), date?.getMonth(), date?.getDate(), date?.getHours()]).toEqual([2027, 0, 1, 0]);
        }
    });

    it("is not shifted by a daylight saving change", () =>
    {
        vi.stubEnv("TZ", "America/Toronto");
        // Clocks go forward on 2027-03-14 and back on 2027-11-07.
        expect(new Date(2027, 2, 13).getTimezoneOffset()).not.toBe(new Date(2027, 2, 15).getTimezoneOffset());
        expect(toDateInputValue(addDays(new Date(2027, 2, 13, 23, 30), 1))).toBe("2027-03-14");
        expect(toDateInputValue(addDays(new Date(2027, 2, 13, 23, 30), 7))).toBe("2027-03-20");
        expect(toDateInputValue(addDays(new Date(2027, 10, 6, 0, 30), 7))).toBe("2027-11-13");
    });

    it("handles a leap day", () =>
    {
        expect(toDateInputValue(addDays(new Date(2028, 1, 28), 1))).toBe("2028-02-29");
        expect(parseLocalDate("2027-02-29")).toBeNull();
    });
});
