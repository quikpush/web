// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { classNames } from "./classNames";

/** @brief The periods that can be picked, in display order. */
export const TIME_PERIODS = ["hour", "day", "month"] as const;

/** @brief One of the periods. */
export type TimePeriod = typeof TIME_PERIODS[number];

/** @brief Props of TimePeriodSwitcher. */
export interface TimePeriodSwitcherProps
{
    /** @brief The accessible name of the group. */
    readonly label: string;
    /** @brief The text of each button. */
    readonly names: Readonly<Record<TimePeriod, string>>;
    readonly value: TimePeriod;
    /** @brief Called when another period is picked, never for the current one. */
    readonly onChange: (period: TimePeriod) => void;
    readonly className?: string | undefined;
}

/**
 * @brief Three-button switcher between hours, days and months.
 */
export function TimePeriodSwitcher({ label, names, value, onChange, className }: TimePeriodSwitcherProps): ReactElement
{
    return (
        <div role="group" aria-label={label} className={classNames("inline-flex rounded-control border border-line-strong p-0.5", className)}>
            {TIME_PERIODS.map((period) => (
                <button
                    key={period}
                    type="button"
                    aria-pressed={value === period}
                    onClick={() =>
                    {
                        if (value !== period)
                        {
                            onChange(period);
                        }
                    }}
                    className={classNames(
                        "h-8 rounded-[0.5rem] px-2.5 text-xs font-semibold transition-colors",
                        value === period ? "bg-brand text-white" : "text-ink-muted hover:bg-white/5 hover:text-ink",
                    )}
                >
                    {names[period]}
                </button>
            ))}
        </div>
    );
}
