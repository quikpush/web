// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useId, type ComponentPropsWithRef, type ReactElement } from "react";
import { classNames } from "./classNames";

/** @brief Props of Checkbox. Every input attribute except id and type is passed through, including `ref`. */
export interface CheckboxProps extends Omit<ComponentPropsWithRef<"input">, "id" | "type" | "children">
{
    /** @brief The visible label, shown beside the box. Clicking it toggles the box. */
    readonly label: string;
    /** @brief Optional help text shown under the label. */
    readonly hint?: string | undefined;
    /** @brief Error text. When set, the box gets aria-invalid and the text is announced. */
    readonly error?: string | undefined;
    /** @brief Optional id, for tests and external references. Generated when omitted. */
    readonly id?: string | undefined;
}

/**
 * @brief A labelled checkbox with an optional hint and error, wired with aria-describedby and aria-invalid.
 */
export function Checkbox({ label, hint, error, id, className, ...rest }: CheckboxProps): ReactElement
{
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;
    const hasError = error !== undefined && error !== "";
    const describedBy = [hint !== undefined ? hintId : null, hasError ? errorId : null]
        .filter((value): value is string => value !== null)
        .join(" ");

    return (
        <div className="flex items-start gap-3">
            <input
                id={inputId}
                type="checkbox"
                aria-invalid={hasError ? true : undefined}
                aria-describedby={describedBy === "" ? undefined : describedBy}
                className={classNames(
                    "peer mt-0.5 size-5 shrink-0 cursor-pointer accent-brand disabled:cursor-not-allowed disabled:opacity-50",
                    className,
                )}
                {...rest}
            />
            <div className="flex flex-col gap-1 peer-disabled:opacity-50">
                <label htmlFor={inputId} className="text-base text-ink">{label}</label>
                {hint !== undefined && <p id={hintId} className="text-sm text-ink-dim">{hint}</p>}
                {hasError && <p id={errorId} className="text-sm text-danger-ink">{error}</p>}
            </div>
        </div>
    );
}
