// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ComponentType, type ReactElement } from "react";
import { useStrings } from "../../i18n";
import { highlight } from "../index/highlight";
import { DocsLayout } from "./DocsLayout";
import { strings } from "./strings";
import { withConstraintLabels, withLabels, withLabelsInBoundary, withNameLabel, type SwaggerProps } from "./translateLabels";

type Wrap = (original: unknown) => ComponentType<SwaggerProps>;

/** @brief Swagger UI components with text of their own. */
const LABELLED_COMPONENTS = [
    "CopyToClipboardBtn",
    "HighlightCode",
    "JSONSchema202012ExpandDeepButton",
    "JSONSchema202012KeywordAdditionalProperties",
    "JSONSchema202012KeywordAllOf",
    "JSONSchema202012KeywordAnyOf",
    "JSONSchema202012KeywordItems",
    "JSONSchema202012KeywordNot",
    "JSONSchema202012KeywordOneOf",
    "JSONSchema202012KeywordPropertyNames",
    "OAS31Models",
    "OperationTag",
    "headers",
    "modelExample",
    "operation",
    "parameterRow",
    "response",
] as const;

/**
 * @brief Marks an operation that needs a session token. It replaces the button that opens the login dialog.
 */
function TokenBadge(): ReactElement
{
    const text = useStrings(strings);
    return <span className="docs-token-badge">{text.needsToken}</span>;
}

/**
 * @brief Shows code with the colours of the landing page. Swagger UI's highlighter sets inline styles instead.
 */
function DocsCode({ children, className }: { readonly children?: unknown; readonly className?: string }): ReactElement
{
    const code = typeof children === "string" ? children : "";
    return <pre className={className} tabIndex={0}><code>{highlight(code, "slash")}</code></pre>;
}

function withDocsCode(): ComponentType<SwaggerProps>
{
    return DocsCode as ComponentType<SwaggerProps>;
}

/**
 * @brief The Swagger UI plugin that gives it the layout, code colours and translated labels of this site.
 */
export function docsPlugin(): object
{
    const wrapComponents: Record<string, Wrap> = {
        JSONSchema202012KeywordConstraint: withConstraintLabels,
        JSONSchema202012JSONViewer: withNameLabel,
        parameters: withLabelsInBoundary,
        responses: withLabelsInBoundary,
        SyntaxHighlighter: withDocsCode,
    };
    for (const name of LABELLED_COMPONENTS)
    {
        wrapComponents[name] = withLabels;
    }
    return {
        components: { DocsLayout, authorizeOperationBtn: TokenBadge },
        wrapComponents,
    };
}
