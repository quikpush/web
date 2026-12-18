// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container, LinkButton } from "../../components";
import { useStrings } from "../../i18n";
import { EXTERNAL_LINKS, PAGE_PATHS } from "../../navigation";
import { PhoneMock } from "./PhoneMock";
import { strings } from "./strings";

/**
 * @brief The hero: badge, headline, subhead, buttons and the phone illustration, over a dot grid.
 */
export function HeroSection(): ReactElement
{
    const text = useStrings(strings).hero;
    return (
        <section aria-labelledby="hero-heading" className="relative overflow-hidden">
            <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0" />
            <Container width="wide" className="relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-2">
                <div>
                    <span className="inline-block rounded-full border border-accent/30 bg-brand/10 px-3 py-1 font-mono text-xs text-accent">
                        {text.badge}
                    </span>
                    <h1 id="hero-heading" className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
                        <span className="block">{text.titleLine1}</span>
                        <span className="block text-accent">{text.titleLine2}</span>
                    </h1>
                    <p className="mt-6 max-w-xl text-lg text-ink-muted">{text.subtitle}</p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <LinkButton href={PAGE_PATHS.register} size="lg">{text.createAccount}</LinkButton>
                        <LinkButton href={EXTERNAL_LINKS.github} variant="secondary" size="lg">{text.viewOnGithub}</LinkButton>
                    </div>
                </div>
                <PhoneMock />
            </Container>
        </section>
    );
}
