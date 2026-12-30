const NodeHelper = require("node_helper");
const Log = require("logger");

/**
 * Node Helper for MMM-EarthdataGIBS.
 * Fetches GIBS WMS imagery server-side, steps back automatically if today's
 * UTC pass has not yet been ingested (near-empty response), and returns a
 * cached data URL to the MagicMirror frontend.
 */
module.exports = NodeHelper.create({
  start: function () {
    Log.info("Starting node_helper for: " + this.name);
    this.cache = new Map();
    this.cacheTtlMs = 30 * 60 * 1000;
  },

  formatUtcDate: function (daysOffset) {
    const target = new Date(Date.now() - Math.max(0, daysOffset) * 86400000);
    const y = target.getUTCFullYear();
    const m = String(target.getUTCMonth() + 1).padStart(2, "0");
    const d = String(target.getUTCDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  },

  buildWmsUrl: function (payload, dateStr) {
    const layer = payload.layer || {};
    const stack = [];
    if (layer.baseLayer) stack.push(layer.baseLayer);
    stack.push(layer.id);
    if (Array.isArray(payload.overlays)) {
      payload.overlays.forEach((ov) => {
        if (!stack.includes(ov)) stack.push(ov);
      });
    }

    const params = new URLSearchParams({
      SERVICE: "WMS",
      REQUEST: "GetMap",
      VERSION: "1.3.0",
      LAYERS: stack.join(","),
      STYLES: "",
      FORMAT: layer.format || "image/jpeg",
      CRS: "EPSG:4326",
      BBOX: payload.bbox.join(","),
      WIDTH: String(payload.width),
      HEIGHT: String(payload.height),
      TIME: layer.staticDate || dateStr
    });

    if (layer.format === "image/png") {
      params.set("TRANSPARENT", "TRUE");
    }
    return payload.endpoint + "?" + params.toString();
  },

  socketNotificationReceived: async function (notification, payload) {
    if (notification !== "GIBS_FETCH_IMAGERY" || !payload) return;

    const layer = payload.layer || {};
    const maxAttempts = layer.staticDate
      ? 1
      : Math.max(1, Number(payload.maxFallbackDays) || 4);
    const startOffset = Math.max(0, Number(payload.daysOffset) || 1);

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const offset = startOffset + attempt;
      const dateStr = layer.staticDate || this.formatUtcDate(offset);
      const url = this.buildWmsUrl(payload, dateStr);
      const cached = this.cache.get(url);

      if (cached && Date.now() - cached.timestamp < this.cacheTtlMs) {
        this.sendSocketNotification("GIBS_IMAGERY_RESULT", {
          moduleId: payload.moduleId,
          dataUrl: cached.dataUrl,
          resolvedDate: dateStr,
          layer
        });
        return;
      }

      try {
        const res = await fetch(url, {
          headers: { "User-Agent": "MMM-EarthdataGIBS/1.0 MagicMirror" }
        });

        if (!res.ok) continue;

        const contentType = res.headers.get("content-type") || "";
        if (!contentType.startsWith("image/")) continue;

        const arrayBuf = await res.arrayBuffer();
        // GIBS returns tiny <3KB tiles when a UTC day has not yet been populated
        if (arrayBuf.byteLength < 3200 && attempt < maxAttempts - 1) {
          continue;
        }

        const base64 = Buffer.from(arrayBuf).toString("base64");
        const dataUrl = "data:" + contentType.split(";")[0] + ";base64," + base64;

        this.cache.set(url, { dataUrl, timestamp: Date.now() });
        if (this.cache.size > 24) {
          const oldestKey = this.cache.keys().next().value;
          this.cache.delete(oldestKey);
        }

        this.sendSocketNotification("GIBS_IMAGERY_RESULT", {
          moduleId: payload.moduleId,
          dataUrl,
          resolvedDate: dateStr,
          layer
        });
        return;
      } catch (err) {
        Log.warn("MMM-EarthdataGIBS fetch warning (" + dateStr + "): " + err.message);
      }
    }

    this.sendSocketNotification("GIBS_IMAGERY_ERROR", {
      moduleId: payload.moduleId,
      message: "No satellite pass available for selected date window."
    });
  }
});
