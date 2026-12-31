// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement, type ReactNode } from "react";
import { Info } from "lucide-react";
import { classNames } from "../../components";
import { useLanguage, useStrings } from "../../i18n";
import { DOC_PATHS } from "../../navigation";
import { type Session } from "../../session";
import { strings } from "./strings";
import { DATE_LOCALES } from "./tokenExpiration";
import { UsageCard } from "./UsageCard";
import { useUsage } from "./useUsage";
import { WebPushSection } from "./WebPushSection";

interface LimitCardProps
{
    readonly headingId: string;
    readonly heading: string;
    readonly used: number;
    /** `null` when the plan has no limit. */
    readonly limit: number | null;
    readonly className?: string;
    /** Shown next to the heading. */
    readonly children?: ReactNode;
}

/** A card with a count against its limit. */
function LimitCard({ headingId, heading, used, limit, className, children }: LimitCardProps): ReactElement
{
    const text = useStrings(strings).overview;
    const { language } = useLanguage();
    const numbers = new Intl.NumberFormat(DATE_LOCALES[language]);

    return (
        <section aria-labelledby={headingId} className={classNames("rounded-card border border-line bg-surface p-6", className)}>
            <p className="text-2xl font-semibold">{numbers.format(used)} / {limit === null ? text.unlimited : numbers.format(limit)}</p>
            <div className="flex items-center gap-1">
                <h2 id={headingId}>{heading}</h2>
                {children}
            </div>
        </section>
    );
}

/** A link to the documentation of the API call limits, with a tooltip. */
function ApiCallsInfo(): ReactElement
{
    const text = useStrings(strings).overview;

    return (
        <span className="group relative inline-flex">
            <a href={DOC_PATHS.apiCallLimits} aria-label={text.apiCallsInfo} className="text-gray-500 hover:text-gray-700">
                <Info className="h-4 w-4" aria-hidden="true" />
            </a>
            <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-xs -translate-x-1/2 rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                {text.apiCallsInfo}
            </span>
        </span>
    );
}

/**
 * @brief Shows the usage of the account against its limits, and charts of its messages and API calls per hour, day or month.
 * Both charts share the period: the buttons of one also change the other. The API calls are in a part that is closed at first.
 */
export function OverviewSection({ session, refreshKey }: { readonly session: Session; readonly refreshKey: number }): ReactElement
{
    const text = useStrings(strings).overview;
    const usageState = useUsage(session.token, refreshKey);
    const usage = usageState.loaded?.usage;

    return (
        <div>
            <WebPushSection token={session.token} />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {usage !== undefined && (
                    <>
                        <LimitCard
                            headingId="messages-today-heading"
                            heading={text.messagesToday}
                            used={usage.currentUsage.messagesToday}
                            limit={usage.limits.messagesPerDay}
                        />
                        <LimitCard
                            headingId="messages-month-heading"
                            heading={text.messagesMonth}
                            used={usage.currentUsage.messagesThisMonth}
                            limit={usage.limits.messagesPerMonth}
                        />
                    </>
                )}
                <UsageCard metric="messages" headingId="activity-heading" heading={text.activity} {...usageState} />
            </div>
            {usage !== undefined && (
                <details className="mt-6">
                    <summary className="w-fit cursor-pointer text-2xl font-semibold text-ink-muted hover:text-ink">{text.apiCalls}</summary>
                    <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                        <LimitCard
                            headingId="api-calls-month-heading"
                            heading={text.apiCallsMonth}
                            used={usage.currentUsage.callsThisMonth}
                            limit={usage.limits.callsPerMonth}
                            className="md:col-start-2"
                        >
                            <ApiCallsInfo />
                        </LimitCard>
                        <UsageCard metric="calls" headingId="api-calls-activity-heading" heading={text.apiCallsActivity} {...usageState} />
                    </div>
                </details>
            )}
        </div>
    );
}
