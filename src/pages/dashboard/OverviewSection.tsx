// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState, type ReactElement } from "react";
import { expireSession, type Session } from "../../session";
import { isSuccessStatus, send } from "../../api/send";
import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { navigateToError } from "../../navigation";

export interface Limits
{
    readonly callsPerMinute: number;
    readonly callsPerMonth: number;
    readonly messagesPerDay: number;
    readonly messagesPerMonth: number;
}

function isLimits(value: unknown): value is Limits
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }

    const limits = value as Record<string, unknown>;
    return typeof limits.calls_per_minute === "number"
        && typeof limits.calls_per_month === "number"
        && typeof limits.messages_per_day === "number"
        && typeof limits.messages_per_month === "number";
}

export interface CurrentUsage
{
    readonly callsThisMonth: number;
    readonly messagesThisMonth: number;
    readonly messagesToday: number;
}

function isCurrentUsage(value: unknown): value is CurrentUsage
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
        && typeof usageRecord.start === "number";
}

export class Usage
{
    constructor(currentUsage: CurrentUsage | undefined, limits: Limits | undefined, granularity: string, plan: string, usage: readonly RouteUsage[])
    {
        this.currentUsage = currentUsage;
        this.limits = limits;
        this.granularity = granularity;
        this.plan = plan;
        this.usage = usage;
    }

    readonly currentUsage: CurrentUsage | undefined;
    readonly limits: Limits | undefined;
    readonly granularity: string;
    readonly plan: string;
    readonly usage: readonly RouteUsage[];
}

function usageOf(body: unknown): Usage | null
{
    if (typeof body !== "object" || body === null || !("usage" in body) || !Array.isArray(body.usage) || 
        !("granularity" in body) || typeof body.granularity !== "string" || !("plan" in body) || typeof body.plan !== "string" ||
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
    if(!isCurrentUsage(currentUsage))
    {
        return null;
    }

    const limits: unknown = body.limits;
    if(!isLimits(limits))
    {
        return null;
    }

    const usage: Usage = new Usage(currentUsage, limits, body.granularity, body.plan, routeUsages)
    return usage;
}

/** @brief The value of a new token. */
export const DEFAULT_USAGE: Usage = { currentUsage: undefined, limits: undefined, granularity: "", plan: "", usage: [] };

/** @brief Result of getUsage. `unauthorized` means the session is no longer valid. */
export type GetUsageResult = { readonly kind: "success"; readonly usage: Usage } | Unauthorized | ApiFailure;

/**
 * @brief Fetches the registered devices for the associated account.
 * @param token The session token.
 */
async function getUsage(token: string): Promise<GetUsageResult>
{
    const raw = await send("GET", "/v1/users/me/usage?granularity=hour", { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        const usage = usageOf(raw.body);
        return usage === null ? { kind: "unexpected" } : { kind: "success", usage };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}

export function OverviewSection({ session } : {readonly session: Session}) : ReactElement
{
    const [usage, setUsage] = useState(DEFAULT_USAGE);

    useEffect(() =>
    {
        let cancelled = false;
        void getUsage(session.token).then((result) =>
        {
            if (cancelled)
            {
                return;
            }
            switch (result.kind)
            {
                case "success":
                    setUsage(result.usage);
                    break;
                case "unauthorized":
                    expireSession();
                    break;
                case "unavailable":
                    navigateToError("unavailable", "dashboard");
                    break;
                case "rejected":
                case "unexpected":
                    navigateToError("unexpected", "dashboard");
                    break;
            }
        });
        return () =>
        {
            cancelled = true;
        };
    }, [session.token]);
    
    return (
        <div>
            Overview
        </div>
    )
}