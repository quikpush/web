// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Alert, Container } from "../../components";
import { useStrings } from "../../i18n";
import { strings } from "./strings";

/**
 * @brief The features that exist today, and a plain statement of platform support.
 */
export function FeaturesSection(): ReactElement
{
    const text = useStrings(strings).features;
    return (
        <section id="features" aria-labelledby="features-heading" className="border-t border-line py-20">
            <Container width="wide">
                <h2 id="features-heading" className="text-3xl font-semibold tracking-tight">{text.heading}</h2>
                <p className="mt-3 max-w-2xl text-ink-muted">{text.intro}</p>
                <Alert variant="info" title={text.statusTitle} className="mt-6 max-w-3xl">
                    {text.statusBody}
                </Alert>
                <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {text.items.map((item) => (
                        <li key={item.title} className="rounded-card border border-line bg-surface p-5">
                            <h3 className="font-semibold">{item.title}</h3>
                            <p className="mt-2 text-sm text-ink-muted">{item.body}</p>
                        </li>
                    ))}
                </ul>
            </Container>
        </section>
    );
}
