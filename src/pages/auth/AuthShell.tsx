// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement, type ReactNode } from "react";
import { useStrings } from "../../i18n";
import { Container } from "../../components";
import { authStrings } from "./strings";

/** @brief Props of AuthShell. */
export interface AuthShellProps
{
    /** @brief The h1 of the page, shown in the left panel. */
    readonly headline: string;
    /** @brief A short sentence under the headline. */
    readonly text: string;
    /** @brief The title of the card on the right, an h2. */
    readonly cardTitle: string;
    /** @brief One line under the card title. */
    readonly cardText: string;
    /** @brief The form, notices and links inside the card. */
    readonly children: ReactNode;
}

/**
 * @brief The two-column layout of the login and register pages: an introduction on the left, the form card on the right.
 */
export function AuthShell({ headline, text, cardTitle, cardText, children }: AuthShellProps): ReactElement
{
    const shared = useStrings(authStrings);
    return (
        <Container width="wide" className="grid grid-cols-1 gap-6 py-10 md:grid-cols-2 md:py-16">
            <section className="flex flex-col justify-center rounded-card border border-line bg-surface p-8 sm:p-10">
                <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-accent">{shared.panelLabel}</p>
                <h1 className="mb-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{headline}</h1>
                <p className="mb-8 text-ink-muted">{text}</p>
                <ul className="space-y-3 text-sm text-ink-muted">
                    {shared.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-3">
                            <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />
                            <span>{bullet}</span>
                        </li>
                    ))}
                </ul>
            </section>
            <section className="flex items-center justify-center">
                <div className="w-full max-w-md rounded-card border border-line bg-surface-raised p-8 shadow-glow">
                    <h2 className="mb-2 text-2xl font-semibold tracking-tight">{cardTitle}</h2>
                    <p className="mb-6 text-sm text-ink-muted">{cardText}</p>
                    {children}
                </div>
            </section>
        </Container>
    );
}
