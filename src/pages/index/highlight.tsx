// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { Fragment, type ReactElement } from "react";
import { type CommentStyle } from "./codeSamples";

const STRING_PATTERN = "\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'";

const PATTERNS: Readonly<Record<CommentStyle, string>> = {
    hash: `(#[^\\n]*)|(${STRING_PATTERN})`,
    slash: `(//[^\\n]*)|(${STRING_PATTERN})`,
};

/**
 * @brief Splits code into plain text, comments and strings, and wraps the last two in coloured spans.
 * It is deliberately simple: no language grammar, no dependency.
 * @param code The source text.
 * @param commentStyle How comments start in this language.
 */
export function highlight(code: string, commentStyle: CommentStyle): ReactElement[]
{
    const parts: ReactElement[] = [];
    const pattern = new RegExp(PATTERNS[commentStyle], "g");
    let last = 0;
    for (const match of code.matchAll(pattern))
    {
        if (match.index > last)
        {
            parts.push(<Fragment key={parts.length}>{code.slice(last, match.index)}</Fragment>);
        }
        const isComment = match[1] !== undefined;
        parts.push(
            <span key={parts.length} className={isComment ? "text-ink-dim" : "text-success-ink"}>{match[0]}</span>,
        );
        last = match.index + match[0].length;
    }
    if (last < code.length)
    {
        parts.push(<Fragment key={parts.length}>{code.slice(last)}</Fragment>);
    }
    return parts;
}
