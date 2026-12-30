// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../i18n";
import { ApiPage } from "./ApiPage";
import { strings } from "./strings";

/** @brief A small description that uses the parts of OpenAPI the push server uses. */
function createDocument(words: { readonly tag: string; readonly send: string; readonly remove: string; readonly error: string }): string
{
    return `openapi: 3.1.0
info:
  title: Test
  version: 1.2.3
  description: About ${words.tag}
servers:
  - url: https://api.example.com
tags:
  - name: ${words.tag}
    description: Tag text
security:
  - sessionToken: []
  - apiKey: []
paths:
  /v1/messages:
    post:
      tags: [${words.tag}]
      operationId: sendMessage
      summary: ${words.send}
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/Thing"
      responses:
        "200":
          description: Done
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Thing"
        "401":
          description: ${words.error}
          headers:
            WWW-Authenticate:
              description: Challenge
              schema:
                type: string
  /v1/auth/tokens/{token-id}:
    delete:
      tags: [${words.tag}]
      operationId: deleteToken
      summary: ${words.remove}
      parameters:
        - name: token-id
          in: path
          required: true
          schema:
            type: string
          example: some-token
      responses:
        "200":
          description: Deleted
  /v1/auth/logout:
    post:
      tags: [${words.tag}]
      operationId: logout
      summary: Logout
      security:
        - sessionToken: []
      responses:
        "200":
          description: Bye
  /health:
    get:
      tags: [${words.tag}]
      operationId: getHealth
      summary: Health
      security: []
      responses:
        "200":
          description: Fine
components:
  securitySchemes:
    sessionToken:
      type: http
      scheme: bearer
      description: How to sign in
    apiKey:
      type: http
      scheme: bearer
      description: How to use a key
  schemas:
    Thing:
      type: object
      properties:
        token:
          type: string
          minLength: 1
          maxLength: 8
      examples:
        - token: abc
`;
}

const ENGLISH = createDocument({ tag: "messages", send: "Send a push", remove: "Delete a token", error: "Refused" });
const FRENCH = createDocument({ tag: "envois", send: "Envoyer une notification", remove: "Supprimer un jeton", error: "Refus" });

function answerWith(body: string, status = 200): Response
{
    return new Response(body, { status, headers: { "Content-Type": "application/yaml" } });
}

/** @brief Opens an operation, so its details are on the page. */
async function openOperation(summary: string): Promise<void>
{
    await userEvent.click(await screen.findByRole("button", { name: new RegExp(summary) }));
}

describe("ApiPage", () =>
{
    // One test on purpose: Swagger UI keeps its schema views from the first instance on a page.
    it("shows the reference, read-only, and follows the language", async () =>
    {
        const fetchMock = vi.fn((url: string) => Promise.resolve(answerWith(url.endsWith("/openapi.fr.yaml") ? FRENCH : ENGLISH)));
        vi.stubGlobal("fetch", fetchMock);
        const { container } = render(<I18nProvider initialLanguage="en"><ApiPage /></I18nProvider>);

        expect(screen.getByRole("heading", { level: 1, name: "API reference" })).toBeInTheDocument();
        await openOperation("Send a push");
        expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.quikpu.sh/openapi.yaml");
        expect(screen.getByText("https://api.example.com")).toBeInTheDocument();
        expect(screen.getByText("How to sign in")).toBeInTheDocument();
        expect(screen.getByText("How to use a key")).toBeInTheDocument();
        expect(await screen.findByText("Refused")).toBeInTheDocument();
        expect(screen.getByText("Request body")).toBeInTheDocument();
        expect(screen.getAllByText("Session token or API key", { selector: ".docs-token-badge" })).toHaveLength(2);
        expect(screen.getAllByText("Session token", { selector: ".docs-token-badge" })).toHaveLength(1);

        expect(screen.queryByRole("button", { name: /try it out|execute|authorize/i })).toBeNull();
        expect(container.querySelectorAll("main")).toHaveLength(1);

        await userEvent.click(screen.getByRole("button", { name: /^(FR|Français)/ }));
        await openOperation("Envoyer une notification");
        await waitFor(() =>
        {
            expect(screen.getByText("Refus")).toBeInTheDocument();
        });
        expect(screen.queryByText("Refused")).toBeNull();
        expect(screen.getAllByText("Jeton de session ou clé d'API", { selector: ".docs-token-badge" })).toHaveLength(2);
        expect(screen.getAllByText("Jeton de session", { selector: ".docs-token-badge" })).toHaveLength(1);
        for (const label of ["Paramètres", "Corps de la requête", "Réponses", "Schémas", "En-têtes :"])
        {
            expect(screen.getByText(label), label).toBeInTheDocument();
        }

        // The only operation with a parameter, so the labels of a parameter are checked below too.
        await openOperation("Supprimer un jeton");
        expect(await screen.findByText("token-id")).toBeInTheDocument();
        expect(screen.getByText("some-token", { exact: false })).toBeInTheDocument();

        // The limits of a value are only shown once its schema is open.
        for (const button of screen.getAllByRole("button", { name: "Tout développer" }))
        {
            await userEvent.click(button);
        }
        expect(screen.getAllByText("[1, 8] caractères").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Exemples").length).toBeGreaterThan(0);

        // No English label may be left. Words that are the same in both languages are not checked.
        const reference = container.querySelector(".swagger-ui");
        const texts = Array.from(reference?.querySelectorAll("*") ?? [])
            .flatMap((element) => [
                ...Array.from(element.childNodes).filter((child) => child.nodeType === Node.TEXT_NODE).map((child) => child.textContent?.trim() ?? ""),
                element.getAttribute("title") ?? "",
                element.getAttribute("aria-label") ?? "",
            ]);
        const english = Object.entries(strings.fr.labels).filter(([label, translated]) => label !== translated).map(([label]) => label);
        expect(texts.filter((text) => english.includes(text))).toEqual([]);
    });

    it("offers to try again when the API is down", async () =>
    {
        const fetchMock = vi.fn(() => Promise.resolve(answerWith("{}", 503)));
        vi.stubGlobal("fetch", fetchMock);
        render(<I18nProvider initialLanguage="fr"><ApiPage /></I18nProvider>);

        expect(await screen.findByRole("alert")).toHaveTextContent("Le serveur push n'est pas joignable");
        await userEvent.click(screen.getByRole("button", { name: "Réessayer" }));
        await waitFor(() =>
        {
            expect(fetchMock).toHaveBeenCalledTimes(2);
        });
        expect(await screen.findByRole("alert")).toBeInTheDocument();
    });

    it("does not show an answer that is not an OpenAPI description", async () =>
    {
        vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(answerWith("<h1>Hello</h1>"))));
        render(<I18nProvider initialLanguage="en"><ApiPage /></I18nProvider>);

        expect(await screen.findByRole("alert")).toHaveTextContent("does not understand");
        expect(screen.queryByText("Hello")).toBeNull();
    });
});
