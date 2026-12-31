// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement, type ReactNode } from "react";

const LINK_PATTERN = /\[([^\]]+)\]\((\w+)\)/g;
const LINK_CLASSES = "text-accent underline underline-offset-2 hover:text-white";

/** @brief Props of RichText. */
export interface RichTextProps
{
    /** @brief Text that may hold [label](key) markers. */
    readonly text: string;
    /** @brief Where each key leads. */
    readonly links: Readonly<Record<string, string>>;
}

/**
 * @brief Shows text with its [label](key) markers as links. Unknown keys stay plain text.
 */
export function RichText({ text, links }: RichTextProps): ReactElement
{
    const nodes: ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(LINK_PATTERN))
    {
        const [whole, label, key] = match;
        const href = key === undefined ? undefined : links[key];
        if (label === undefined || href === undefined)
        {
            continue;
        }
        nodes.push(text.slice(last, match.index));
        const external = href.startsWith("https://");
        nodes.push(
            <a
                key={match.index}
                href={href}
                className={LINK_CLASSES}
                {...(external ? { rel: "noopener noreferrer" } : {})}
            >
                {label}
            </a>,
        );
        last = match.index + whole.length;
    }
    nodes.push(text.slice(last));
    return <>{nodes}</>;
}
