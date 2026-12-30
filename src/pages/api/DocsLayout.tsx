// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { createElement, type ComponentType, type ReactElement } from "react";
import { openApiUrl } from "../../api";
import { useLanguage, useStrings } from "../../i18n";
import { strings } from "./strings";

/** @brief The part of an Immutable.js collection used here. */
interface ImmutableNode
{
    readonly getIn: (path: readonly (string | number)[]) => unknown;
}

/** @brief The part of the Swagger UI system used here. */
export interface DocsLayoutProps
{
    readonly getComponent: (name: string, container?: boolean) => ComponentType<{ readonly source?: string }>;
    readonly specSelectors: { readonly specJson: () => ImmutableNode };
}

const HEADING_CLASSES = "text-2xl font-semibold tracking-tight text-ink";

const LINK_CLASSES = "text-accent underline underline-offset-4 hover:text-ink";

/**
 * @brief The order of the page inside Swagger UI: facts, overview, authentication, operations and schemas.
 * It replaces Swagger UI's own layout, which has a server picker and a login dialog that a read-only page cannot use.
 */
export function DocsLayout({ getComponent, specSelectors }: DocsLayoutProps): ReactElement
{
    const text = useStrings(strings);
    const { language } = useLanguage();
    const markdown = (source: string): ReactElement => createElement(getComponent("Markdown", true), { source });

    const spec = specSelectors.specJson();
    const read = (...path: readonly (string | number)[]): string =>
    {
        const value = spec.getIn(path);
        return typeof value === "string" ? value : "";
    };

    const schemes = [
        { name: text.sessionToken, description: read("components", "securitySchemes", "sessionToken", "description") },
        { name: text.apiKey, description: read("components", "securitySchemes", "apiKey", "description") },
    ].filter(({ description }) => description !== "");

    return (
        <div className="swagger-ui">
            <dl className="grid gap-4 rounded-card border border-line bg-surface p-5 text-sm sm:grid-cols-3">
                <div>
                    <dt className="text-ink-dim">{text.baseUrl}</dt>
                    <dd className="mt-1 break-all font-mono text-ink">{read("servers", 0, "url")}</dd>
                </div>
                <div>
                    <dt className="text-ink-dim">{text.version}</dt>
                    <dd className="mt-1 font-mono text-ink">{read("info", "version")}</dd>
                </div>
                <div>
                    <dt className="text-ink-dim">{text.openApiFile}</dt>
                    <dd className="mt-1"><a className={LINK_CLASSES} href={openApiUrl(language)} rel="noopener noreferrer">YAML</a></dd>
                </div>
            </dl>

            <section aria-labelledby="overview-heading" className="mt-12">
                <h2 id="overview-heading" className={HEADING_CLASSES}>{text.overview}</h2>
                <div className="mt-4">{markdown(read("info", "description"))}</div>
            </section>

            <section aria-labelledby="authentication-heading" className="mt-12">
                <h2 id="authentication-heading" className={HEADING_CLASSES}>{text.authentication}</h2>
                {schemes.map(({ name, description }) => (
                    <div key={name} className="mt-4">
                        <h3 className="font-semibold text-ink">{name}</h3>
                        <div className="mt-2">{markdown(description)}</div>
                    </div>
                ))}
            </section>

            <section aria-labelledby="operations-heading" className="mt-12">
                <h2 id="operations-heading" className={HEADING_CLASSES}>{text.operations}</h2>
                <div className="mt-4">{createElement(getComponent("operations", true))}</div>
            </section>

            <div className="mt-12">{createElement(getComponent("Models", true))}</div>
        </div>
    );
}
