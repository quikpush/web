// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container, Layout } from "../../components";
import { useStrings } from "../../i18n";
import { strings } from "./strings";

/**
 * @brief The documentation page: every entry is a section with its own anchor.
 */
export function DocsPage(): ReactElement
{
    const text = useStrings(strings);
    return (
        <Layout title={text.title} description={text.description}>
            <Container className="py-12 sm:py-16">
                <h1 className="text-3xl font-semibold tracking-tight">{text.heading}</h1>
                {text.entries.map((entry) => (
                    <section key={entry.id} aria-labelledby={entry.id} className="mt-10">
                        <h2 id={entry.id} className="scroll-mt-24 text-xl font-semibold tracking-tight">{entry.title}</h2>
                        <div className="mt-3 max-w-prose space-y-3 leading-relaxed text-ink-muted">
                            {entry.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                        </div>
                    </section>
                ))}
            </Container>
        </Layout>
    );
}
