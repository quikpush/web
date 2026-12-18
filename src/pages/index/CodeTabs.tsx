// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { classNames } from "../../components";
import { type CodeSample } from "./codeSamples";
import { highlight } from "./highlight";

/** @brief Text of CodeTabs, already translated. */
export interface CodeTabsLabels
{
    /** @brief Accessible name of the tab list. */
    readonly tabsLabel: string;
    readonly copy: string;
    readonly copied: string;
    readonly copyFailed: string;
    /** @brief Accessible name of the copy button. */
    readonly copyLabel: string;
}

/** @brief Props of CodeTabs. */
export interface CodeTabsProps
{
    readonly samples: readonly CodeSample[];
    readonly labels: CodeTabsLabels;
}

type CopyState = "idle" | "copied" | "failed";

/** @brief How long the copy feedback stays, in milliseconds. */
const FEEDBACK_MS = 2000;

/**
 * @brief Code samples in accessible tabs: arrow keys, Home and End move between them, and a button copies the shown one.
 */
export function CodeTabs({ samples, labels }: CodeTabsProps): ReactElement | null
{
    const baseId = useId();
    const [activeIndex, setActiveIndex] = useState(0);
    const [copyState, setCopyState] = useState<CopyState>("idle");
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => () =>
    {
        clearTimeout(resetTimer.current);
    }, []);

    const active = samples[activeIndex];
    if (active === undefined)
    {
        return null;
    }
    const panelId = `${baseId}-panel`;
    const tabId = (index: number): string => `${baseId}-tab-${String(index)}`;

    const select = (index: number, moveFocus: boolean): void =>
    {
        setActiveIndex(index);
        clearTimeout(resetTimer.current);
        setCopyState("idle");
        if (moveFocus)
        {
            tabRefs.current[index]?.focus();
        }
    };

    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void =>
    {
        const last = samples.length - 1;
        let next: number;
        switch (event.key)
        {
            case "ArrowRight":
                next = index === last ? 0 : index + 1;
                break;
            case "ArrowLeft":
                next = index === 0 ? last : index - 1;
                break;
            case "Home":
                next = 0;
                break;
            case "End":
                next = last;
                break;
            default:
                return;
        }
        event.preventDefault();
        select(next, true);
    };

    const copy = async (): Promise<void> =>
    {
        let result: CopyState;
        try
        {
            await navigator.clipboard.writeText(active.code);
            result = "copied";
        }
        catch
        {
            result = "failed";
        }
        setCopyState(result);
        clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() =>
        {
            setCopyState("idle");
        }, FEEDBACK_MS);
    };

    const copyTexts: Readonly<Record<CopyState, string>> = { idle: labels.copy, copied: labels.copied, failed: labels.copyFailed };
    const copyText = copyTexts[copyState];

    return (
        <div className="min-w-0 overflow-hidden rounded-card border border-line-strong bg-surface shadow-glow">
            <div className="flex items-center gap-2 border-b border-line bg-surface-raised/60 pr-2">
                <div
                    role="tablist"
                    aria-label={labels.tabsLabel}
                    className="flex min-w-0 flex-1 gap-1 overflow-x-auto px-2 py-2"
                >
                    {samples.map((sample, index) => (
                        <button
                            key={sample.id}
                            ref={(element) =>
                            {
                                tabRefs.current[index] = element;
                            }}
                            type="button"
                            role="tab"
                            id={tabId(index)}
                            aria-selected={index === activeIndex}
                            aria-controls={panelId}
                            tabIndex={index === activeIndex ? 0 : -1}
                            onClick={() =>
                            {
                                select(index, false);
                            }}
                            onKeyDown={(event) =>
                            {
                                onKeyDown(event, index);
                            }}
                            className={classNames(
                                "shrink-0 rounded-control px-3 py-1.5 font-mono text-sm transition-colors",
                                index === activeIndex ? "bg-brand text-white" : "text-ink-muted hover:bg-white/5 hover:text-ink",
                            )}
                        >
                            {sample.label}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    aria-label={labels.copyLabel}
                    onClick={() =>
                    {
                        void copy();
                    }}
                    className="shrink-0 rounded-control border border-line-strong px-3 py-1.5 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
                >
                    {copyText}
                </button>
                <span role="status" className="sr-only">{copyState === "idle" ? "" : copyText}</span>
            </div>
            <div role="tabpanel" id={panelId} aria-labelledby={tabId(activeIndex)} tabIndex={0} className="overflow-x-auto">
                <pre className="w-max min-w-full p-5 font-mono text-sm leading-relaxed text-ink"><code>{highlight(active.code, active.commentStyle)}</code></pre>
            </div>
        </div>
    );
}
