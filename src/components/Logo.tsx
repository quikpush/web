// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { classNames } from "./classNames";

/** @brief Props of LogoMark and Logo. */
export interface LogoProps
{
    readonly className?: string | undefined;
}

/**
 * @brief The app icon: a white bell with a bolt cut out, on the indigo gradient rounded square.
 * It is decorative, so it is hidden from assistive technology. Pair it with the word "QuikPush".
 */
export function LogoMark({ className }: LogoProps): ReactElement
{
    return (
        <svg
            className={classNames("size-8 shrink-0", className)}
            viewBox="0 0 108 108"
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                <linearGradient id="quikpush-logo-gradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#6A75F0" />
                    <stop offset="1" stopColor="#3A44B8" />
                </linearGradient>
            </defs>
            <rect width="108" height="108" rx="24" fill="url(#quikpush-logo-gradient)" />
            <g transform="translate(24 24) scale(1.25)" fill="#FFFFFF">
                <path
                    fillRule="evenodd"
                    d="M24,5c-1.66,0 -3,1.34 -3,3v1.2C15.27,10.55 11,15.73 11,22v9l-4,4v2h34v-2l-4,-4v-9c0,-6.27 -4.27,-11.45 -10,-12.8V8c0,-1.66 -1.34,-3 -3,-3zM26.5,14l-8,11h5.5l-2,9l8,-11h-5.5z"
                />
                <path d="M19.5,39h9c0,2.49 -2.01,4.5 -4.5,4.5s-4.5,-2.01 -4.5,-4.5z" />
            </g>
        </svg>
    );
}

/**
 * @brief The logo mark followed by the word "QuikPush".
 */
export function Logo({ className }: LogoProps): ReactElement
{
    return (
        <span className={classNames("inline-flex items-center gap-2.5", className)}>
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-ink">QuikPush</span>
        </span>
    );
}
