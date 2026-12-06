import type { ResolvedModuleUnit } from './js-resolver';

const MAX_TEXT = 4000;
const MAX_ARGS = 24;

export interface BridgeScriptConfig {
  instanceId: string;
  revision: number;
  restoreScroll: { x: number; y: number };
  currentPagePath: string;
  knownAssetPaths: string[];
  referencedAssets: string[];
  moduleUnits: ResolvedModuleUnit[];
  scriptMounts: Record<string, { path: string; type: string; defer: boolean; async: boolean }>;
  restoreHash?: string;
  metaRefresh?: { delayMs: number; href: string } | null;
}

/**
 * Builds the script injected at the very start of the preview document.
 * Plain ES5-compatible JavaScript so it executes synchronously before any user code.
 */
export function createRuntimeBridgeScript(
  instanceIdOrConfig: string | BridgeScriptConfig,
  revisionArg?: number,
  restoreScrollArg?: { x: number; y: number },
): string {
  const config: BridgeScriptConfig =
    typeof instanceIdOrConfig === 'string'
      ? {
          instanceId: instanceIdOrConfig,
          revision: revisionArg ?? 0,
          restoreScroll: restoreScrollArg ?? { x: 0, y: 0 },
          currentPagePath: 'index.html',
          knownAssetPaths: [],
          referencedAssets: [],
          moduleUnits: [],
          scriptMounts: {},
          restoreHash: '',
          metaRefresh: null,
        }
      : instanceIdOrConfig;

  const id = JSON.stringify(config.instanceId);
  const rev = Number.isFinite(config.revision) ? Math.floor(config.revision) : 0;
  const sx = Number.isFinite(config.restoreScroll.x)
    ? Math.max(0, Math.floor(config.restoreScroll.x))
    : 0;
  const sy = Number.isFinite(config.restoreScroll.y)
    ? Math.max(0, Math.floor(config.restoreScroll.y))
    : 0;
  const currentPagePath = JSON.stringify(config.currentPagePath || 'index.html');
  const knownAssets = JSON.stringify(config.knownAssetPaths || []);
  const referencedAssets = JSON.stringify(config.referencedAssets || []);
  const moduleUnits = JSON.stringify(config.moduleUnits || []);
  const scriptMounts = JSON.stringify(config.scriptMounts || {});
  const restoreHash = JSON.stringify(config.restoreHash || '');
  const metaRefresh = JSON.stringify(config.metaRefresh || null);

  return `(function () {
  "use strict";
  var INSTANCE_ID = ${id};
  var REVISION = ${rev};
  var RESTORE_X = ${sx};
  var RESTORE_Y = ${sy};
  var CURRENT_PAGE_PATH = ${currentPagePath};
  var KNOWN_ASSET_PATHS = ${knownAssets};
  var REFERENCED_ASSETS = ${referencedAssets};
  var MODULE_UNITS = ${moduleUnits};
  var SCRIPT_MOUNTS = ${scriptMounts};
  var RESTORE_HASH = ${restoreHash};
  var META_REFRESH = ${metaRefresh};
  var MAX_TEXT = ${MAX_TEXT};
  var MAX_ARGS = ${MAX_ARGS};
  var ASSET_TOKEN_PREFIX = "__CC_ASSET__:";

  var readySent = false;
  var parentWindow = window.parent;
  var blobUrlByPath = Object.create(null);
  var knownAssetSet = Object.create(null);
  var requestedAssetSet = Object.create(null);
  var hydratedAssetSet = Object.create(null);
  var pendingFetchRequests = Object.create(null);
  var fetchCounter = 0;
  var createdObjectUrls = [];

  for (var ai = 0; ai < KNOWN_ASSET_PATHS.length; ai += 1) {
    knownAssetSet[KNOWN_ASSET_PATHS[ai]] = true;
  }

  function post(type, payload) {
    try {
      parentWindow.postMessage({
        __codeCompiler: 1,
        instanceId: INSTANCE_ID,
        revision: REVISION,
        type: type,
        payload: payload || {}
      }, "*");
    } catch (error) {
      // Never let reporting break user code.
    }
  }

  function truncate(value, limit) {
    var text = String(value == null ? "" : value);
    if (text.length > limit) return text.slice(0, limit) + "\\u2026 [truncated]";
    return text;
  }

  function safeJson(value) {
    var seen = [];
    try {
      var result = JSON.stringify(value, function (key, item) {
        if (typeof item === "bigint") return String(item) + "n";
        if (typeof item === "function") return "[Function " + (item.name || "anonymous") + "]";
        if (typeof item === "symbol") return String(item);
        if (typeof item === "object" && item !== null) {
          if (seen.indexOf(item) !== -1) return "[Circular]";
          seen.push(item);
        }
        return item;
      }, 2);
      return truncate(result, MAX_TEXT);
    } catch (error) {
      return "";
    }
  }

  function describe(value) {
    try {
      if (value === undefined) return { text: "undefined" };
      if (value === null) return { text: "null" };
      var type = typeof value;
      if (type === "string") {
        return { text: truncate(value, MAX_TEXT), detail: value.length > 600 ? truncate(value, MAX_TEXT * 2) : undefined };
      }
      if (type === "number" || type === "boolean") return { text: String(value) };
      if (type === "bigint") return { text: String(value) + "n" };
      if (type === "symbol") return { text: String(value) };
      if (type === "function") return { text: "\\u0192 " + (value.name || "anonymous") + "()" };
      if (value instanceof Error) {
        return { text: value.name + ": " + value.message, detail: truncate(value.stack || "", MAX_TEXT * 2) };
      }
      if (value instanceof Date) return { text: value.toISOString() };
      if (value instanceof RegExp) return { text: String(value) };
      if (typeof Node !== "undefined" && value instanceof Node) {
        return { text: "<" + String(value.nodeName || "node").toLowerCase() + ">" };
      }
      if (Array.isArray(value)) return { text: "Array(" + value.length + ")", detail: safeJson(value) };
      if (value instanceof Map) return { text: "Map(" + value.size + ")", detail: safeJson(Array.from(value.entries())) };
      if (value instanceof Set) return { text: "Set(" + value.size + ")", detail: safeJson(Array.from(value.values())) };
      var keys = [];
      try { keys = Object.keys(value); } catch (error) { keys = []; }
      var summary = "{ " + keys.slice(0, 6).join(", ") + (keys.length > 6 ? ", \\u2026" : "") + " }";
      return { text: summary, detail: safeJson(value) };
    } catch (error) {
      return { text: "[Unserializable value]" };
    }
  }

  function capture(level, args) {
    var safeArgs = [];
    var count = Math.min(args.length, MAX_ARGS);
    for (var i = 0; i < count; i += 1) {
      safeArgs.push(describe(args[i]));
    }
    post("console", { level: level, args: safeArgs, timestamp: Date.now() });
  }

  var originalConsole = window.console || {};
  var levels = ["log", "info", "warn", "error", "debug"];
  for (var i = 0; i < levels.length; i += 1) {
    (function (level) {
      var original = originalConsole[level];
      originalConsole[level] = function () {
        try { if (typeof original === "function") original.apply(originalConsole, arguments); } catch (error) {}
        capture(level, Array.prototype.slice.call(arguments));
      };
    })(levels[i]);
  }

  var originalTable = originalConsole.table;
  originalConsole.table = function () {
    try { if (typeof originalTable === "function") originalTable.apply(originalConsole, arguments); } catch (error) {}
    var args = Array.prototype.slice.call(arguments);
    if (args.length > 0) {
      var entry = describe(args[0]);
      post("console", { level: "log", args: [{ text: "console.table", detail: entry.detail || entry.text }], timestamp: Date.now() });
    }
  };

  originalConsole.clear = function () {
    post("console-clear", {});
  };

  function dirname(path) {
    var idx = path.lastIndexOf("/");
    return idx === -1 ? "" : path.slice(0, idx);
  }

  function decodeSegments(raw) {
    var parts = raw.split("/");
    var out = [];
    for (var idx = 0; idx < parts.length; idx += 1) {
      var seg = parts[idx];
      if (!seg) { out.push(""); continue; }
      try { out.push(decodeURIComponent(seg)); } catch (err) { out.push(seg); }
    }
    return out.join("/");
  }

  function isExternalUrl(url) {
    return /^(?:https?:|mailto:|tel:|sms:|about:|\\/\\/)/i.test(url);
  }

  function isDataOrBlobUrl(url) {
    return /^(?:data:|blob:)/i.test(url);
  }

  function isUnsafeScheme(url) {
    return /^(?:javascript|vbscript):/i.test(url);
  }

  function resolveVirtualPath(rawUrl, basePath) {
    var trimmed = String(rawUrl == null ? "" : rawUrl).trim();
    if (!trimmed) return null;
    if (trimmed.charAt(0) === "#" || isExternalUrl(trimmed) || isDataOrBlobUrl(trimmed) || isUnsafeScheme(trimmed)) {
      return null;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null;
    var hashIdx = trimmed.indexOf("#");
    var fragment = hashIdx >= 0 ? trimmed.slice(hashIdx) : "";
    var withoutHash = hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed;
    var qIdx = withoutHash.indexOf("?");
    var pathname = (qIdx >= 0 ? withoutHash.slice(0, qIdx) : withoutHash).replace(/\\\\/g, "/");
    if (!pathname) return null;
    var decoded = decodeSegments(pathname);
    var stack = decoded.charAt(0) === "/" ? [] : dirname(basePath || CURRENT_PAGE_PATH).split("/").filter(Boolean);
    var segs = decoded.split("/");
    for (var s = 0; s < segs.length; s += 1) {
      var seg = segs[s];
      if (!seg || seg === ".") continue;
      if (seg === "..") {
        if (stack.length === 0) return null;
        stack.pop();
      } else {
        stack.push(seg);
      }
    }
    if (stack.length === 0) return null;
    return { path: stack.join("/"), fragment: fragment };
  }

  // Create frame-owned Blob URLs for ES modules and deferred/async scripts synchronously.
  var moduleBlobUrls = Object.create(null);
  if (typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    for (var mi = 0; mi < MODULE_UNITS.length; mi += 1) {
      var unit = MODULE_UNITS[mi];
      var code = unit.code;
      var rewrites = unit.rewrites || [];
      if (rewrites.length > 0) {
        var rebuilt = "";
        var cursor = 0;
        for (var ri = 0; ri < rewrites.length; ri += 1) {
          var rw = rewrites[ri];
          rebuilt += code.slice(cursor, rw.start);
          rebuilt += moduleBlobUrls[rw.resolvedPath] || code.slice(rw.start, rw.end);
          cursor = rw.end;
        }
        rebuilt += code.slice(cursor);
        code = rebuilt;
      }
      try {
        var mUrl = URL.createObjectURL(new Blob([code], { type: "text/javascript;charset=utf-8" }));
        moduleBlobUrls[unit.path] = mUrl;
        createdObjectUrls.push(mUrl);
      } catch (err) {
        // Ignore blob failures in restricted contexts.
      }
    }
  }

  window.__ccMountScript = function (mountId) {
    var spec = SCRIPT_MOUNTS[mountId];
    var current = document.currentScript;
    if (!spec || !current) return;
    var url = moduleBlobUrls[spec.path];
    if (!url) return;
    var el = document.createElement("script");
    if (spec.type) el.type = spec.type;
    el.src = url;
    el.async = Boolean(spec.async);
    if (spec.defer) el.defer = true;
    el.setAttribute("data-code-compiler", "user-script-mounted");
    el.setAttribute("data-cc-script-path", spec.path);
    if (current.parentNode) {
      current.parentNode.replaceChild(el, current);
    }
  };

  function resolveAssetTokenUrl(path, fragment) {
    var url = blobUrlByPath[path];
    if (!url) return "data:,";
    return fragment ? url + fragment : url;
  }

  function replaceAssetTokensInCss(templateText) {
    return String(templateText).replace(/__CC_ASSET__:([^"')]+)/g, function (_, tokenBody) {
      var hashIdx = tokenBody.indexOf("#");
      var path = hashIdx >= 0 ? tokenBody.slice(0, hashIdx) : tokenBody;
      var fragment = hashIdx >= 0 ? tokenBody.slice(hashIdx) : "";
      return resolveAssetTokenUrl(path, fragment);
    });
  }

  function hydrateCssTemplates() {
    var styles = document.querySelectorAll("style[data-cc-css-template]");
    for (var i = 0; i < styles.length; i += 1) {
      var style = styles[i];
      var template = style.getAttribute("data-cc-css-template");
      if (template != null) {
        style.textContent = replaceAssetTokensInCss(template);
      }
    }
    var inlineStyled = document.querySelectorAll("[data-cc-inline-style]");
    for (var j = 0; j < inlineStyled.length; j += 1) {
      var el = inlineStyled[j];
      var inlineTpl = el.getAttribute("data-cc-inline-style");
      if (inlineTpl != null) {
        el.setAttribute("style", replaceAssetTokensInCss(inlineTpl));
      }
    }
  }

  function hydrateDomAssets() {
    hydrateCssTemplates();

    var srcNodes = document.querySelectorAll("[data-cc-src]");
    for (var i = 0; i < srcNodes.length; i += 1) {
      var node = srcNodes[i];
      var spec = node.getAttribute("data-cc-src");
      if (!spec) continue;
      var hashIdx = spec.indexOf("#");
      var path = hashIdx >= 0 ? spec.slice(0, hashIdx) : spec;
      var fragment = hashIdx >= 0 ? spec.slice(hashIdx) : "";
      var resolved = blobUrlByPath[path];
      if (!resolved) continue;
      var targetUrl = fragment ? resolved + fragment : resolved;
      if (node.getAttribute("src") !== targetUrl) {
        node.setAttribute("src", targetUrl);
        if (node.tagName === "SOURCE" && node.parentNode && (node.parentNode.tagName === "VIDEO" || node.parentNode.tagName === "AUDIO")) {
          try { node.parentNode.load(); } catch (err) {}
        }
      }
    }

    var posterNodes = document.querySelectorAll("[data-cc-poster]");
    for (var p = 0; p < posterNodes.length; p += 1) {
      var pNode = posterNodes[p];
      var pPath = pNode.getAttribute("data-cc-poster");
      if (pPath && blobUrlByPath[pPath]) {
        pNode.setAttribute("poster", blobUrlByPath[pPath]);
      }
    }

    var hrefNodes = document.querySelectorAll("[data-cc-href]");
    for (var h = 0; h < hrefNodes.length; h += 1) {
      var hNode = hrefNodes[h];
      var hSpec = hNode.getAttribute("data-cc-href");
      if (!hSpec) continue;
      var hIdx = hSpec.indexOf("#");
      var hPath = hIdx >= 0 ? hSpec.slice(0, hIdx) : hSpec;
      var hFrag = hIdx >= 0 ? hSpec.slice(hIdx) : "";
      if (blobUrlByPath[hPath]) {
        hNode.setAttribute("href", blobUrlByPath[hPath] + hFrag);
      }
    }

    var srcsetNodes = document.querySelectorAll("[data-cc-srcset]");
    for (var s = 0; s < srcsetNodes.length; s += 1) {
      var sNode = srcsetNodes[s];
      var rawSrcset = sNode.getAttribute("data-cc-srcset");
      if (!rawSrcset) continue;
      var entries = rawSrcset.split(",");
      var rebuilt = [];
      for (var e = 0; e < entries.length; e += 1) {
        var entry = entries[e].trim();
        if (!entry) continue;
        var spaceIdx = entry.search(/\\s/);
        var candidatePath = spaceIdx >= 0 ? entry.slice(0, spaceIdx) : entry;
        var descriptor = spaceIdx >= 0 ? entry.slice(spaceIdx) : "";
        if (blobUrlByPath[candidatePath]) {
          rebuilt.push(blobUrlByPath[candidatePath] + descriptor);
        } else {
          rebuilt.push(entry);
        }
      }
      if (rebuilt.length > 0) {
        sNode.setAttribute("srcset", rebuilt.join(", "));
      }
    }
  }

  function requestAssetPath(path) {
    if (!path || requestedAssetSet[path]) return;
    requestedAssetSet[path] = true;
    post("assets-request", { paths: [path] });
  }

  function interceptAttributeValue(el, attrName, value) {
    if (typeof value !== "string") return value;
    if (attrName !== "src" && attrName !== "poster" && attrName !== "data" && attrName !== "href") {
      return value;
    }
    var tag = el && el.tagName ? String(el.tagName).toUpperCase() : "";
    if (attrName === "href" && (tag === "A" || tag === "AREA")) return value;
    var parsed = resolveVirtualPath(value, CURRENT_PAGE_PATH);
    if (!parsed) return value;
    if (!knownAssetSet[parsed.path]) {
      post("missing-resource", { tag: tag.toLowerCase() || "asset", path: parsed.path });
      return "data:,";
    }
    if (blobUrlByPath[parsed.path]) {
      return blobUrlByPath[parsed.path] + parsed.fragment;
    }
    el.setAttribute(attrName === "poster" ? "data-cc-poster" : attrName === "href" ? "data-cc-href" : "data-cc-src", parsed.path + parsed.fragment);
    requestAssetPath(parsed.path);
    return null;
  }

  try {
    var origSetAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      var lower = String(name || "").toLowerCase();
      var next = interceptAttributeValue(this, lower, String(value));
      if (next === null) return;
      return origSetAttribute.call(this, name, next);
    };
  } catch (err) {}

  function wrapMediaProperty(ctor, propName, dataAttr) {
    try {
      if (!ctor || !ctor.prototype) return;
      var desc = Object.getOwnPropertyDescriptor(ctor.prototype, propName);
      if (!desc || !desc.set || !desc.get || !desc.configurable) return;
      Object.defineProperty(ctor.prototype, propName, {
        configurable: true,
        enumerable: desc.enumerable,
        get: desc.get,
        set: function (value) {
          var str = String(value == null ? "" : value);
          var parsed = resolveVirtualPath(str, CURRENT_PAGE_PATH);
          if (parsed) {
            if (!knownAssetSet[parsed.path]) {
              post("missing-resource", { tag: String(this.tagName || "asset").toLowerCase(), path: parsed.path });
              desc.set.call(this, "data:,");
              return;
            }
            if (blobUrlByPath[parsed.path]) {
              desc.set.call(this, blobUrlByPath[parsed.path] + parsed.fragment);
              return;
            }
            this.setAttribute(dataAttr, parsed.path + parsed.fragment);
            requestAssetPath(parsed.path);
            return;
          }
          desc.set.call(this, value);
        }
      });
    } catch (err) {}
  }

  wrapMediaProperty(typeof HTMLImageElement !== "undefined" ? HTMLImageElement : null, "src", "data-cc-src");
  wrapMediaProperty(typeof HTMLSourceElement !== "undefined" ? HTMLSourceElement : null, "src", "data-cc-src");
  wrapMediaProperty(typeof HTMLVideoElement !== "undefined" ? HTMLVideoElement : null, "src", "data-cc-src");
  wrapMediaProperty(typeof HTMLVideoElement !== "undefined" ? HTMLVideoElement : null, "poster", "data-cc-poster");
  wrapMediaProperty(typeof HTMLAudioElement !== "undefined" ? HTMLAudioElement : null, "src", "data-cc-src");

  function scrollToHash(hash) {
    if (!hash || hash === "#") {
      try { window.scrollTo(0, 0); } catch (err) {}
      return;
    }
    var targetId = hash.slice(1);
    try { targetId = decodeURIComponent(targetId); } catch (err) {}
    var el = document.getElementById(targetId) || document.getElementsByName(targetId)[0] || null;
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "auto", block: "start" });
    }
  }

  var nativeWindowOpen = typeof window.open === "function" ? window.open.bind(window) : null;

  function findClosestAnchor(target) {
    var node = target;
    while (node && node !== document) {
      if (node.nodeType === 1) {
        var tag = String(node.tagName || "").toUpperCase();
        if ((tag === "A" || tag === "AREA") && node.hasAttribute("href")) {
          return node;
        }
      }
      node = node.parentNode || node.host || null;
    }
    return null;
  }

  function handleAnchorAction(anchor, event) {
    if (event.defaultPrevented) return;
    var rawHref = anchor.getAttribute("href");
    if (rawHref == null) return;
    var trimmed = rawHref.trim();
    if (!trimmed) {
      event.preventDefault();
      return;
    }
    if (trimmed.charAt(0) === "#") {
      event.preventDefault();
      scrollToHash(trimmed);
      return;
    }
    if (/^(?:mailto:|tel:|sms:)/i.test(trimmed)) {
      return;
    }
    if (isUnsafeScheme(trimmed)) {
      event.preventDefault();
      return;
    }
    if (isExternalUrl(trimmed)) {
      event.preventDefault();
      if (nativeWindowOpen) {
        try { nativeWindowOpen(trimmed, "_blank", "noopener,noreferrer"); } catch (err) {}
      }
      return;
    }
    if (isDataOrBlobUrl(trimmed)) {
      return;
    }
    event.preventDefault();
    post("navigate", { href: trimmed, replace: false });
  }

  var handledEvents = typeof WeakSet !== "undefined" ? new WeakSet() : null;

  document.addEventListener("click", function (event) {
    var anchor = findClosestAnchor(event.target);
    if (!anchor) return;
    if (anchor.getAttribute("data-cc-nav") === "back") {
      event.preventDefault();
      post("navigate-back", {});
      return;
    }
    if (anchor.getAttribute("data-cc-nav") === "home") {
      event.preventDefault();
      post("navigate-home", {});
      return;
    }
    anchor.addEventListener("click", function onBubble(e) {
      if (handledEvents && handledEvents.has(e)) return;
      if (handledEvents) handledEvents.add(e);
      handleAnchorAction(anchor, e);
    }, { once: true });
  }, true);

  window.addEventListener("click", function (event) {
    if (handledEvents && handledEvents.has(event)) return;
    var anchor = findClosestAnchor(event.target);
    if (!anchor) return;
    if (handledEvents) handledEvents.add(event);
    handleAnchorAction(anchor, event);
  }, false);

  window.addEventListener("auxclick", function (event) {
    if (event.button !== 1) return;
    var anchor = findClosestAnchor(event.target);
    if (!anchor) return;
    var rawHref = anchor.getAttribute("href");
    if (!rawHref) return;
    var trimmed = rawHref.trim();
    if (!trimmed || trimmed.charAt(0) === "#" || isExternalUrl(trimmed) || isDataOrBlobUrl(trimmed) || isUnsafeScheme(trimmed)) {
      return;
    }
    event.preventDefault();
    post("navigate", { href: trimmed, replace: false });
  }, false);

  document.addEventListener("submit", function (event) {
    if (event.defaultPrevented) return;
    var form = event.target;
    if (!form || form.tagName !== "FORM") return;
    var action = (form.getAttribute("action") || "").trim();
    if (action && isExternalUrl(action)) return;
    event.preventDefault();
    var method = String(form.getAttribute("method") || "get").toLowerCase();
    if (method !== "get") {
      post("unsupported-capability", {
        capability: "form-post",
        message: "POST form submissions require a server and are not supported in the browser preview."
      });
      return;
    }
    var params = [];
    if (typeof FormData !== "undefined") {
      var fd = new FormData(form);
      fd.forEach(function (val, key) {
        if (typeof val === "string") {
          params.push(encodeURIComponent(key) + "=" + encodeURIComponent(val));
        }
      });
    }
    var target = action || CURRENT_PAGE_PATH;
    var q = params.length > 0 ? (target.indexOf("?") >= 0 ? "&" : "?") + params.join("&") : "";
    post("navigate", { href: target + q, replace: false });
  }, false);

  try {
    window.open = function (url, target, features) {
      var raw = url == null ? "" : String(url).trim();
      if (raw && !isExternalUrl(raw) && !isDataOrBlobUrl(raw) && !isUnsafeScheme(raw)) {
        post("navigate", { href: raw, replace: false });
        return null;
      }
      return nativeWindowOpen ? nativeWindowOpen(url, target, features) : null;
    };
  } catch (err) {}

  try {
    if (typeof History !== "undefined" && History.prototype) {
      var origPush = History.prototype.pushState;
      var origReplace = History.prototype.replaceState;
      History.prototype.pushState = function (state, unused, url) {
        if (url != null) {
          var raw = String(url);
          if (!isExternalUrl(raw)) {
            post("history-state", { mode: "push", url: raw });
            return;
          }
        }
        return origPush.apply(this, arguments);
      };
      History.prototype.replaceState = function (state, unused, url) {
        if (url != null) {
          var raw = String(url);
          if (!isExternalUrl(raw)) {
            post("history-state", { mode: "replace", url: raw });
            return;
          }
        }
        return origReplace.apply(this, arguments);
      };
    }
  } catch (err) {}

  // In-frame fetch adapter for local JSON project resources.
  if (typeof window.fetch === "function" && typeof Response !== "undefined") {
    var originalFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var urlStr = typeof input === "string"
        ? input
        : (typeof Request !== "undefined" && input instanceof Request)
          ? input.url
          : String(input);
      var trimmed = String(urlStr || "").trim();
      if (isExternalUrl(trimmed) || isDataOrBlobUrl(trimmed)) {
        return originalFetch(input, init);
      }
      var parsed = resolveVirtualPath(trimmed, CURRENT_PAGE_PATH);
      if (!parsed) {
        return Promise.reject(new TypeError("Invalid virtual project URL: " + trimmed));
      }
      var method = String((init && init.method) || (typeof Request !== "undefined" && input instanceof Request && input.method) || "GET").toUpperCase();
      if (method !== "GET" && method !== "HEAD") {
        post("unsupported-capability", {
          capability: "fetch-method",
          message: "HTTP " + method + " requests to local project resources are not supported (" + parsed.path + ")."
        });
        return Promise.resolve(new Response(JSON.stringify({ error: "Method not allowed in browser preview" }), {
          status: 405,
          statusText: "Method Not Allowed",
          headers: { "Content-Type": "application/json; charset=utf-8" }
        }));
      }
      fetchCounter += 1;
      var reqId = "req_" + fetchCounter + "_" + Date.now();
      return new Promise(function (resolve) {
        var timer = setTimeout(function () {
          delete pendingFetchRequests[reqId];
          resolve(new Response(JSON.stringify({ error: "Virtual resource timeout" }), {
            status: 504,
            statusText: "Gateway Timeout",
            headers: { "Content-Type": "application/json; charset=utf-8" }
          }));
        }, 4000);
        pendingFetchRequests[reqId] = { resolve: resolve, timer: timer };
        post("fetch-resource", { requestId: reqId, url: parsed.path, method: method });
      });
    };
  }

  window.addEventListener("error", function (event) {
    var target = event.target;
    if (target && target !== window && target.nodeType === 1) {
      var tag = String(target.tagName || "").toLowerCase();
      if (tag === "script" || tag === "link" || tag === "img" || tag === "source" || tag === "video" || tag === "audio") {
        post("resource-error", {
          tag: tag,
          url: String(target.src || target.href || target.getAttribute("data-cc-src") || ""),
          message: "Failed to load " + tag + " resource."
        });
        return;
      }
    }
    post("runtime-error", {
      message: String((event && event.message) || "Unknown runtime error."),
      filename: String((event && event.filename) || ""),
      lineno: Number((event && event.lineno) || 0),
      colno: Number((event && event.colno) || 0),
      stack: event && event.error && event.error.stack ? truncate(event.error.stack, MAX_TEXT * 2) : ""
    });
  }, true);

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event ? event.reason : undefined;
    var entry = describe(reason);
    post("promise-rejection", {
      message: entry.text,
      stack: reason && reason.stack ? truncate(reason.stack, MAX_TEXT * 2) : entry.detail || ""
    });
  });

  var scrollScheduled = false;
  window.addEventListener("scroll", function () {
    if (scrollScheduled) return;
    scrollScheduled = true;
    setTimeout(function () {
      scrollScheduled = false;
      post("scroll-position", { x: window.scrollX || 0, y: window.scrollY || 0 });
    }, 120);
  }, { passive: true });

  function notifyReady() {
    if (readySent) return;
    readySent = true;
    hydrateDomAssets();
    post("preview-ready", { ready: true });
    if (RESTORE_HASH) {
      scrollToHash(RESTORE_HASH);
    } else if (RESTORE_X > 0 || RESTORE_Y > 0) {
      try { window.scrollTo(RESTORE_X, RESTORE_Y); } catch (error) {}
    }
  }

  function checkAllReferencedAssetsHydrated() {
    if (REFERENCED_ASSETS.length === 0) return true;
    for (var i = 0; i < REFERENCED_ASSETS.length; i += 1) {
      if (!hydratedAssetSet[REFERENCED_ASSETS[i]]) return false;
    }
    return true;
  }

  window.addEventListener("message", function (event) {
    if (event.source !== parentWindow) return;
    var data = event.data;
    if (!data || data.__ccHost !== 1 || data.instanceId !== INSTANCE_ID) return;

    if (data.type === "css-update") {
      var targetStyle = data.stylesheetPath
        ? document.querySelector('style[data-cc-stylesheet-path=' + JSON.stringify(String(data.stylesheetPath)) + ']')
        : document.getElementById("cc-injected-style");
      if (targetStyle) {
        var nextCss = String(data.css == null ? "" : data.css);
        if (data.hasAssetTokens) {
          targetStyle.setAttribute("data-cc-css-template", nextCss);
          targetStyle.textContent = replaceAssetTokensInCss(nextCss);
        } else {
          targetStyle.removeAttribute("data-cc-css-template");
          targetStyle.textContent = nextCss;
        }
        post("css-applied", {});
      }
    } else if (data.type === "assets-hydrate") {
      var list = Array.isArray(data.assets) ? data.assets : [];
      for (var i = 0; i < list.length; i += 1) {
        var item = list[i];
        if (!item || typeof item.path !== "string") continue;
        hydratedAssetSet[item.path] = true;
        if (item.found && (item.buffer || item.blob)) {
          try {
            var blob = item.blob instanceof Blob ? item.blob : new Blob([item.buffer], { type: item.mimeType || "application/octet-stream" });
            if (blobUrlByPath[item.path]) {
              try { URL.revokeObjectURL(blobUrlByPath[item.path]); } catch (e) {}
            }
            var bUrl = URL.createObjectURL(blob);
            blobUrlByPath[item.path] = bUrl;
            createdObjectUrls.push(bUrl);
          } catch (err) {}
        }
      }
      hydrateDomAssets();
      if (checkAllReferencedAssetsHydrated() && (document.readyState === "complete" || document.readyState === "interactive")) {
        notifyReady();
      }
    } else if (data.type === "fetch-resource-response") {
      var pending = pendingFetchRequests[data.requestId];
      if (!pending) return;
      clearTimeout(pending.timer);
      delete pendingFetchRequests[data.requestId];
      var status = Number(data.status || 404);
      var body = typeof data.body === "string" ? data.body : "";
      var contentType = typeof data.contentType === "string" ? data.contentType : "application/json; charset=utf-8";
      pending.resolve(new Response(status === 204 ? null : body, {
        status: status,
        headers: { "Content-Type": contentType }
      }));
    } else if (data.type === "request-scroll") {
      post("scroll-position", { x: window.scrollX || 0, y: window.scrollY || 0 });
    } else if (data.type === "probe") {
      post("preview-ready", { ready: true });
    }
  });

  window.addEventListener("pagehide", function () {
    for (var i = 0; i < createdObjectUrls.length; i += 1) {
      try { URL.revokeObjectURL(createdObjectUrls[i]); } catch (e) {}
    }
    createdObjectUrls.length = 0;
  });

  // Request referenced local assets immediately.
  if (REFERENCED_ASSETS.length > 0) {
    for (var ri = 0; ri < REFERENCED_ASSETS.length; ri += 1) {
      requestedAssetSet[REFERENCED_ASSETS[ri]] = true;
    }
    post("assets-request", { paths: REFERENCED_ASSETS });
  }

  if (META_REFRESH && META_REFRESH.href) {
    setTimeout(function () {
      post("navigate", { href: META_REFRESH.href, replace: true });
    }, Math.max(0, Math.min(30000, Number(META_REFRESH.delayMs) || 0)));
  }

  function onDomInteractiveOrComplete() {
    hydrateDomAssets();
    setTimeout(notifyReady, 0);
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    onDomInteractiveOrComplete();
  } else {
    document.addEventListener("DOMContentLoaded", onDomInteractiveOrComplete);
  }
  setTimeout(notifyReady, 800);
})();`;
}
