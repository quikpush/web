// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

export {
    deleteAccount,
    login,
    logout,
    register,
    validate,
    type ApiFailure,
    type DeleteAccountResult,
    type LoginResult,
    type LogoutResult,
    type RegisterResult,
    type Rejected,
    type Unauthorized,
    type ValidateResult,
} from "./authApi";
export {
    DEFAULT_API_BASE_URL,
    REQUEST_TIMEOUT_MS,
    apiBaseUrl,
    type Unavailable,
    type Unexpected,
} from "./send";
export { fetchOpenApi, openApiUrl, type OpenApiLanguage, type OpenApiResult } from "./openApi";
