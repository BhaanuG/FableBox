import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";
import siteConfiguration from "./.figma/make/site.json" with { type: "json" };
import { createApi } from "./server/api.js";
var vite_config_default = defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const emitSourcemaps = mode === "development";
  return {
    base: process.env.FIGMA_PUBLIC_URL ? `${process.env.FIGMA_PUBLIC_URL}/` : "/",
    build: {
      sourcemap: emitSourcemaps ? "inline" : false,
      minify: !emitSourcemaps
    },
    plugins: [
      {
        name: "bingeo-api",
        apply: "serve",
        configureServer(server) {
          server.middlewares.use("/api", createApi(env));
        }
      },
      react(),
      tailwindcss(),
      figmaSiteConfiguration(siteConfiguration),
      figmaPublicDirSync(),
      figmaErrorOverlayReplay(),
      figmaMissedUpdateReload(),
      figmaModuleLoadRetry(),
      figmaDependencyInstallReload(),
      figmaReactRefreshBoundaryFallback(),
      figmaMakeKitPlugin({ storiesGlob: "/src/**/*.stories.{js,jsx}" }),
      figmaLinkedPackageSourcemaps()
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src")
      }
    },
    server: {
      host: process.env.FIGMA_DEV_SERVER_HOST || "0.0.0.0",
      port: parseInt(process.env.PORT || "8443"),
      strictPort: true,
      // Tool files are separate from application source and must not trigger preview updates.
      watch: {
        ignored: ["**/.figma/**", "**/.chrome-preview/**", "**/.edge-preview/**", "**/.edge-cdp2/**"]
      }
    },
    preview: {
      host: process.env.FIGMA_DEV_SERVER_HOST || "0.0.0.0",
      port: parseInt(process.env.PORT || "8443")
    }
  };
});
function figmaSiteConfiguration(config) {
  function sanitizeHtmlValue(value) {
    return value?.replace(/[^a-zA-Z0-9_-]/g, "") || "";
  }
  function escapeHtmlText(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function replaceHtmlCommentSlot(html, slotName, content) {
    return html.replace(`<!-- ${slotName} -->`, content);
  }
  const description = config.description ?? "";
  const socialImage = config.openGraph?.image ?? "";
  const language = sanitizeHtmlValue(config.language) || "en";
  const googleAnalyticsId = sanitizeHtmlValue(config.analytics?.googleAnalyticsId);
  const headStart = config.customScripts?.headStart ?? "";
  const headEnd = config.customScripts?.headEnd ?? "";
  const bodyStart = config.customScripts?.bodyStart ?? "";
  const bodyEnd = config.customScripts?.bodyEnd ?? "";
  const robotsTxt = config.robots?.index === false ? "User-agent: *\nDisallow: /\n" : "";
  return {
    name: "figma-site-configuration",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!robotsTxt || req.url?.split("?")[0] !== "/robots.txt") return next();
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end(robotsTxt);
      });
    },
    generateBundle() {
      if (!robotsTxt) return;
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: robotsTxt
      });
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const site = JSON.parse(fs.readFileSync(new URL("./.figma/make/site.json", import.meta.url), "utf8"));
        const title = site.title ?? "Figma Make App";
        const favicon = site.icons?.icon ?? "/favicon.png";
        let result = html;
        result = replaceHtmlCommentSlot(result, "figma:lang", language);
        result = replaceHtmlCommentSlot(result, "figma:title", escapeHtmlText(title));
        result = replaceHtmlCommentSlot(result, "figma:head-start", headStart);
        result = replaceHtmlCommentSlot(result, "figma:head-end", headEnd);
        result = replaceHtmlCommentSlot(result, "figma:body-start", bodyStart);
        result = replaceHtmlCommentSlot(result, "figma:body-end", bodyEnd);
        const tags = [];
        if (description) {
          tags.push({ tag: "meta", attrs: { name: "description", content: description }, injectTo: "head" });
        }
        if (config.robots?.index === false) {
          tags.push({ tag: "meta", attrs: { name: "robots", content: "noindex, nofollow" }, injectTo: "head" });
        }
        if (favicon) {
          tags.push({ tag: "link", attrs: { rel: "icon", href: favicon }, injectTo: "head" });
        }
        if (title) {
          tags.push({ tag: "meta", attrs: { property: "og:title", content: title }, injectTo: "head" });
        }
        if (description) {
          tags.push({ tag: "meta", attrs: { property: "og:description", content: description }, injectTo: "head" });
        }
        if (socialImage) {
          tags.push(
            { tag: "meta", attrs: { property: "og:image", content: socialImage }, injectTo: "head" },
            { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" }, injectTo: "head" },
            { tag: "meta", attrs: { name: "twitter:image", content: socialImage }, injectTo: "head" }
          );
        }
        if (googleAnalyticsId) {
          tags.push(
            {
              tag: "script",
              attrs: {
                async: true,
                src: `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`
              },
              injectTo: "head"
            },
            {
              tag: "script",
              children: `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', ${JSON.stringify(googleAnalyticsId)});
`,
              injectTo: "head"
            }
          );
        }
        if (config.accessibility?.addBypassLinks) {
          tags.push(
            {
              tag: "style",
              children: `
  .figma-bypass-link {
    position: fixed;
    top: 8px;
    left: 8px;
    z-index: 2147483647;
    transform: translateY(-150%);
    border-radius: 6px;
    background: #111827;
    color: #fff;
    padding: 8px 12px;
    font: 600 14px/1.2 system-ui, sans-serif;
    text-decoration: none;
  }
  .figma-bypass-link:focus {
    transform: translateY(0);
  }
`,
              injectTo: "head"
            },
            {
              tag: "a",
              attrs: { class: "figma-bypass-link", href: "#root" },
              children: "Skip to content",
              injectTo: "body-prepend"
            }
          );
        }
        return {
          html: result,
          tags
        };
      }
    }
  };
}
function figmaErrorOverlayReplay() {
  return {
    name: "figma-error-overlay-replay",
    apply: "serve",
    configureServer(server) {
      let lastError = null;
      const origSend = server.ws.send.bind(server.ws);
      server.ws.send = ((...args) => {
        const payload = args[0];
        if (payload && typeof payload === "object" && !Array.isArray(payload)) {
          const type = payload.type;
          if (type === "error") {
            lastError = payload;
          } else if (type === "update" || type === "full-reload") {
            lastError = null;
          }
        }
        return origSend(...args);
      });
      server.ws.on("connection", (socket) => {
        if (lastError !== null) {
          socket.send(JSON.stringify(lastError));
        }
      });
    }
  };
}
function figmaMissedUpdateReload() {
  const event = "figma:missed-update-check";
  const servedAtGlobal = "__FIGMA_HTML_SERVED_AT__";
  const moduleId = "virtual:figma-missed-update-check";
  const resolvedModuleId = "\0" + moduleId;
  let lastChangeAt = 0;
  return {
    name: "figma-missed-update-reload",
    apply: "serve",
    configureServer(server) {
      server.watcher.on("all", () => {
        lastChangeAt = Date.now();
      });
      server.ws.on(event, (data, client) => {
        const servedAt = data?.servedAt;
        if (typeof servedAt === "number" && lastChangeAt >= servedAt) {
          client.send({ type: "full-reload", path: "*" });
        }
      });
    },
    resolveId(id) {
      return id === moduleId ? resolvedModuleId : void 0;
    },
    load(id) {
      if (id !== resolvedModuleId) return void 0;
      return `const servedAt = window[${JSON.stringify(servedAtGlobal)}]
if (import.meta.hot && typeof servedAt === 'number') {
  const hot = import.meta.hot
  const send = () => hot.send(${JSON.stringify(event)}, { servedAt })
  if (document.readyState === 'complete') {
    send()
  } else {
    const onReady = () => {
      document.removeEventListener('DOMContentLoaded', onReady)
      window.removeEventListener('load', onReady)
      send()
    }
    document.addEventListener('DOMContentLoaded', onReady, { once: true })
    window.addEventListener('load', onReady, { once: true })
  }
}
`;
    },
    transformIndexHtml: {
      // Run before Vite's own HTML transform so it serves the inline module.
      order: "pre",
      handler() {
        return [
          {
            tag: "script",
            children: `window[${JSON.stringify(servedAtGlobal)}] = ${Date.now()}`,
            injectTo: "head-prepend"
          },
          {
            tag: "script",
            attrs: { type: "module" },
            children: `import ${JSON.stringify(moduleId)}`,
            injectTo: "head"
          }
        ];
      }
    }
  };
}
function figmaReactRefreshBoundaryFallback() {
  const hadRefreshBoundary = /* @__PURE__ */ new Map();
  const lostRefreshBoundaries = /* @__PURE__ */ new Set();
  let sendFullReload = null;
  return {
    name: "figma-react-refresh-boundary-fallback",
    apply: "serve",
    enforce: "post",
    configureServer(server) {
      sendFullReload = () => server.ws.send({ type: "full-reload", path: "*" });
    },
    handleHotUpdate({ modules, server, timestamp }) {
      if (lostRefreshBoundaries.size === 0) return;
      const visited = /* @__PURE__ */ new Set();
      const pending = [...modules];
      while (pending.length > 0) {
        const current = pending.pop();
        if (!current || visited.has(current)) continue;
        visited.add(current);
        const moduleId = current.id?.split("?")[0];
        if (moduleId && lostRefreshBoundaries.has(moduleId)) {
          const invalidated = /* @__PURE__ */ new Set();
          for (const updatedModule of modules) {
            server.moduleGraph.invalidateModule(updatedModule, invalidated, timestamp, true);
          }
          sendFullReload?.();
          return [];
        }
        pending.push(...current.importers);
      }
    },
    transform(code, id) {
      if (!/\.[jt]sx?(?:\?|$)/.test(id) || id.includes("/node_modules/")) return null;
      const moduleId = id.split("?")[0] ?? id;
      const hasRefreshBoundary = code.includes("registerExportsForReactRefresh");
      const previousHadRefreshBoundary = hadRefreshBoundary.get(moduleId);
      hadRefreshBoundary.set(moduleId, hasRefreshBoundary);
      if (hasRefreshBoundary) lostRefreshBoundaries.delete(moduleId);
      if (previousHadRefreshBoundary && !hasRefreshBoundary) {
        lostRefreshBoundaries.add(moduleId);
        queueMicrotask(() => sendFullReload?.());
      }
      return null;
    }
  };
}
function figmaMakeKitPlugin(options) {
  const storiesGlob = Array.isArray(options.storiesGlob) ? options.storiesGlob : [options.storiesGlob];
  const ROUTE = "/.figma/make/kit.html";
  const VIRTUAL_ID = "virtual:figma-stories";
  const RESOLVED_ID = "\0" + VIRTUAL_ID;
  const STORIES_MODULE = `export const stories = import.meta.glob(${JSON.stringify(storiesGlob)})`;
  const HTML_BOOTSTRAP = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body>
<div id="figma-make-kit-root"></div>
<script type="module">
  import { stories } from 'virtual:figma-stories'
  window.__FIGMA__ = Object.assign(window.__FIGMA__ ?? {}, { stories })
  window.dispatchEvent(new CustomEvent('figma.ready'))
</script>
</body>
</html>`;
  return {
    name: "figma-make-kit",
    apply: "serve",
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      return STORIES_MODULE;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || "";
        if (url.split("?")[0] !== ROUTE) return next();
        try {
          res.setHeader("Content-Type", "text/html");
          res.end(await server.transformIndexHtml(url, HTML_BOOTSTRAP));
        } catch (err) {
          next(err);
        }
      });
    }
  };
}
function figmaLinkedPackageSourcemaps() {
  const packageJson = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf8"));
  const linkedPackages = Object.keys({ ...packageJson.dependencies, ...packageJson.devDependencies }).flatMap((name) => {
    const installedDir = path.resolve(import.meta.dirname, "node_modules", name);
    try {
      const realDir = fs.realpathSync(installedDir);
      return realDir.split(path.sep).includes("node_modules") ? [] : [{ installedDir, realDir }];
    } catch {
      return [];
    }
  });
  const sourceMappingUrl = /\/\/# sourceMappingURL=(\S+)\s*$/;
  function installedPath(file) {
    const linked = linkedPackages.find(({ realDir }) => file.startsWith(realDir + path.sep));
    return linked && path.join(linked.installedDir, path.relative(linked.realDir, file));
  }
  function readSourceMap(file, code) {
    const url = sourceMappingUrl.exec(code)?.[1];
    try {
      if (url?.startsWith("data:")) {
        return { map: JSON.parse(Buffer.from(url.split(",")[1], "base64").toString()), mapDir: path.dirname(file) };
      }
      if (url) {
        const mapFile = path.resolve(path.dirname(file), url);
        return { map: JSON.parse(fs.readFileSync(mapFile, "utf8")), mapDir: path.dirname(mapFile) };
      }
    } catch {
    }
    const mappings = code.split("\n").map((_, i) => i ? "AACA" : "AAAA");
    const map = { version: 3, sources: [file], sourcesContent: [code], names: [], mappings: mappings.join(";") };
    return { map, mapDir: path.dirname(file) };
  }
  return {
    name: "figma-linked-package-sourcemaps",
    enforce: "pre",
    load(id) {
      if (id.includes("?") || !/\.[cm]?[jt]sx?$/.test(id) || !installedPath(id)) return null;
      const code = fs.readFileSync(id, "utf8");
      const { map, mapDir } = readSourceMap(id, code);
      const sourceRoot = path.resolve(mapDir, map.sourceRoot ?? "");
      map.sources = map.sources.map((source) => {
        const original = path.resolve(sourceRoot, source);
        return installedPath(original) ?? original;
      });
      delete map.sourceRoot;
      return { code: code.replace(sourceMappingUrl, ""), map };
    }
  };
}
function figmaPublicDirSync() {
  return {
    name: "figma-public-dir-sync",
    apply: "serve",
    configureServer(server) {
      const publicDir = server.config.publicDir;
      if (!publicDir) return;
      const resolvedPublicDir = path.resolve(publicDir);
      const base = server.config.base || "/";
      const seenFiles = /* @__PURE__ */ new Set();
      const inFlightSyncs = /* @__PURE__ */ new Map();
      function seedExisting(dir) {
        try {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              seedExisting(full);
            } else if (entry.isFile()) {
              seenFiles.add(full);
            }
          }
        } catch {
        }
      }
      seedExisting(resolvedPublicDir);
      const onAdd = (file) => {
        const resolved = path.resolve(file);
        if (resolved.startsWith(resolvedPublicDir + path.sep)) {
          seenFiles.add(resolved);
        }
      };
      server.watcher.on("add", onAdd);
      server.watcher.on("unlink", (file) => {
        seenFiles.delete(path.resolve(file));
      });
      server.middlewares.use(async (req, _res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        const rawUrl = req.url?.split("?")[0];
        if (!rawUrl || !rawUrl.startsWith(base)) return next();
        let relPath;
        try {
          relPath = decodeURIComponent(rawUrl.slice(base.length));
        } catch {
          return next();
        }
        if (!relPath || relPath.endsWith("/")) return next();
        const candidate = path.resolve(resolvedPublicDir, relPath);
        if (!candidate.startsWith(resolvedPublicDir + path.sep)) return next();
        if (seenFiles.has(candidate)) return next();
        try {
          if (fs.statSync(candidate).isFile()) {
            let sync = inFlightSyncs.get(candidate);
            if (!sync) {
              const listeners = server.watcher.listeners("add").filter((fn) => fn !== onAdd);
              sync = Promise.allSettled(
                listeners.map(
                  (fn) => fn(candidate)
                )
              ).then(() => {
                seenFiles.add(candidate);
              }).finally(() => {
                inFlightSyncs.delete(candidate);
              });
              inFlightSyncs.set(candidate, sync);
            }
            await sync;
          }
        } catch {
        }
        next();
      });
    }
  };
}
function figmaModuleLoadRetry() {
  const storageKey = "__figma_module_load_retry__";
  const maxRetries = 2;
  const delayMs = 500;
  const script = `(() => {
  let timer = 0
  let failed = false
  const isSameOriginModuleScript = (target) => {
    if (!target || target.tagName !== 'SCRIPT' || target.type !== 'module') return false
    if (!target.src) return true
    try {
      return new URL(target.src, location.href).origin === location.origin
    } catch {
      return false
    }
  }
  window.addEventListener('load', () => {
    if (failed) return
    try {
      sessionStorage.removeItem(${JSON.stringify(storageKey)})
    } catch {}
  }, { once: true })
  window.addEventListener('error', (event) => {
    if (!isSameOriginModuleScript(event.target)) return
    failed = true
    if (timer) return
    timer = setTimeout(() => {
      timer = 0
      if (document.querySelector('vite-error-overlay')) return
      try {
        const count = Number(sessionStorage.getItem(${JSON.stringify(storageKey)})) || 0
        if (count >= ${maxRetries}) return
        sessionStorage.setItem(${JSON.stringify(storageKey)}, String(count + 1))
        location.reload()
      } catch {}
    }, ${delayMs})
  }, true)
})()`;
  return {
    name: "figma-module-load-retry",
    apply: "serve",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const headMatch = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html);
        if (headMatch) {
          const headOpenEnd = headMatch.index + headMatch[0].indexOf(">") + 1;
          const headContent = headMatch[1];
          const tokenRe = /<!--[\s\S]*?-->|(<meta\b[^>]*\bcharset\s*=[^>]*>)/gi;
          let match;
          while ((match = tokenRe.exec(headContent)) !== null) {
            if (match[1]) {
              const insertAt = headOpenEnd + match.index + match[0].length;
              return `${html.slice(0, insertAt)}
    <script>${script}</script>${html.slice(insertAt)}`;
            }
          }
        }
        return [
          {
            tag: "script",
            children: script,
            injectTo: "head-prepend"
          }
        ];
      }
    }
  };
}
function figmaDependencyInstallReload() {
  return {
    name: "figma-dependency-install-reload",
    apply: "serve",
    configureServer(server) {
      const rootDir = path.resolve(server.config.root);
      const packageJsonPath = path.join(rootDir, "package.json");
      const lockFiles = /* @__PURE__ */ new Set([
        path.join(rootDir, "pnpm-lock.yaml"),
        path.join(rootDir, "package-lock.json"),
        path.join(rootDir, "yarn.lock"),
        path.join(rootDir, "bun.lock"),
        path.join(rootDir, "bun.lockb")
      ]);
      function readDepsFingerprint() {
        try {
          const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
          return JSON.stringify({
            dependencies: pkg.dependencies ?? null,
            devDependencies: pkg.devDependencies ?? null,
            optionalDependencies: pkg.optionalDependencies ?? null,
            peerDependencies: pkg.peerDependencies ?? null
          });
        } catch {
          return null;
        }
      }
      function readLockfileContents(file) {
        try {
          return fs.readFileSync(file, "base64");
        } catch {
          return null;
        }
      }
      let lastDepsFingerprint = readDepsFingerprint();
      const lastLockfileContents = /* @__PURE__ */ new Map();
      for (const lockFile of lockFiles) {
        lastLockfileContents.set(lockFile, readLockfileContents(lockFile));
      }
      let hasResolveError = false;
      let closed = false;
      let restarting = false;
      let restartTimer = null;
      const trackErrors = (channel) => {
        if (!channel) return;
        const origSend = channel.send.bind(channel);
        channel.send = (...args) => {
          const payload = args[0];
          if (payload && typeof payload === "object" && !Array.isArray(payload)) {
            const typed = payload;
            if (typed.type === "error" && typeof typed.err?.message === "string" && typed.err.message.includes("Failed to resolve import")) {
              hasResolveError = true;
            }
          }
          return origSend(...args);
        };
      };
      trackErrors(server.ws);
      const clientHot = server.environments?.client?.hot;
      if (clientHot && clientHot !== server.ws) {
        trackErrors(clientHot);
      }
      server.httpServer?.once("close", () => {
        closed = true;
        if (restartTimer) {
          clearTimeout(restartTimer);
          restartTimer = null;
        }
      });
      server.watcher.on("all", (event, file) => {
        if (closed || event !== "add" && event !== "change") return;
        const resolved = path.resolve(file);
        if (!lockFiles.has(resolved)) return;
        const nextFingerprint = readDepsFingerprint();
        const depsChanged = nextFingerprint !== null && nextFingerprint !== lastDepsFingerprint;
        const nextLockfileContents = readLockfileContents(resolved);
        const lockfileChanged = nextLockfileContents !== null && nextLockfileContents !== lastLockfileContents.get(resolved);
        if (!depsChanged && !lockfileChanged && !hasResolveError) return;
        if (restartTimer) clearTimeout(restartTimer);
        restartTimer = setTimeout(() => {
          restartTimer = null;
          if (closed || restarting) return;
          restarting = true;
          void server.restart().then(
            () => {
              const latestDeps = readDepsFingerprint();
              if (latestDeps !== null) {
                lastDepsFingerprint = latestDeps;
              }
              lastLockfileContents.set(resolved, readLockfileContents(resolved));
              hasResolveError = false;
            },
            (err) => {
              server.config.logger?.error(
                `[figma-dependency-install-reload] Failed to restart Vite: ${err instanceof Error ? err.message : String(err)}`,
                { error: err instanceof Error ? err : void 0 }
              );
            }
          ).finally(() => {
            restarting = false;
          });
        }, 150);
      });
    }
  };
}
export {
  vite_config_default as default
};
