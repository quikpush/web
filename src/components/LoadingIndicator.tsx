// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { useCommon } from "../i18n";
import { classNames } from "./classNames";

/** @brief Props of LoadingIndicator. */
export interface LoadingIndicatorProps
{
    /** @brief Text to show and announce. Defaults to the translated "Loading". */
    readonly label?: string | undefined;
    readonly className?: string | undefined;
}

/**
 * @brief A spinner with a text label, announced politely. The spin stops under prefers-reduced-motion.
 */
export function LoadingIndicator({ label, className }: LoadingIndicatorProps): ReactElement
{
    const common = useCommon();
    return (
        <div role="status" className={classNames("flex items-center gap-3 text-ink-muted", className)}>
            <span
                aria-hidden="true"
                className="size-5 animate-spin rounded-full border-2 border-line-strong border-t-accent motion-reduce:animate-none"
            />
            <span>{label ?? common.loading}</span>
        </div>
    );
}
