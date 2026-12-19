import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

const config = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "public/**",
      "node_modules/**",
      ".cache/**",
      ".lighthouseci/**",
      ".vercel/**",
      "coverage/**",
      "test-results/**",
      "playwright-report/**",
      "~/**",
    ],
  },
  ...compat.extends("next/core-web-vitals"),
  { files: ["**/*.{js,jsx,ts,tsx}"] },
];

export default config;
