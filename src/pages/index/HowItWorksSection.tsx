// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container } from "../../components";
import { useStrings } from "../../i18n";
import { strings } from "./strings";

/**
 * @brief How it works: your backend, QuikPush, your devices.
 */
export function HowItWorksSection(): ReactElement
{
    const text = useStrings(strings).how;
    return (
        <section id="how-it-works" aria-labelledby="how-heading" className="border-t border-line py-20">
            <Container width="wide">
                <h2 id="how-heading" className="text-3xl font-semibold tracking-tight">{text.heading}</h2>
                <ol className="mt-10 grid gap-6 md:grid-cols-3">
                    {text.steps.map((step, index) => (
                        <li key={step.title} className="rounded-card border border-line bg-surface p-6">
                            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand-gradient font-mono text-sm text-white">
                                {index + 1}
                            </span>
                            <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                            <p className="mt-2 text-ink-muted">{step.body}</p>
                        </li>
                    ))}
                </ol>
            </Container>
        </section>
    );
}
