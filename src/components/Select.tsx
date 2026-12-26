// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useId, type ComponentPropsWithRef, type ReactElement } from "react";
import { classNames } from "./classNames";

/** @brief Props of Select. Every select attribute except id is passed through, including `ref`. The options are the children. */
export interface SelectProps extends Omit<ComponentPropsWithRef<"select">, "id">
{
    /** @brief The visible label. */
    readonly label: string;
    /** @brief Optional help text shown under the field. */
    readonly hint?: string | undefined;
    /** @brief Error text. When set, the field gets aria-invalid and the text is announced. */
    readonly error?: string | undefined;
    /** @brief Optional id, for tests and external references. Generated when omitted. */
    readonly id?: string | undefined;
}

/**
 * @brief A labelled native select with an optional hint and error, wired with aria-describedby and aria-invalid.
 */
export function Select({ label, hint, error, id, className, children, ...rest }: SelectProps): ReactElement
{
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const hintId = `${selectId}-hint`;
    const errorId = `${selectId}-error`;
    const hasError = error !== undefined && error !== "";
    const describedBy = [hint !== undefined ? hintId : null, hasError ? errorId : null]
        .filter((value): value is string => value !== null)
        .join(" ");

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={selectId} className="text-sm font-medium text-ink">{label}</label>
            <select
                id={selectId}
                aria-invalid={hasError ? true : undefined}
                aria-describedby={describedBy === "" ? undefined : describedBy}
                className={classNames(
                    "h-11 w-full rounded-control border bg-surface px-3 text-base text-ink",
                    "transition-colors focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-50",
                    hasError ? "border-danger-ink" : "border-line-strong",
                    className,
                )}
                {...rest}
            >
                {children}
            </select>
            {hint !== undefined && <p id={hintId} className="text-sm text-ink-dim">{hint}</p>}
            {hasError && <p id={errorId} className="text-sm text-danger-ink">{error}</p>}
        </div>
    );
}
