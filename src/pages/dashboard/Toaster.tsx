// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { resolveValue, useToaster } from "react-hot-toast/headless";
import { classNames } from "../../components";

/** @brief How long a dismissed toast stays in the page, so it can fade out. */
const REMOVE_DELAY_MS = 300;

/**
 * @brief Shows the toasts in the bottom right corner.
 *
 * The library's own Toaster injects a style element, which the Content Security Policy blocks.
 */
export function Toaster(): ReactElement
{
    const { toasts, handlers } = useToaster({ removeDelay: REMOVE_DELAY_MS });

    return (
        <div
            className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col-reverse items-end gap-2"
            onMouseEnter={handlers.startPause}
            onMouseLeave={handlers.endPause}
        >
            {toasts.map((item) => (
                <div
                    key={item.id}
                    className={classNames(
                        "flex max-w-[350px] items-center gap-2 rounded-lg bg-[#333] px-4 py-3 text-white shadow-lg",
                        "transition duration-300 motion-reduce:transition-none starting:translate-y-4 starting:opacity-0",
                        item.visible ? "pointer-events-auto" : "translate-y-4 opacity-0",
                    )}
                >
                    {item.icon}
                    <div {...item.ariaProps}>{resolveValue(item.message, item)}</div>
                </div>
            ))}
        </div>
    );
}
