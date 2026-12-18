// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { createContext, useContext, useEffect, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { commonStrings, type CommonStrings } from "./common";
import { type Strings } from "./defineStrings";
import { DEFAULT_LANGUAGE, resolveInitialLanguage, storeLanguage, type Language } from "./language";

/** @brief What useLanguage returns. */
export interface LanguageContextValue
{
    readonly language: Language;
    /** @brief Switches language, stores the choice and updates the page. */
    readonly setLanguage: (language: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
    language: DEFAULT_LANGUAGE,
    setLanguage: () => undefined,
});

/** @brief Props of I18nProvider. */
export interface I18nProviderProps
{
    readonly children: ReactNode;
    /** @brief Forces the first language, used by tests. Defaults to the stored choice, then the browser. */
    readonly initialLanguage?: Language | undefined;
}

/**
 * @brief Provides the current language and keeps document.documentElement.lang in step with it.
 */
export function I18nProvider({ children, initialLanguage }: I18nProviderProps): ReactElement
{
    const [language, setLanguageState] = useState<Language>(() => initialLanguage ?? resolveInitialLanguage());

    useEffect(() =>
    {
        document.documentElement.lang = language;
    }, [language]);

    const value = useMemo<LanguageContextValue>(() => ({
        language,
        setLanguage: (next: Language): void =>
        {
            storeLanguage(next);
            setLanguageState(next);
        },
    }), [language]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

/**
 * @brief Reads the current language and the function that changes it.
 */
export function useLanguage(): LanguageContextValue
{
    return useContext(LanguageContext);
}

/**
 * @brief Picks the dictionary of the current language.
 * @param strings The dictionaries made with defineStrings.
 */
export function useStrings<T>(strings: Strings<T>): T
{
    const { language } = useLanguage();
    return strings[language];
}

/**
 * @brief Returns the shared text (header, footer, notices) in the current language.
 */
export function useCommon(): CommonStrings
{
    return useStrings(commonStrings);
}

/**
 * @brief Sets document.title, and optionally the meta description, while the calling component is mounted.
 * @param title The full page title.
 * @param description Optional meta description in the current language.
 */
export function useDocumentMeta(title: string, description?: string): void
{
    useEffect(() =>
    {
        document.title = title;
        if (description !== undefined)
        {
            document.querySelector('meta[name="description"]')?.setAttribute("content", description);
        }
    }, [title, description]);
}
