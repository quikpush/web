// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useId, type ComponentPropsWithRef, type ReactElement } from "react";
import { classNames } from "./classNames";

/** @brief Props of TextBox. Every textarea attribute except id is passed through, including `ref`. */
export interface TextBoxProps extends Omit<ComponentPropsWithRef<"textarea">, "id" | "children">
{
    /** @brief The visible label. Required: placeholders are not labels. */
    readonly label: string;
    /** @brief Optional help text shown under the field. */
    readonly hint?: string | undefined;
    /** @brief Error text. When set, the field gets aria-invalid and the text is announced. */
    readonly error?: string | undefined;
    /** @brief Optional id, for tests and external references. Generated when omitted. */
    readonly id?: string | undefined;
}

/**
 * @brief A labelled multi-line text input with an optional hint and error, wired with aria-describedby and aria-invalid.
 */
export function TextBox({ label, hint, error, id, className, rows = 4, ...rest }: TextBoxProps): ReactElement
{
    const generatedId = useId();
    const textAreaId = id ?? generatedId;
    const hintId = `${textAreaId}-hint`;
    const errorId = `${textAreaId}-error`;
    const hasError = error !== undefined && error !== "";
    const describedBy = [hint !== undefined ? hintId : null, hasError ? errorId : null]
        .filter((value): value is string => value !== null)
        .join(" ");

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={textAreaId} className="text-sm font-medium text-ink">{label}</label>
            <textarea
                id={textAreaId}
                rows={rows}
                aria-invalid={hasError ? true : undefined}
                aria-describedby={describedBy === "" ? undefined : describedBy}
                className={classNames(
                    "min-h-11 w-full resize-y rounded-control border bg-surface px-3 py-2 text-base text-ink placeholder:text-ink-dim",
                    "transition-colors focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-50",
                    hasError ? "border-danger-ink" : "border-line-strong",
                    className,
                )}
                {...rest}
            />
            {hint !== undefined && <p id={hintId} className="text-sm text-ink-dim">{hint}</p>}
            {hasError && <p id={errorId} className="text-sm text-danger-ink">{error}</p>}
        </div>
    );
}
