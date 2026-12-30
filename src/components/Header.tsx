// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState, type ReactElement } from "react";
import { useCommon } from "../i18n";
import { EXTERNAL_LINKS, HOME_PATH, PAGE_PATHS, SECTION_LINKS } from "../navigation";
import { signOut } from "../session/actions";
import { useSession } from "../session/useSession";
import { Button, LinkButton } from "./Button";
import { classNames } from "./classNames";
import { Container } from "./Container";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

const MENU_ID = "site-menu";

const LINK_CLASSES = "rounded-control px-3 py-2 lg:px-2 text-sm text-ink-muted transition-colors hover:text-ink";

/**
 * @brief The site header: logo, section links, language switcher and the sign in or dashboard actions.
 * On small screens the links collapse behind a menu button that sets aria-expanded.
 */
export function Header(): ReactElement
{
    const common = useCommon();
    const session = useSession();
    const [open, setOpen] = useState(false);
    const [signingOut, setSigningOut] = useState(false);

    useEffect(() =>
    {
        if (!open)
        {
            return undefined;
        }
        const onKeyDown = (event: KeyboardEvent): void =>
        {
            if (event.key === "Escape")
            {
                setOpen(false);
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () =>
        {
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    const handleLogOut = (): void =>
    {
        setSigningOut(true);
        void signOut();
    };

    return (
        <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur">
            <Container width="wide" className="relative flex items-center justify-between gap-4 py-3">
                <a href={HOME_PATH} className="inline-flex rounded-control" aria-label={common.brand}>
                    <Logo />
                </a>

                <button
                    type="button"
                    className="inline-flex size-10 items-center justify-center rounded-control border border-line-strong text-ink lg:hidden"
                    aria-expanded={open}
                    aria-controls={MENU_ID}
                    aria-label={open ? common.nav.closeMenu : common.nav.openMenu}
                    onClick={() =>
                    {
                        setOpen((value) => !value);
                    }}
                >
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
                        {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                    </svg>
                </button>

                <div
                    id={MENU_ID}
                    className={classNames(
                        "absolute inset-x-0 top-full flex-col gap-4 border-b border-line bg-canvas p-4",
                        "lg:static lg:flex lg:flex-1 lg:flex-row lg:items-center lg:justify-between lg:border-0 lg:bg-transparent lg:p-0",
                        open ? "flex" : "hidden",
                    )}
                >
                    <nav aria-label={common.nav.label}>
                        <ul className="flex flex-col gap-1 lg:flex-row lg:items-center lg:justify-center lg:pl-2">
                            <li><a className={LINK_CLASSES} href={SECTION_LINKS.features}>{common.nav.features}</a></li>
                            <li><a className={LINK_CLASSES} href={SECTION_LINKS.howItWorks}>{common.nav.howItWorks}</a></li>
                            <li><a className={LINK_CLASSES} href={SECTION_LINKS.openSource}>{common.nav.openSource}</a></li>
                            <li><a className={LINK_CLASSES} href={PAGE_PATHS.docs}>{common.nav.docs}</a></li>
                            <li><a className={LINK_CLASSES} href={PAGE_PATHS.api}>{common.nav.api}</a></li>
                            <li><a className={LINK_CLASSES} href={EXTERNAL_LINKS.github} rel="noopener noreferrer">{common.nav.github}</a></li>
                        </ul>
                    </nav>

                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <LanguageSwitcher />
                        {session === null
                            ? (
                                <>
                                    <LinkButton href={PAGE_PATHS.login} variant="ghost" size="sm">{common.auth.signIn}</LinkButton>
                                    <LinkButton href={PAGE_PATHS.register} variant="primary" size="sm">{common.auth.createAccount}</LinkButton>
                                </>
                            )
                            : (
                                <>
                                    <LinkButton href={PAGE_PATHS.dashboard} variant="ghost" size="sm">{common.auth.dashboard}</LinkButton>
                                    <Button variant="secondary" size="sm" onClick={handleLogOut} disabled={signingOut}>{common.auth.logOut}</Button>
                                </>
                            )}
                    </div>
                </div>
            </Container>
        </header>
    );
}
