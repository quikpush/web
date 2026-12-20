// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import SwaggerUI from "swagger-ui-react";
import { docsPlugin } from "./docsPlugin";

const PLUGINS = [docsPlugin];

/** @brief No operation can be sent, which also hides "Try it out". */
const NO_METHODS: [] = [];

/** @brief Props of ApiReference. */
export interface ApiReferenceProps
{
    /** @brief The OpenAPI document, as YAML. */
    readonly document: string;
}

/**
 * @brief The API reference, drawn by Swagger UI. Keep it mounted and change `document` to switch language:
 * Swagger UI caches its schema views with the first instance on a page, so a second one would show the old text.
 */
export function ApiReference({ document }: ApiReferenceProps): ReactElement
{
    return (
        <SwaggerUI
            spec={document}
            layout="DocsLayout"
            plugins={PLUGINS}
            supportedSubmitMethods={NO_METHODS}
        />
    );
}
