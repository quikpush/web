// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { LANGUAGES, LANGUAGE_NAMES, useCommon, useLanguage } from "../i18n";
import { classNames } from "./classNames";

/**
 * @brief Two-button language switcher. The choice is stored in localStorage and overrides the browser language.
 */
export function LanguageSwitcher({ className }: { readonly className?: string | undefined }): ReactElement
{
    const common = useCommon();
    const { language, setLanguage } = useLanguage();
    return (
        <div role="group" aria-label={common.language.label} className={classNames("inline-flex rounded-control border border-line-strong p-0.5", className)}>
            {LANGUAGES.map((code) => (
                <button
                    key={code}
                    type="button"
                    lang={code}
                    aria-pressed={language === code}
                    aria-label={LANGUAGE_NAMES[code]}
                    onClick={() =>
                    {
                        setLanguage(code);
                    }}
                    className={classNames(
                        "h-8 rounded-[0.5rem] px-2.5 text-xs font-semibold uppercase tracking-wide transition-colors",
                        language === code ? "bg-brand text-white" : "text-ink-muted hover:bg-white/5 hover:text-ink",
                    )}
                >
                    {code}
                </button>
            ))}
        </div>
    );
}
