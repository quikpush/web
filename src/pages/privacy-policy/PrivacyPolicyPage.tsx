// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement, type ReactNode } from "react";
import { Container, Layout } from "../../components";
import { useStrings } from "../../i18n";
import { strings } from "./strings";

/** @brief Where the [label](key) links of the policy text lead. */
const LINKS: Readonly<Record<string, string>> = {
    mail: "mailto:privacy@quikpu.sh",
    history: "https://github.com/quikpush/web/commits/master/src/pages/privacy-policy",
    dashboard: "/dashboard.html",
    cai: "https://www.cai.gouv.qc.ca/",
    opc: "https://www.priv.gc.ca/",
    github: "https://github.com/quikpush",
};

const LINK_PATTERN = /\[([^\]]+)\]\((\w+)\)/g;
const LINK_CLASSES = "text-accent underline underline-offset-2 hover:text-white";

/**
 * @brief Turns text with [label](key) markers into text and links. Unknown keys stay plain text.
 */
function renderRich(text: string): ReactNode[]
{
    const nodes: ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(LINK_PATTERN))
    {
        const [whole, label, key] = match;
        const href = key === undefined ? undefined : LINKS[key];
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
    return nodes;
}

/**
 * @brief The Privacy policy page: summary, table of contents and numbered sections.
 */
export function PrivacyPolicyPage(): ReactElement
{
    const text = useStrings(strings);
    return (
        <Layout title={text.title} description={text.description}>
            <Container className="py-12 sm:py-16">
                <h1 className="text-3xl font-semibold tracking-tight">{text.heading}</h1>
                <p className="mt-3 font-mono text-sm text-ink-dim">
                    {text.effective}
                    <span aria-hidden="true"> | </span>
                    <br className="sm:hidden" />
                    {text.updated}
                </p>

                <section
                    aria-labelledby="summary-heading"
                    className="mt-8 max-w-prose rounded-card border border-accent/30 bg-brand/10 p-5"
                >
                    <h2 id="summary-heading" className="text-lg font-semibold text-accent">{text.summaryTitle}</h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-ink">
                        {text.summary.map((line) => <li key={line}>{line}</li>)}
                    </ul>
                </section>

                <nav aria-labelledby="toc-heading" className="mt-8 max-w-prose">
                    <h2 id="toc-heading" className="text-lg font-semibold">{text.tocLabel}</h2>
                    <ol className="mt-3 list-decimal space-y-1 pl-6 text-ink-muted marker:text-ink-dim">
                        {text.sections.map((item) => (
                            <li key={item.id}>
                                <a href={`#${item.id}`} className={LINK_CLASSES}>{item.title}</a>
                            </li>
                        ))}
                    </ol>
                </nav>

                <div className="mt-4">
                    {text.sections.map((item, index) => (
                        <section key={item.id} aria-labelledby={item.id} className="mt-10">
                            <h2 id={item.id} className="scroll-mt-24 text-xl font-semibold tracking-tight">
                                {`${index + 1}. ${item.title}`}
                            </h2>
                            <div className="mt-3 space-y-3 leading-relaxed text-ink-muted">
                                {item.intro.map((paragraph) => (
                                    <p key={paragraph} className="max-w-prose">{renderRich(paragraph)}</p>
                                ))}
                                {item.items.length > 0 && (
                                    <ul className="max-w-prose list-disc space-y-2 pl-6">
                                        {item.items.map((entry) => <li key={entry}>{renderRich(entry)}</li>)}
                                    </ul>
                                )}
                                {item.table.rows.length > 0 && (
                                    <div
                                        role="region"
                                        tabIndex={0}
                                        aria-label={item.table.caption}
                                        className="overflow-x-auto rounded-card border border-line bg-surface"
                                    >
                                        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">{item.table.caption}</caption>
                                            <thead className="bg-surface-raised text-ink">
                                                <tr>
                                                    {item.table.head.map((cell) => (
                                                        <th key={cell} scope="col" className="px-4 py-3 font-semibold">{cell}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {item.table.rows.map((row) => (
                                                    <tr key={row.join("|")} className="border-t border-line align-top">
                                                        {row.map((cell, column) => (
                                                            column === 0
                                                                ? <th key={cell} scope="row" className="px-4 py-3 font-medium text-ink">{cell}</th>
                                                                : <td key={cell} className="px-4 py-3">{cell}</td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                                {item.after.map((paragraph) => (
                                    <p key={paragraph} className="max-w-prose">{renderRich(paragraph)}</p>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </Container>
        </Layout>
    );
}
