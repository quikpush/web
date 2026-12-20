// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState, type ReactElement } from "react";
import { fetchOpenApi, type OpenApiResult } from "../../api";
import { Alert, Button, Container, Layout, LoadingIndicator } from "../../components";
import { useLanguage, useStrings, type Language } from "../../i18n";
import { ApiReference } from "./ApiReference";
import { strings } from "./strings";
import "./api.css";

interface Answer
{
    readonly language: Language;
    readonly attempt: number;
    readonly result: OpenApiResult;
}

/**
 * @brief The API reference page. The push server describes its own API, in the language of the page.
 */
export function ApiPage(): ReactElement
{
    const text = useStrings(strings);
    const { language } = useLanguage();
    const [attempt, setAttempt] = useState(0);
    const [answer, setAnswer] = useState<Answer | null>(null);
    const [document, setDocument] = useState<string | null>(null);

    useEffect(() =>
    {
        const controller = new AbortController();
        void fetchOpenApi(language, controller.signal).then((result) =>
        {
            if (controller.signal.aborted)
            {
                return;
            }
            setAnswer({ language, attempt, result });
            if (result.kind === "success")
            {
                setDocument(result.text);
            }
        });
        return () =>
        {
            controller.abort();
        };
    }, [language, attempt]);

    // An answer for another language or an earlier attempt is out of date, so the page is loading again.
    const current = answer?.language === language && answer.attempt === attempt ? answer.result.kind : "loading";

    return (
        <Layout title={text.title} description={text.description}>
            <Container width="wide" className="py-16">
                <h1 className="text-4xl font-semibold tracking-tight">{text.heading}</h1>
                <p className="mt-4 max-w-2xl text-ink-muted">{text.intro}</p>
                <div className="mt-10">
                    {current === "loading" && <LoadingIndicator label={text.loading} />}
                    {(current === "unavailable" || current === "unexpected") && (
                        <>
                            <Alert variant="error" title={text.errorTitle}>
                                {current === "unavailable" ? text.errorUnavailable : text.errorUnexpected}
                            </Alert>
                            <Button
                                className="mt-4"
                                variant="secondary"
                                onClick={() =>
                                {
                                    setAttempt((value) => value + 1);
                                }}
                            >
                                {text.tryAgain}
                            </Button>
                        </>
                    )}
                    {document !== null && <div hidden={current !== "success"}><ApiReference document={document} /></div>}
                </div>
            </Container>
        </Layout>
    );
}
