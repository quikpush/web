// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { Component, cloneElement, isValidElement, type ComponentType, type ReactNode } from "react";
import { useStrings } from "../../i18n";
import { strings, type ApiStrings } from "./strings";

/** @brief Props of any Swagger UI component. */
export type SwaggerProps = Record<string, unknown>;

type Translate = (text: string) => string;

type ClassComponent = new (props: SwaggerProps) => Component<SwaggerProps>;

/** @brief Attributes that hold text. Anything else, such as `source`, is the API's own text and is left alone. */
const TEXT_PROPS = ["title", "aria-label", "ariaLabel"] as const;

/** @brief The prefix Swagger UI puts before a parameter's values, inside Markdown. */
const SOURCE_PREFIX = /^<i>([^<]+)<\/i>/;

function translateText(text: string, labels: Readonly<Record<string, string>>): string
{
    const trimmed = text.trim();
    const translated = Object.hasOwn(labels, trimmed) ? labels[trimmed] : undefined;
    return translated === undefined ? text : text.replace(trimmed, () => translated);
}

/** @brief Translates limits such as "[1, 2048] characters" and "matches ^[a-z]+$". */
function translateConstraint(text: string, strings: ApiStrings): string
{
    return text
        .replace(/ characters$/, ` ${strings.characters}`)
        .replace(/ properties$/, ` ${strings.properties}`)
        .replace(/^matches /, () => `${strings.matches} `);
}

function translateNode(node: ReactNode, translate: Translate): ReactNode
{
    if (typeof node === "string")
    {
        return translate(node);
    }
    if (Array.isArray(node))
    {
        return (node as ReactNode[]).map((child) => translateNode(child, translate));
    }
    if (!isValidElement<SwaggerProps>(node))
    {
        return node;
    }

    const changed: SwaggerProps = {};
    for (const name of TEXT_PROPS)
    {
        const value = node.props[name];
        if (typeof value === "string")
        {
            changed[name] = translate(value);
        }
    }
    const { name, source, children } = node.props;
    if (isValidElement(name))
    {
        changed.name = translateNode(name, translate);
    }
    if (typeof source === "string")
    {
        changed.source = source.replace(SOURCE_PREFIX, (_match, label: string) => `<i>${translate(label)}</i>`);
    }
    if (Array.isArray(children))
    {
        return cloneElement(node, changed, ...(children as ReactNode[]).map((child) => translateNode(child, translate)));
    }
    return children === undefined
        ? cloneElement(node, changed)
        : cloneElement(node, changed, translateNode(children as ReactNode, translate));
}

function isClassComponent(component: unknown): component is ClassComponent
{
    return typeof component === "function" && component.prototype instanceof Component;
}

/** @brief Returns the function behind a function component, which React.memo wraps in an object. */
function functionOf(component: unknown): (props: SwaggerProps) => ReactNode
{
    const inner = typeof component === "object" && component !== null && "type" in component ? component.type : component;
    return inner as (props: SwaggerProps) => ReactNode;
}

/**
 * @brief Wraps a Swagger UI component so its own labels are shown in the language of the page.
 * Swagger UI has no translations. This changes what the component renders, so it follows the language at once.
 * @param original The component, as given to a wrapComponents plugin.
 */
export function withLabels(original: unknown): ComponentType<SwaggerProps>
{
    if (isClassComponent(original))
    {
        class Translated extends original
        {
            override render(): ReactNode
            {
                return translateNode(super.render(), this.props.translate as Translate);
            }
        }
        return function LabelledClass(props: SwaggerProps): ReactNode
        {
            const { labels } = useStrings(strings);
            return <Translated {...props} translate={(text: string) => translateText(text, labels)} />;
        };
    }

    const renderOriginal = functionOf(original);
    return function LabelledFunction(props: SwaggerProps): ReactNode
    {
        const { labels } = useStrings(strings);
        return translateNode(renderOriginal(props), (text) => translateText(text, labels));
    };
}

/**
 * @brief Like withLabels, for a component that Swagger UI has already put inside an error boundary.
 * What it renders is the boundary, so the component to translate is the boundary's child.
 * @param original The component, as given to a wrapComponents plugin.
 */
export function withLabelsInBoundary(original: unknown): ComponentType<SwaggerProps>
{
    const Boundary = original as ClassComponent;
    const labelled = new Map<unknown, ComponentType<SwaggerProps>>();

    return class LabelledBoundary extends Boundary
    {
        override render(): ReactNode
        {
            const boundary = super.render();
            if (!isValidElement<SwaggerProps>(boundary) || !isValidElement<SwaggerProps>(boundary.props.children))
            {
                return boundary;
            }
            const { type, props } = boundary.props.children;
            const Labelled = labelled.get(type) ?? withLabels(type);
            labelled.set(type, Labelled);
            return cloneElement(boundary, undefined, <Labelled {...props} />);
        }
    };
}

/**
 * @brief Like withLabels, for the component that shows the limits of a value.
 * @param original The component, as given to a wrapComponents plugin.
 */
export function withConstraintLabels(original: unknown): ComponentType<SwaggerProps>
{
    const renderOriginal = functionOf(original);
    return function LabelledConstraint(props: SwaggerProps): ReactNode
    {
        const text = useStrings(strings);
        return translateNode(renderOriginal(props), (value) => translateConstraint(value, text));
    };
}

/**
 * @brief Like withLabels, for the viewer whose label is its `name` prop, such as "Examples".
 * @param original The component, as given to a wrapComponents plugin.
 */
export function withNameLabel(original: unknown): ComponentType<SwaggerProps>
{
    const Original = original as ComponentType<SwaggerProps>;
    return function LabelledName(props: SwaggerProps): ReactNode
    {
        const { labels } = useStrings(strings);
        const { name } = props;
        return <Original {...props} name={typeof name === "string" ? translateText(name, labels) : name} />;
    };
}
