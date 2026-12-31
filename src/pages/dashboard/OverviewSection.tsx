// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState, type ReactElement } from "react";
import { expireSession, type Session } from "../../session";
import { isSuccessStatus, send, type RawResponse } from "../../api/send";
import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { Alert, Button, LoadingIndicator, TimePeriodSwitcher, classNames, type ButtonVariant, type TimePeriod } from "../../components";
import { useLanguage, useStrings } from "../../i18n";
import { DOC_PATHS } from "../../navigation";
import { strings } from "./strings";
import { DATE_LOCALES } from "./tokenExpiration";
import { UsageChart } from "./UsageChart";
import { bucketsOf, type UsageMetric } from "./usageBuckets";
import { Info } from "lucide-react";
import { getBrowserDevice } from "./browser";
import { getVapidPublicKey } from "./vapidPublicKey";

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

/** A usage answer and when it came, in milliseconds. */
interface LoadedUsage
{
    readonly usage: Usage;
    readonly receivedAt: number;
}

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

/** A card with the period buttons and the chart of the messages or the API calls. */
function UsageCard({ metric, headingId, heading, period, loading, failure, loaded, onPeriodChange, onRetry }: UsageCardProps): ReactElement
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

async function showNotification(title: string, options = {}) 
{
    if (!("Notification" in window)) 
    {
        return;
    }
    if (Notification.permission !== "granted")
    {
        return;
    }

    // Only use SW if one is already active — don't hang waiting
    const swReg = navigator.serviceWorker?.controller
        ? await navigator.serviceWorker.getRegistration()
        : null;

    if (swReg) 
    {
        await swReg.showNotification(title, options);
    } 
    else 
    {
        new Notification(title, options);
    }
}

function getSubscribeFailureMessage(subscribeFailure: ApiFailure | null): string
{
    const text = useStrings(strings);

    let returnValue: string = "";
    if (subscribeFailure !== null)
    {
        if (subscribeFailure.kind === "unavailable")
        {
            returnValue = text.overview.apiEndpointNotAvailable;
        }
        else if (subscribeFailure.kind === "rejected")
        {
            if(subscribeFailure.status === 429)
            {
                returnValue = text.overview.tooManyCalls;
            }
            else
            {
                returnValue = text.overview.apiEndpointRejected;
            }
        }
        else if (subscribeFailure.kind === "unexpected")
        {
            returnValue = text.overview.apiEndpointUnexpectedResponse;
        }
    }

    return returnValue;
}

/**
 * @brief Shows the usage of the account against its limits, and charts of its messages and API calls per hour, day or month.
 * Both charts share the period: the buttons of one also change the other. The API calls are in a part that is closed at first.
 */
