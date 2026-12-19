// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/// <reference types="vite/client" />

interface ImportMetaEnv
{
    /** @brief Base URL of the QuikPush API, without a trailing slash. */
    readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta
{
    readonly env: ImportMetaEnv;
}
