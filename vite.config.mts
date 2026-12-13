import { createHash } from "node:crypto";
import path from "path";
import process from "process";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { loadEnv, type Plugin, type ResolvedConfig } from "vite";
import { defineConfig } from "vitest/config";
import { ViteMinifyPlugin } from "vite-plugin-minify";
import { nodePolyfills } from "vite-plugin-node-polyfills";

/// <reference types="vitest/config" />

const cspPlugin = (): Plugin => ({
  name: "csp",
  transformIndexHtml: {
    order: "pre",
    handler(html, ctx) {
      const csp = ctx.server ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'";

      return html.replace("__CSP__", csp);
    },
  },
});

const SRI_LINK_RELS = new Set(["stylesheet", "modulepreload", "preload"]);

const getHtmlAttr = (attrs: string, name: string): string | undefined => {
  const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(
    attrs
  );

  return match?.[1] ?? match?.[2] ?? match?.[3];
};

const hasHtmlAttr = (attrs: string, name: string): boolean =>
  new RegExp(`\\b${name}(?:\\s*=|\\s|$)`, "i").test(attrs);

const sriPlugin = (algorithm = "sha384"): Plugin => {
  let config: ResolvedConfig;

  return {
    name: "sri",
    apply: "build",
    configResolved(resolvedConfig) {
      config = resolvedConfig;
    },
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) {
          return html;
        }

        const bundle = ctx.bundle;

        return html.replace(
          /<(script|link)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\s*\/?)>/gi,
          (fullMatch, rawTag: string, attrs: string, closing: string) => {
            const tag = rawTag.toLowerCase();

            if (hasHtmlAttr(attrs, "integrity")) {
              return fullMatch;
            }

            if (tag === "link") {
              const rel = getHtmlAttr(attrs, "rel")?.toLowerCase().split(/\s+/) ?? [];

              if (!rel.some(token => SRI_LINK_RELS.has(token))) {
                return fullMatch;
              }
            }

            const resourceUrl = getHtmlAttr(attrs, tag === "script" ? "src" : "href");

            if (
              !resourceUrl ||
              /^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(resourceUrl) ||
              resourceUrl.startsWith("data:")
            ) {
              return fullMatch;
            }

            const fileName = resourceUrl.startsWith(config.base)
              ? resourceUrl.slice(config.base.length)
              : resourceUrl.replace(/^\.?\//, "");
            const entry =
              bundle[fileName] ?? Object.values(bundle).find(item => item.fileName === fileName);

            if (!entry) {
              config.logger.warn(`cannot find ${fileName} in output bundle.`);
              return fullMatch;
            }

            const content = entry.type === "asset" ? entry.source : entry.code;
            const hash = createHash(algorithm).update(content).digest("base64");
            const crossorigin = hasHtmlAttr(attrs, "crossorigin") ? "" : ' crossorigin="anonymous"';

            return `<${rawTag}${attrs}${crossorigin} integrity="${algorithm}-${hash}"${closing}>`;
          }
        );
      },
    },
  };
};

const libs = [
  "baking-bad",
  "components",
  "core",
  "crypto",
  "data-polling",
  "multisig",
  "state",
  "tezos",
  "tzkt",
  "utils",
  "test-utils",
];

export default ({ mode }: { mode: "development" | "production" | "test" }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd()) };
  const isTest = mode === "test";

  return defineConfig({
    base: "./",
    server: {
      port: 3000,
    },
    resolve: {
      alias: Object.fromEntries(
        libs.map(lib => [`@amami/${lib}`, path.resolve(process.cwd(), `libs/${lib}/src/index.ts`)])
      ),
    },
    plugins: [
      !isTest &&
      nodePolyfills({
        include: ["stream", "util", "crypto", "http", "https"],
        globals: {
          Buffer: true,
        },
      }),
      !isTest && cspPlugin(),
      tailwindcss(),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      !isTest && sriPlugin("sha384"),
      !isTest && ViteMinifyPlugin(),
    ].filter(Boolean),
    build: {
      outDir: "build",
      chunkSizeWarningLimit: 5 * 1024, // 5MB
      sourcemap: env.DEBUG === "true",
      rolldownOptions: {
        checks: { bundlerTimings: false },
        output: {
          entryFileNames: "assets/[hash].js",
          chunkFileNames: "assets/[hash].js",
          assetFileNames: "assets/[hash][extname]",
        },
      }
    },
    test: {
      globals: true,
      environment: "jsdom",
      silent: "passed-only",
      testTimeout: 20_000,
      hookTimeout: 20_000,
      clearMocks: true,
      mockReset: true,
      reporters: ["default"],
      alias: {
        "^sanitize-html$": path.resolve(process.cwd(), "test/sanitizeHtmlMock.ts"),
      },
      coverage: {
        enabled: env.COVERAGE === "true",
        provider: "v8",
        reportsDirectory: "coverage",
        reporter: ["json-summary", "text", "lcov"],
        exclude: [
          "**/node_modules/**",
          "**/dist/**",
          "**/testUtils.ts",
          "**/index.ts",
          "**/src/assets/icons/**",
          "**/src/setupTests*",
          "**/test/**",
        ],
        thresholds: {
          branches: 70,
          functions: 70,
          lines: 70,
          statements: 70,
        },
      },
      projects: [
        {
          extends: true,
          test: {
            name: "baking-bad",
            include: ["libs/baking-bad/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/baking-bad/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "desktop",
            include: ["src/**/*.test.{ts,tsx}"],
            setupFiles: ["./src/setupTestsGlobal.ts", "./src/setupTests.tsx"],
          },
        },
        {
          extends: true,
          test: {
            name: "components",
            include: ["libs/components/**/*.test.{ts,tsx}"],
            setupFiles: [
              "./libs/components/src/setupPolyfills.ts",
              "./libs/components/src/setupTests.ts",
            ],
          },
        },
        {
          extends: true,
          test: {
            name: "core",
            include: ["libs/core/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/core/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "crypto",
            include: ["libs/crypto/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/crypto/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "data-polling",
            include: ["libs/data-polling/**/*.test.{ts,tsx}"],
            setupFiles: [
              "./libs/data-polling/src/setupPolyfills.ts",
              "./libs/data-polling/src/setupTests.ts",
            ],
          },
        },
        {
          extends: true,
          test: {
            name: "multisig",
            include: ["libs/multisig/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/multisig/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "state",
            include: ["libs/state/**/*.test.{ts,tsx}"],
            setupFiles: [
              "./libs/state/src/setupTests.ts",
              "./libs/state/src/setupTestsAfterEnv.ts",
            ],
          },
        },
        {
          extends: true,
          test: {
            name: "tezos",
            include: ["libs/tezos/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/tezos/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "tzkt",
            include: ["libs/tzkt/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/tzkt/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "utils",
            include: ["libs/utils/**/*.test.{ts,tsx}"],
            environment: "node",
          },
        },
        {
          extends: true,
          test: {
            name: "test-utils",
            include: ["libs/test-utils/**/*.test.{ts,tsx}"],
            environment: "node",
          },
        },
      ],
    },
  });
};
