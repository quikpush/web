// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container, Layout, LinkButton } from "../../components";
import { useStrings } from "../../i18n";
import { HOME_PATH } from "../../navigation";
import { strings } from "./strings";

/**
 * @brief The 404 page. Apache serves it at any path depth, so every link and asset is root-absolute.
 */
export function NotFoundPage(): ReactElement
{
    const text = useStrings(strings);
    return (
        <Layout title={text.title}>
            <Container width="narrow" className="py-20 text-center">
                <p className="font-mono text-sm text-accent">404</p>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight">{text.heading}</h1>
                <p className="mt-4 text-ink-muted">{text.body}</p>
                <div className="mt-8 flex justify-center">
                    <LinkButton href={HOME_PATH}>{text.backHome}</LinkButton>
                </div>
            </Container>
        </Layout>
    );
}
