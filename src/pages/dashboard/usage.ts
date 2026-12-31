// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { isSuccessStatus, send } from "../../api/send";
import { type TimePeriod } from "../../components";

/** The last second a Date can hold. */
const MAX_SECONDS = 8.64e12;

export interface LimitsResponse
{
    readonly calls_per_minute: number;
    readonly calls_per_month: number;
    /** @brief `null` when the plan has no daily cap. */
    readonly messages_per_day: number | null;
    readonly messages_per_month: number;
}

export interface Limits
{
    readonly callsPerMinute: number;
    readonly callsPerMonth: number;
    /** @brief `null` when the plan has no daily cap. */
    readonly messagesPerDay: number | null;
    readonly messagesPerMonth: number;
}

const toLimits = (r: LimitsResponse): Limits => ({
    callsPerMinute: r.calls_per_minute,
    callsPerMonth: r.calls_per_month,
    messagesPerDay: r.messages_per_day,
    messagesPerMonth: r.messages_per_month,
});

function isLimitsResponse(value: unknown): value is LimitsResponse
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }

    const limits = value as Record<string, unknown>;
    return typeof limits.calls_per_minute === "number"
        && typeof limits.calls_per_month === "number"
        && (typeof limits.messages_per_day === "number" || limits.messages_per_day === null)
        && typeof limits.messages_per_month === "number";
}

export interface CurrentUsageResponse
{
    readonly calls_this_month: number;
    readonly messages_this_month: number;
    readonly messages_today: number;
}

export interface CurrentUsage
{
    readonly callsThisMonth: number;
    readonly messagesThisMonth: number;
    readonly messagesToday: number;
}

const toCurrentUsage = (r: CurrentUsageResponse): CurrentUsage => ({
    callsThisMonth: r.calls_this_month,
    messagesThisMonth: r.messages_this_month,
    messagesToday: r.messages_today,
});

function isCurrentUsageResponse(value: unknown): value is CurrentUsageResponse
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }

    const usageRecord = value as Record<string, unknown>;
    return typeof usageRecord.calls_this_month === "number"
        && typeof usageRecord.messages_this_month === "number"
        && typeof usageRecord.messages_today === "number";
}

export interface RouteUsage
{
    readonly calls: number;
    readonly credential: string;
    readonly messages: number;
    readonly route: string;
    /** @brief In seconds since 1970-01-01 UTC. */
    readonly start: number;
}

function isRouteUsage(value: unknown): value is RouteUsage
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }

    const usageRecord = value as Record<string, unknown>;
    return typeof usageRecord.calls === "number"
        && typeof usageRecord.credential === "string"
        && typeof usageRecord.messages === "number"
        && typeof usageRecord.route === "string"
        && typeof usageRecord.start === "number" && Number.isSafeInteger(usageRecord.start)
        && Math.abs(usageRecord.start) <= MAX_SECONDS;
}

export interface Usage
{
    readonly currentUsage: CurrentUsage;
    readonly limits: Limits;
    readonly granularity: TimePeriod;
    readonly plan: string;
    readonly usage: readonly RouteUsage[];
}

function usageOf(body: unknown, period: TimePeriod): Usage | null
{
    if (typeof body !== "object" || body === null || !("usage" in body) || !Array.isArray(body.usage) ||
        !("granularity" in body) || body.granularity !== period || !("plan" in body) || typeof body.plan !== "string" ||
        !("current" in body) || typeof body.current !== "object" || body.current === null ||
        !("limits" in body) || typeof body.limits !== "object" || body.limits === null)
    {
        return null;
    }

    const routeUsages: readonly unknown[] = body.usage;
    if (!routeUsages.every(isRouteUsage))
    {
        return null;
    }

    const currentUsage: unknown = body.current;
    if(!isCurrentUsageResponse(currentUsage))
    {
        return null;
    }

    const limits: unknown = body.limits;
    if(!isLimitsResponse(limits))
    {
        return null;
    }

    return {currentUsage: toCurrentUsage(currentUsage), limits: toLimits(limits), granularity: period, plan: body.plan, usage: routeUsages };
}

/** @brief Result of getUsage. `unauthorized` means the session is no longer valid. */
export type GetUsageResult = { readonly kind: "success"; readonly usage: Usage } | Unauthorized | ApiFailure;

/**
 * @brief Fetches the plan, the limits and the usage history of the account.
 * @param token The session token.
 * @param period The size of the buckets of the history.
 */
export async function getUsage(token: string, period: TimePeriod): Promise<GetUsageResult>
{
    const raw = await send("GET", `/v1/users/me/usage?granularity=${period}`, { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        const usage = usageOf(raw.body, period);
        return usage === null ? { kind: "unexpected" } : { kind: "success", usage };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}

/** @brief A usage answer and when it came, in milliseconds. */
export interface LoadedUsage
{
    readonly usage: Usage;
    readonly receivedAt: number;
}
