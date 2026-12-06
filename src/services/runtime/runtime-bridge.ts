const MAX_TEXT = 4000;
const MAX_ARGS = 24;

/**
 * Builds the script injected at the very start of the preview document.
 * It is intentionally plain ES5-compatible JavaScript so it runs before any user code.
 */
export function createRuntimeBridgeScript(
  instanceId: string,
  revision: number,
  restoreScroll: { x: number; y: number },
): string {
  const id = JSON.stringify(instanceId);
  const rev = Number.isFinite(revision) ? Math.floor(revision) : 0;
  const sx = Number.isFinite(restoreScroll.x) ? Math.max(0, Math.floor(restoreScroll.x)) : 0;
  const sy = Number.isFinite(restoreScroll.y) ? Math.max(0, Math.floor(restoreScroll.y)) : 0;

  return `(function () {
  "use strict";
  var INSTANCE_ID = ${id};
  var REVISION = ${rev};
  var RESTORE_X = ${sx};
  var RESTORE_Y = ${sy};
  var MAX_TEXT = ${MAX_TEXT};
  var MAX_ARGS = ${MAX_ARGS};
  var readySent = false;
  var parentWindow = window.parent;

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

  window.addEventListener("error", function (event) {
    var target = event.target;
    if (target && target !== window && target.nodeType === 1) {
      var tag = String(target.tagName || "").toLowerCase();
      if (tag === "script" || tag === "link" || tag === "img" || tag === "source" || tag === "video" || tag === "audio") {
        post("resource-error", {
          tag: tag,
          url: String(target.src || target.href || ""),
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

  window.addEventListener("message", function (event) {
    if (event.source !== parentWindow) return;
    var data = event.data;
    if (!data || data.__ccHost !== 1 || data.instanceId !== INSTANCE_ID) return;
    if (data.type === "css-update") {
      var style = document.getElementById("cc-injected-style");
      if (style) {
        style.textContent = String(data.css == null ? "" : data.css);
        post("css-applied", {});
      }
    } else if (data.type === "request-scroll") {
      post("scroll-position", { x: window.scrollX || 0, y: window.scrollY || 0 });
    } else if (data.type === "probe") {
      post("preview-ready", { ready: true });
    }
  });

  function notifyReady() {
    if (readySent) return;
    readySent = true;
    post("preview-ready", { ready: true });
    if (RESTORE_X > 0 || RESTORE_Y > 0) {
      try { window.scrollTo(RESTORE_X, RESTORE_Y); } catch (error) {}
    }
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(notifyReady, 0);
  } else {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(notifyReady, 0); });
  }
  setTimeout(notifyReady, 1200);
})();`;
}
