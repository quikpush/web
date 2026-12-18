// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container, Layout } from "../../components";
import { useStrings } from "../../i18n";
import { strings } from "./strings";

/**
 * @brief The PrivacyPolicy page. A stub to be filled in.
 */
export function PrivacyPolicyPage(): ReactElement
{
    const text = useStrings(strings);
    return (
        <Layout title={text.title}>
            <Container className="py-16">
                <h1 className="text-3xl font-semibold tracking-tight">{text.heading}</h1>
            </Container>
        </Layout>
    );
}
