// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const HEADER_PATTERN = [
    "Copyright \\(c\\) 2026 Michael Filion",
    "This code is licensed under the GNU Affero General Public License v3\\.0, with additional terms in NOTICE\\.",
    "SPDX-License-Identifier: AGPL-3\\.0-only",
];

/**
 * @brief Local rule: every source file must start with the licence header.
 */
const headerPlugin = {
    rules: {
        "license-header": {
            meta: {
                type: "problem",
                schema: [],
                messages: {
                    missing: "File must start with the licence header followed by one blank line.",
                },
            },
            create(context)
            {
                return {
                    Program(node)
                    {
                        const text = context.sourceCode.getText();
                        const expected = new RegExp(
                            `^${HEADER_PATTERN.map((line) => `// ${line}`).join("\\r?\\n")}\\r?\\n\\r?\\n(?!\\r?\\n)`,
                        );
                        if (!expected.test(text))
                        {
                            context.report({ node, loc: { line: 1, column: 0 }, messageId: "missing" });
                        }
                    },
                };
            },
        },
    },
};

export default tseslint.config(
    { ignores: ["dist/", "coverage/", "node_modules/"] },
    js.configs.recommended,
    ...tseslint.configs.strictTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,
    {
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
            globals: { ...globals.browser },
        },
        plugins: {
            "@stylistic": stylistic,
            "react-hooks": reactHooks,
            "local": headerPlugin,
        },
        rules: {
            ...reactHooks.configs.recommended.rules,
            "local/license-header": "error",

            // Style
            "@stylistic/indent": ["error", 4],
            "@stylistic/brace-style": ["error", "allman", { allowSingleLine: false }],
            "@stylistic/semi": ["error", "always"],
            "@stylistic/quotes": ["error", "double", { avoidEscape: true }],
            "@stylistic/comma-dangle": ["error", "always-multiline"],
            "@stylistic/no-trailing-spaces": "error",
            "@stylistic/eol-last": "error",
            "@stylistic/no-multiple-empty-lines": ["error", { max: 1, maxEOF: 0 }],
            "@stylistic/jsx-indent-props": ["error", 4],
            "@stylistic/jsx-quotes": ["error", "prefer-double"],
            "@stylistic/arrow-parens": ["error", "always"],
            "@stylistic/space-before-function-paren": ["error", { anonymous: "always", named: "never", asyncArrow: "always" }],

            // Language
            "curly": ["error", "all"],
            "eqeqeq": ["error", "always"],
            "no-var": "error",
            "prefer-const": "error",
            "no-nested-ternary": "error",
            "no-restricted-syntax": [
                "error",
                { selector: "JSXAttribute[name.name='style']", message: "Inline styles are blocked by the CSP." },
                { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: "Not allowed." },
            ],

            // TypeScript
            "@typescript-eslint/no-explicit-any": "error",
            "@typescript-eslint/no-non-null-assertion": "error",
            "@typescript-eslint/explicit-module-boundary-types": "error",
            "@typescript-eslint/explicit-function-return-type": ["error", { allowExpressions: true, allowTypedFunctionExpressions: true }],
            "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
            "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
            "@typescript-eslint/naming-convention": [
                "error",
                { selector: "default", format: ["camelCase"] },
                { selector: "variable", format: ["camelCase", "UPPER_CASE", "PascalCase"] },
                { selector: "function", format: ["camelCase", "PascalCase"] },
                { selector: "parameter", format: ["camelCase"], leadingUnderscore: "allow" },
                { selector: "typeLike", format: ["PascalCase"] },
                { selector: "enumMember", format: ["PascalCase", "UPPER_CASE"] },
                { selector: "property", format: null },
                { selector: "import", format: null },
            ],
        },
    },
    {
        files: ["**/*.js", "**/*.ts", "**/*.tsx"],
        rules: {
            "@stylistic/brace-style": ["error", "allman", { allowSingleLine: false }],
        },
    },
    {
        files: ["src/**/*.test.{ts,tsx}"],
        rules: {
            "@typescript-eslint/no-non-null-assertion": "error",
            "@typescript-eslint/no-unsafe-assignment": "off",
        },
    },
    {
        files: ["eslint.config.js"],
        ...tseslint.configs.disableTypeChecked,
        languageOptions: { globals: { ...globals.node }, parserOptions: { projectService: false } },
    },
    {
        // The service worker is plain JavaScript, served as it is and not part of the TypeScript project.
        files: ["public/sw.js"],
        ...tseslint.configs.disableTypeChecked,
        languageOptions: { globals: { ...globals.serviceworker }, parserOptions: { projectService: false } },
    },
);
