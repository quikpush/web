// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { useCommon } from "../i18n";
import { EXTERNAL_LINKS, PAGE_PATHS } from "../navigation";
import { Container } from "./Container";
import { Logo } from "./Logo";

const LINK_CLASSES = "text-ink-muted underline-offset-4 transition-colors hover:text-accent hover:underline";

/**
 * @brief The site footer: privacy policy, GitHub repositories, copyright, licence and the required attribution.
 * The attribution and source link are an additional term of the licence (see NOTICE), so they are not translated and must stay.
 */
export function Footer(): ReactElement
{
    const common = useCommon();
    return (
        <footer className="border-t border-line bg-surface">
            <Container width="wide" className="grid gap-10 py-12 md:grid-cols-3">
                <div className="flex flex-col gap-3">
                    <Logo />
                    <p className="text-sm text-ink-dim">
                        Based on{" "}
                        <a className={LINK_CLASSES} href={EXTERNAL_LINKS.web} rel="noopener noreferrer">QuikPush Web</a>
                    </p>
                </div>
                <nav aria-label={common.footer.label} className="flex flex-col gap-2 text-sm">
                    <a className={LINK_CLASSES} href={PAGE_PATHS.docs}>{common.footer.docs}</a>
                    <a className={LINK_CLASSES} href={PAGE_PATHS.api}>{common.footer.api}</a>
                    <a className={LINK_CLASSES} href={PAGE_PATHS.privacyPolicy}>{common.footer.privacyPolicy}</a>
                    <a className={LINK_CLASSES} href={EXTERNAL_LINKS.web} rel="noopener noreferrer">{common.footer.sourceCode}</a>
                </nav>
                <nav aria-label={common.footer.repositories} className="flex flex-col gap-2 text-sm">
                    <a className={LINK_CLASSES} href={EXTERNAL_LINKS.github} rel="noopener noreferrer">GitHub</a>
                    <a className={LINK_CLASSES} href={EXTERNAL_LINKS.pushServer} rel="noopener noreferrer">push-server ({common.footer.pushServer})</a>
                    <a className={LINK_CLASSES} href={EXTERNAL_LINKS.androidApp} rel="noopener noreferrer">android-app ({common.footer.androidApp})</a>
                    <a className={LINK_CLASSES} href={EXTERNAL_LINKS.web} rel="noopener noreferrer">web ({common.footer.website})</a>
                </nav>
            </Container>
            <div className="border-t border-line">
                <Container width="wide" className="flex flex-col gap-2 py-6 text-sm text-ink-dim md:flex-row md:items-center md:justify-between">
                    <p>Copyright (c) 2026 Quik Push and contributors</p>
                    <p>
                        {common.footer.license}{" "}
                        <a className={LINK_CLASSES} href={EXTERNAL_LINKS.license} rel="noopener noreferrer">AGPL-3.0</a>
                    </p>
                </Container>
            </div>
        </footer>
    );
}