export function OverviewSection({ session, refreshKey }: { readonly session: Session, readonly refreshKey: number } ): ReactElement
{
    const text = useStrings(strings);
    const { language } = useLanguage();
    const [period, setPeriod] = useState<TimePeriod>("day");
    const [attempt, setAttempt] = useState(0);
    const [loading, setLoading] = useState(true);
    const [failure, setFailure] = useState<ApiFailure | null>(null);
    const [subscribeFailure, setSubscribeFailure] = useState<ApiFailure | null>(null);
    const [loaded, setLoaded] = useState<LoadedUsage | null>(null);
    const [buttonStyle, setButtonStyle] = useState<ButtonVariant>("primary");
    const [registerButtonText, setRegisterButtonText] = useState(text.overview.webPushEnable);

    useEffect(() =>
    {
        let cancelled = false;
        void getUsage(session.token, period).then((result) =>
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
    }, [session.token, period, attempt, refreshKey]);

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

    const numbers = new Intl.NumberFormat(DATE_LOCALES[language]);

    function formatLimit(limit: number | null): string
    {
        return limit === null ? text.overview.unlimited : numbers.format(limit);
    }

    let localRegisterButtonText = registerButtonText;
    let localButtonStyle = buttonStyle;

    function configureButton(immediate: boolean)
    {
        if (!("Notification" in window)) 
        {
            // Check if the browser supports notifications
            alert("This browser does not support desktop notification");

            if (immediate)
            {
                localRegisterButtonText = text.overview.webPushUnavailable;
                localButtonStyle = "ghost";
            }
            else
            {
                setRegisterButtonText(text.overview.webPushUnavailable);
                setButtonStyle("ghost");
            }
        } 
        else if (Notification.permission === "granted") 
        {
            if (immediate)
            {
                localRegisterButtonText = text.overview.webPushEnabled;
                localButtonStyle = "ghost";
            }
            else
            {
                setRegisterButtonText(text.overview.webPushEnabled);
                setButtonStyle("ghost");
            }
        }
        else if (Notification.permission === "denied") 
        {
            if (immediate)
            {
                localRegisterButtonText = text.overview.webPushBlocked;
                localButtonStyle = "ghost";
            }
            else
            {
                setRegisterButtonText(text.overview.webPushBlocked);
                setButtonStyle("ghost");
            }
        }
        else if (Notification.permission === "default")
        {
            if (immediate)
            {
                localRegisterButtonText = text.overview.webPushEnable;
                localButtonStyle = "primary";
            }
            else
            {
                setRegisterButtonText(text.overview.webPushEnable);
                setButtonStyle("primary");
            }
        }
    }

    async function subscribePushNotifications(token: string): Promise<RawResponse | undefined>
    {
        let VAPID_PUBLIC_KEY: string | undefined = undefined;

        const result = await getVapidPublicKey();
        switch (result.kind)
        {
            case "success":
                VAPID_PUBLIC_KEY = result.vapidPublicKey.public_key;
                break;
            case "unauthorized":
                expireSession();
                break;
            case "unavailable":
            case "rejected":
            case "unexpected":
                setSubscribeFailure(result);
                break;
        }

        if(typeof VAPID_PUBLIC_KEY === "undefined")
        {
            return undefined;
        }

        await navigator.serviceWorker.register('/sw.js');
        const registration = await navigator.serviceWorker.ready;

        const sub = await registration.pushManager.subscribe(
        {
            userVisibleOnly: true,
            applicationServerKey: VAPID_PUBLIC_KEY
        });

        const browserDevice = getBrowserDevice();

        const data = { device_token: browserDevice.id, platform: browserDevice.browser, device_name: browserDevice.name, extra: sub };

        return await send("PUT", "/v1/devices", { token, body: data });
    }

    async function onHandleWebPushClick() : Promise<void>
    {
        if (!("Notification" in window)) 
        {
            //Do nothing
        } 
        else if (Notification.permission === "granted") 
        {
            //Do nothing
        } 
        else if (Notification.permission !== "denied") 
        {
            await Notification.requestPermission();
        }

        configureButton(false);

        if (("Notification" in window) && Notification.permission === "granted") 
        {
            await showNotification("Hello there");

            subscribePushNotifications(session.token);
        }
    }

    configureButton(true);

    const subscribeFailureMessage: string = getSubscribeFailureMessage(subscribeFailure);

    return (
        <div>
            {subscribeFailure !== null && (
            <Alert variant="error">
                <p>{subscribeFailureMessage}</p>
            </Alert>
            )}
            <br/>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-1">
                <section aria-labelledby="register-web-push-heading" className="rounded-card border border-line bg-surface p-4">
                    <div className="flex items-center justify-between gap-6">
                        <h2 id="register-web-push-heading">{text.overview.registerWebPushHeading}</h2>
                        <Button 
                            variant={localButtonStyle} 
                            className="shrink-0"
                            color="green"
                            onClick={() =>
                            {
                                onHandleWebPushClick();
                            }}
                        >
                            {localRegisterButtonText}
                        </Button>
                    </div>
                </section>
            </div>
            <br/>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {loaded !== null && (
                    <>
                        <section aria-labelledby="messages-today-heading" className="rounded-card border border-line bg-surface p-6">
                            <p className="text-2xl font-semibold">{numbers.format(loaded.usage.currentUsage.messagesToday)} / {formatLimit(loaded.usage.limits.messagesPerDay)}</p>
                            <h2 id="messages-today-heading">{text.overview.messagesToday}</h2>
                        </section>
                        <section aria-labelledby="messages-month-heading" className="rounded-card border border-line bg-surface p-6">
                            <p className="text-2xl font-semibold">{numbers.format(loaded.usage.currentUsage.messagesThisMonth)} / {formatLimit(loaded.usage.limits.messagesPerMonth)}</p>
                            <h2 id="messages-month-heading">{text.overview.messagesMonth}</h2>
                        </section>
                    </>
                )}
                <UsageCard
                    metric="messages"
                    headingId="activity-heading"
                    heading={text.overview.activity}
                    period={period}
                    loading={loading}
                    failure={failure}
                    loaded={loaded}
                    onPeriodChange={changePeriod}
                    onRetry={retry}
                />
            </div>
            {loaded !== null && (
                <details className="mt-6">
                    <summary className="w-fit cursor-pointer text-2xl font-semibold text-ink-muted hover:text-ink">{text.overview.apiCalls}</summary>
                    <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                        <section aria-labelledby="api-calls-month-heading" className="rounded-card border border-line bg-surface p-6 md:col-start-2">
                            <p className="text-2xl font-semibold">{numbers.format(loaded.usage.currentUsage.callsThisMonth)} / {formatLimit(loaded.usage.limits.callsPerMonth)}</p>
                            <div className="flex items-center gap-1">
                                <h2 id="api-calls-month-heading">{text.overview.apiCallsMonth}</h2>
                                <span className="group relative inline-flex">
                                    <a href={DOC_PATHS.apiCallLimits} aria-label={text.overview.apiCallsInfo} className="text-gray-500 hover:text-gray-700">
                                        <Info className="h-4 w-4" aria-hidden="true" />
                                    </a>
                                    <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-xs -translate-x-1/2 rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                                        {text.overview.apiCallsInfo}
                                    </span>
                                </span>
                            </div>
                        </section>
                        <UsageCard
                            metric="calls"
                            headingId="api-calls-activity-heading"
                            heading={text.overview.apiCallsActivity}
                            period={period}
                            loading={loading}
                            failure={failure}
                            loaded={loaded}
                            onPeriodChange={changePeriod}
                            onRetry={retry}
                        />
                    </div>
                </details>
            )}
        </div>
    );
}

