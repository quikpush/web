// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

export { commonStrings, type CommonStrings } from "./common";
export { defineStrings, formatString, type Strings, type StringTree, type Widen } from "./defineStrings";
export { I18nProvider, useCommon, useDocumentMeta, useLanguage, useStrings, type I18nProviderProps, type LanguageContextValue } from "./I18nContext";
export {
    DEFAULT_LANGUAGE,
    LANGUAGES,
    LANGUAGE_NAMES,
    LANGUAGE_STORAGE_KEY,
    detectLanguage,
    isLanguage,
    readStoredLanguage,
    resolveInitialLanguage,
    storeLanguage,
    type Language,
} from "./language";
