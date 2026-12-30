// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { createContext, useContext, type ComponentType, type ReactElement } from "react";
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

/** @brief The part of an Immutable.js collection used here. */
interface ImmutableNode
{
    readonly toJS: () => unknown;
}

/** @brief Whether the operation around the badge also accepts an API key. */
const ApiKeyAccepted = createContext(false);

function acceptsApiKey(operationProps: unknown): boolean
{
    const operation = (operationProps as ImmutableNode).toJS() as { readonly security?: unknown };
    return Array.isArray(operation.security)
        && operation.security.some((scheme: unknown) => typeof scheme === "object" && scheme !== null && "apiKey" in scheme);
}

/**
 * @brief Tells the badge what the operation accepts, because Swagger UI does not give it the operation.
 */
function withApiKeyAccepted(original: unknown): ComponentType<SwaggerProps>
{
    const Original = original as ComponentType<SwaggerProps>;
    return function OperationSummaryWithAccess(props: SwaggerProps): ReactElement
    {
        return <ApiKeyAccepted value={acceptsApiKey(props.operationProps)}><Original {...props} /></ApiKeyAccepted>;
    };
}

/**
 * @brief Says whether an operation needs a session token, or accepts an API key too. It replaces the button that opens the login dialog.
 */
function TokenBadge(): ReactElement
{
    const text = useStrings(strings);
    const apiKeyAccepted = useContext(ApiKeyAccepted);
    return <span className="docs-token-badge">{apiKeyAccepted ? text.sessionTokenOrApiKey : text.sessionToken}</span>;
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
        OperationSummary: withApiKeyAccepted,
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
