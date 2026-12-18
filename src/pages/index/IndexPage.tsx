// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Container, Layout, NoticeAlert } from "../../components";
import { useStrings } from "../../i18n";
import { useNotice } from "../../session";
import { CodeSection } from "./CodeSection";
import { FeaturesSection } from "./FeaturesSection";
import { HeroSection } from "./HeroSection";
import { HowItWorksSection } from "./HowItWorksSection";
import { OpenSourceSection } from "./OpenSourceSection";
import { strings } from "./strings";

/**
 * @brief The landing page. It shows the one-time notice (for example after an account was deleted) above the hero.
 */
export function IndexPage(): ReactElement
{
    const text = useStrings(strings);
    const notice = useNotice();
    return (
        <Layout title={text.title} description={text.description}>
            {notice !== null && (
                <Container width="wide" className="pt-6">
                    <NoticeAlert notice={notice} />
                </Container>
            )}
            <HeroSection />
            <CodeSection />
            <HowItWorksSection />
            <FeaturesSection />
            <OpenSourceSection />
        </Layout>
    );
}
