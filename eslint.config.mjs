// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { serverFirstConfig } from "./eslint-rules/server-first.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Server-first architecture rules
  serverFirstConfig,
  // Storybook rules for story files
  ...storybook.configs["flat/recommended"],
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Build artifacts
    "dist/**",
    "storybook-static/**",
  ]),
]);

export default eslintConfig;
