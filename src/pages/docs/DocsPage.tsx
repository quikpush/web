// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container, Layout, RichText } from "../../components";
import { formatString, useStrings } from "../../i18n";
import { DOC_PATHS, EXTERNAL_LINKS, PAGE_PATHS, type DocName } from "../../navigation";
import { DocsBreadcrumbs } from "./DocsBreadcrumbs";
import { DocsSidebar } from "./DocsSidebar";
import { SIDEBAR } from "./sidebar";
import { strings } from "./strings";

/** Where the [label](key) links of the documentation text lead. */
const LINKS: Readonly<Record<string, string>> = {
    monitor: EXTERNAL_LINKS.uptimeKumaMonitor,
    tokens: `${PAGE_PATHS.dashboard}#keys`,
};

function DocsOverview(): ReactElement
{
    const text = useStrings(strings);
    return (
        <>
            <h1 className="text-3xl font-semibold tracking-tight">{text.heading}</h1>
            <p className="mt-4 text-ink-muted">{text.intro}</p>
            {SIDEBAR.map((category) => (
                <section key={category.name} aria-labelledby={`category-${category.name}`} className="mt-10">
                    <h2 id={`category-${category.name}`} className="text-xl font-semibold tracking-tight">{text.categories[category.name]}</h2>
                    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                        {category.docs.map((name) => (
                            <li key={name}>
                                <a href={DOC_PATHS[name]} className="block h-full rounded-card border border-line bg-surface p-5 transition-colors hover:border-accent/50">
                                    <span className="font-medium text-ink">{text.docs[name].title}</span>
                                    <span className="mt-2 block text-sm text-ink-muted">{text.docs[name].description}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </>
    );
}

function DocArticle({ doc }: { readonly doc: DocName }): ReactElement
{
    const { title, paragraphs, steps } = useStrings(strings).docs[doc];
    return (
        <>
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <div className="mt-6 space-y-4 leading-relaxed text-ink-muted">
                {paragraphs.map((paragraph) => <p key={paragraph}><RichText text={paragraph} links={LINKS} /></p>)}
                {steps.length > 0 && (
                    <ol className="list-decimal space-y-3 pl-6 marker:text-ink-dim">
                        {steps.map((step) => <li key={step} className="pl-1"><RichText text={step} links={LINKS} /></li>)}
                    </ol>
                )}
            </div>
        </>
    );
}

/**
 * @brief A page of the documentation: the sidebar, the breadcrumbs and the content.
 * @param doc The entry to show, or null for the overview that lists them all.
 */
export function DocsPage({ doc }: { readonly doc: DocName | null }): ReactElement
{
    const text = useStrings(strings);
    const { title, description } = doc === null ? { title: text.heading, description: text.description } : text.docs[doc];
    return (
        <Layout title={formatString(text.title, { title })} description={description}>
            <Container width="wide" className="lg:grid lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[16rem_minmax(0,1fr)]">
                <DocsSidebar doc={doc} />
                <div className="py-8 lg:pl-10">
                    <DocsBreadcrumbs doc={doc} />
                    <article className="mt-6 max-w-prose">
                        {doc === null ? <DocsOverview /> : <DocArticle doc={doc} />}
                    </article>
                </div>
            </Container>
        </Layout>
    );
}
