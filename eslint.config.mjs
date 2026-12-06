import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "src/generated/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      // Enforce modular-monolith boundaries: never deep-import into another module.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules/*/*"],
              message:
                "Import from a module's public barrel (@/modules/<module>) instead of its internals.",
            },
          ],
        },
      ],
    },
  },
  {
    // Presentation layer (components & client files) must never access Prisma directly.
    files: ["src/components/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/prisma",
              message:
                "Presentation layer must not access Prisma directly. Call a module service or Server Action.",
            },
            {
              name: "@/lib/prisma/client",
              message:
                "Presentation layer must not access Prisma directly. Call a module service or Server Action.",
            },
          ],
          patterns: [
            {
              group: ["@/modules/*/*", "@/generated/prisma*"],
              message:
                "Import from a module's public barrel (@/modules/<module>) and never import Prisma generated code in the presentation layer.",
            },
          ],
        },
      ],
    },
  },
  {
    // Allow internal relative imports inside a module's own files, and allow logger to write stdout.
    files: ["src/lib/logging/**/*.ts"],
    rules: {
      "no-console": "off",
    },
  },
  {
    // Allow seed scripts and tests to log to stdout and unit-test module internals.
    files: ["prisma/**/*.ts", "tests/**/*.ts"],
    rules: {
      "no-console": "off",
      "no-restricted-imports": "off",
    },
  },
  prettier,
];

export default eslintConfig;
