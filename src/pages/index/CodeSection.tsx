// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container } from "../../components";
import { useStrings } from "../../i18n";
import { PAGE_PATHS } from "../../navigation";
import { CodeTabs } from "./CodeTabs";
import { CODE_SAMPLES } from "./codeSamples";
import { strings } from "./strings";

/**
 * @brief The code sample section: one request in eight languages and the answer to expect.
 */
export function CodeSection(): ReactElement
{
    const text = useStrings(strings).code;
    return (
        <section id="send-a-push" aria-labelledby="code-heading" className="border-t border-line py-20">
            <Container>
                <h2 id="code-heading" className="text-3xl font-semibold tracking-tight">{text.heading}</h2>
                <p className="mt-3 max-w-2xl text-ink-muted">{text.intro}</p>
                <div className="mt-8 min-w-0">
                    <CodeTabs
                        samples={CODE_SAMPLES}
                        labels={{
                            tabsLabel: text.tabsLabel,
                            copy: text.copy,
                            copied: text.copied,
                            copyFailed: text.copyFailed,
                            copyLabel: text.copyLabel,
                        }}
                    />
                </div>
                <p className="mt-4 text-sm text-ink-dim">{text.placeholders}</p>
                <p className="mt-2 text-sm text-ink-muted">{text.dataNote}</p>
                <p className="mt-4 text-sm text-ink-muted">
                    {text.responseLabel}{" "}
                    <code className="rounded bg-surface-raised px-1.5 py-0.5 font-mono text-ink">{text.responseStatus} {"{\"status\":\"accepted\"}"}</code>
                </p>
                <p className="mt-4 text-sm">
                    <a className="text-accent underline underline-offset-4 hover:text-ink" href={PAGE_PATHS.api}>{text.apiReference}</a>
                </p>
            </Container>
        </section>
    );
}
