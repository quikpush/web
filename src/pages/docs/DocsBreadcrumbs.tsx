// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { ChevronRight, House } from "lucide-react";
import { type ReactElement } from "react";
import { useStrings } from "../../i18n";
import { HOME_PATH, PAGE_PATHS, type DocName } from "../../navigation";
import { categoryOf } from "./sidebar";
import { strings } from "./strings";

const LINK_CLASSES = "rounded-control transition-colors hover:text-accent";

function Separator(): ReactElement
{
    return <ChevronRight className="size-4 shrink-0 text-ink-dim" aria-hidden="true" />;
}

/**
 * @brief The path to the current documentation page: home, documentation, category, entry.
 * @param doc The entry being shown, or null on the overview.
 */
export function DocsBreadcrumbs({ doc }: { readonly doc: DocName | null }): ReactElement
{
    const text = useStrings(strings);
    const category = doc === null ? null : categoryOf(doc);
    return (
        <nav aria-label={text.breadcrumbs}>
            <ol className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                <li className="flex">
                    <a href={HOME_PATH} aria-label={text.home} className={`inline-flex ${LINK_CLASSES}`}>
                        <House className="size-4" aria-hidden="true" />
                    </a>
                </li>
                <li className="flex items-center gap-2">
                    <Separator />
                    {doc === null
                        ? <span aria-current="page" className="font-medium text-accent">{text.heading}</span>
                        : <a href={PAGE_PATHS.docs} className={LINK_CLASSES}>{text.heading}</a>}
                </li>
                {category !== null && (
                    <li className="flex items-center gap-2"><Separator />{text.categories[category]}</li>
                )}
                {doc !== null && (
                    <li className="flex items-center gap-2">
                        <Separator />
                        <span aria-current="page" className="font-medium text-accent">{text.docs[doc].title}</span>
                    </li>
                )}
            </ol>
        </nav>
    );
}
