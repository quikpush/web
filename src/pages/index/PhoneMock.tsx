// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { LogoMark } from "../../components";
import { useStrings } from "../../i18n";
import { strings } from "./strings";

/**
 * @brief A decorative phone with sample notifications in the style of the Android app. It is an illustration,
 * so the phone is hidden from assistive technology and a visible caption says it is an example.
 */
export function PhoneMock(): ReactElement
{
    const text = useStrings(strings).hero;
    return (
        <figure className="mx-auto w-full max-w-[19rem]">
            <div aria-hidden="true" className="rounded-[2.5rem] border border-line-strong bg-surface p-3 shadow-glow">
                <div className="rounded-[2rem] bg-canvas px-3 pb-5 pt-4">
                    <div className="mb-4 flex items-center justify-between px-2 font-mono text-xs text-ink-muted">
                        <span>9:41</span>
                        <span className="h-2 w-12 rounded-full bg-white/10" />
                        <span className="h-2 w-6 rounded-full bg-white/20" />
                    </div>
                    <ul className="flex flex-col gap-2">
                        {text.notifications.map((notification, index) => (
                            <li key={notification.channel} className="rounded-2xl bg-surface-raised p-3">
                                <div className="flex items-center gap-1.5 text-xs text-ink-dim">
                                    <LogoMark className="size-4" />
                                    <span>QuikPush</span>
                                    <span>&middot;</span>
                                    <span>{notification.channel}</span>
                                    <span>&middot;</span>
                                    <span>{notification.time}</span>
                                </div>
                                <p className="mt-2 text-sm font-semibold text-ink">{notification.title}</p>
                                <p className="text-sm text-ink-muted">{notification.body}</p>
                                {index === text.notifications.length - 1 && (
                                    <p className="mt-2 text-xs font-semibold text-accent">{text.markRead}</p>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <figcaption className="mt-3 text-center text-xs text-ink-dim">{text.phoneCaption}</figcaption>
        </figure>
    );
}
