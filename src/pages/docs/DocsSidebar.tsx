// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { ChevronDown } from "lucide-react";
import { useState, type ReactElement } from "react";
import { classNames } from "../../components";
import { useStrings } from "../../i18n";
import { DOC_PATHS, PAGE_PATHS, type DocName } from "../../navigation";
import { SIDEBAR } from "./sidebar";
import { strings } from "./strings";

const MENU_ID = "docs-menu";

function linkClasses(current: boolean): string
{
    return classNames(
        "block rounded-control px-3 py-2 text-sm transition-colors",
        current ? "bg-brand/15 font-medium text-accent" : "text-ink-muted hover:bg-white/5 hover:text-ink",
    );
}

/**
 * @brief The sidebar of the documentation: the overview, then the entries in categories that can be collapsed.
 * On small screens it is behind a menu button.
 * @param doc The entry being shown, or null on the overview.
 */
export function DocsSidebar({ doc }: { readonly doc: DocName | null }): ReactElement
{
    const text = useStrings(strings);
    const [open, setOpen] = useState(false);

    return (
        <aside className="border-b border-line py-4 lg:border-b-0 lg:border-r lg:py-0">
            <button
                type="button"
                aria-expanded={open}
                aria-controls={MENU_ID}
                className="flex w-full items-center justify-between rounded-control border border-line-strong px-3 py-2 text-sm lg:hidden"
                onClick={() =>
                {
                    setOpen((value) => !value);
                }}
            >
                {text.menu}
                <ChevronDown className={classNames("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
            </button>
            <nav
                id={MENU_ID}
                aria-label={text.heading}
                className={classNames(
                    "mt-3 lg:sticky lg:top-16 lg:mt-0 lg:block lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto lg:py-8 lg:pl-1 lg:pr-4",
                    !open && "hidden",
                )}
            >
                <ul className="space-y-1">
                    <li>
                        <a href={PAGE_PATHS.docs} className={linkClasses(doc === null)} aria-current={doc === null ? "page" : undefined}>
                            {text.heading}
                        </a>
                    </li>
                    {SIDEBAR.map((category) => (
                        <li key={category.name}>
                            <details open className="group">
                                <summary className="flex cursor-pointer list-none items-center justify-between rounded-control px-3 py-2 text-sm font-medium text-ink hover:bg-white/5 [&::-webkit-details-marker]:hidden">
                                    {text.categories[category.name]}
                                    <ChevronDown className="size-4 -rotate-90 transition-transform group-open:rotate-0" aria-hidden="true" />
                                </summary>
                                <ul className="mt-1 space-y-1 pl-3">
                                    {category.docs.map((name) => (
                                        <li key={name}>
                                            <a href={DOC_PATHS[name]} className={linkClasses(name === doc)} aria-current={name === doc ? "page" : undefined}>
                                                {text.docs[name].title}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                        </li>
                    ))}
                </ul>
            </nav>
        </aside>
    );
}
