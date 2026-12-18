// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container } from "../../components";
import { useStrings } from "../../i18n";
import { EXTERNAL_LINKS } from "../../navigation";
import { strings } from "./strings";

const LINK_CLASSES = "font-medium text-accent underline underline-offset-4 hover:text-white";

/**
 * @brief The open source section: licence, self-hosting with Docker and the repositories.
 */
export function OpenSourceSection(): ReactElement
{
    const text = useStrings(strings).openSource;
    const repos = [
        { href: EXTERNAL_LINKS.pushServer, ...text.repos.pushServer },
        { href: EXTERNAL_LINKS.androidApp, ...text.repos.androidApp },
        { href: EXTERNAL_LINKS.web, ...text.repos.web },
    ];
    return (
        <section id="open-source" aria-labelledby="open-source-heading" className="border-t border-line py-20">
            <Container>
                <h2 id="open-source-heading" className="text-3xl font-semibold tracking-tight">{text.heading}</h2>
                <p className="mt-3 max-w-2xl text-ink-muted">
                    {text.intro}{" "}
                    <a href={EXTERNAL_LINKS.license} className={LINK_CLASSES}>{text.licenseLink}</a>
                </p>
                <div className="mt-10 grid gap-8 md:grid-cols-2">
                    <div className="min-w-0">
                        <h3 className="text-lg font-semibold">{text.selfHostTitle}</h3>
                        <p className="mt-2 text-ink-muted">{text.selfHostBody}</p>
                        <p className="mt-4 text-sm text-ink-dim">{text.commandLabel}</p>
                        <div className="mt-2 overflow-x-auto rounded-control border border-line bg-surface">
                            <pre tabIndex={0} className="w-max min-w-full p-4 font-mono text-sm text-ink"><code>{text.command}</code></pre>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold">{text.reposTitle}</h3>
                        <ul className="mt-2 flex flex-col gap-3">
                            {repos.map((repo) => (
                                <li key={repo.href} className="rounded-card border border-line bg-surface p-4">
                                    <a href={repo.href} className={LINK_CLASSES}>
                                        <span className="font-mono">quikpush/{repo.name}</span>
                                    </a>
                                    <p className="mt-1 text-sm text-ink-muted">{repo.description}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </Container>
        </section>
    );
}
