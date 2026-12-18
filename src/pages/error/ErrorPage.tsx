// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useState, type ReactElement } from "react";
import { Container, Layout, LinkButton } from "../../components";
import { useStrings } from "../../i18n";
import { HOME_PATH, parseErrorParams, retryPathFor } from "../../navigation";
import { strings } from "./strings";

/**
 * @brief The error page. Apache serves it for 403, 500, 502, 503 and 504, and the site opens it when the API is down.
 * Only values from the allowlists in navigation.ts are used: the query string is never reflected or turned into a link.
 */
export function ErrorPage(): ReactElement
{
    const text = useStrings(strings);
    const [params] = useState(() => parseErrorParams(window.location.search));
    const retryPath = retryPathFor(params.from);
    const content = params.code === null ? text.generic : text[params.code];

    return (
        <Layout title={`${content.heading} | ${text.titleSuffix}`}>
            <Container width="narrow" className="py-20 text-center">
                <p className="font-mono text-sm text-accent">{params.code ?? "error"}</p>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight">{content.heading}</h1>
                <p className="mt-4 text-ink-muted">{content.body}</p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                    {retryPath !== null && <LinkButton href={retryPath}>{text.tryAgain}</LinkButton>}
                    <LinkButton href={HOME_PATH} variant={retryPath === null ? "primary" : "secondary"}>{text.backHome}</LinkButton>
                </div>
            </Container>
        </Layout>
    );
}
