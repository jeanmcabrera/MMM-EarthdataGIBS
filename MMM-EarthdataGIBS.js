/* global Module, Log */

/**
 * MMM-EarthdataGIBS
 * Displays near-real-time NASA Earthdata Global Imagery Browse Services (GIBS)
 * satellite imagery on MagicMirror².
 */
Module.register("MMM-EarthdataGIBS", {
  defaults: {
    endpoint: "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi",
    layers: [
          {
                "id": "VIIRS_NOAA20_CorrectedReflectance_TrueColor",
                "title": "Global Daylight True Color",
                "format": "image/jpeg",
                "bbox": [
                      -75,
                      -180,
                      75,
                      180
                ],
                "width": 1080,
                "height": 450
          },
          {
                "id": "GOES-East_ABI_GeoColor",
                "title": "GOES-East Americas & Atlantic",
                "format": "image/jpeg",
                "bbox": [
                      -58,
                      -135,
                      58,
                      -15
                ],
                "width": 1080,
                "height": 1044
          },
          {
                "id": "VIIRS_NOAA20_DayNightBand_At_Sensor_Radiance",
                "title": "Europe Night Radiance",
                "format": "image/png",
                "bbox": [
                      32,
                      -15,
                      64,
                      42
                ],
                "width": 1080,
                "height": 606
          },
          {
                "id": "GHRSST_L4_MUR_Sea_Surface_Temperature",
                "title": "Atlantic Sea Surface Temp",
                "format": "image/png",
                "bbox": [
                      5,
                      -98,
                      45,
                      -18
                ],
                "width": 1080,
                "height": 540
          },
          {
                "id": "MODIS_Terra_CorrectedReflectance_Bands721",
                "title": "Amazon Basin SWIR False Color",
                "format": "image/jpeg",
                "bbox": [
                      -36,
                      -84,
                      14,
                      -32
                ],
                "width": 1080,
                "height": 1038
          },
          {
                "id": "IMERG_Precipitation_Rate",
                "title": "East Asia Global Rainfall",
                "format": "image/png",
                "bbox": [
                      10,
                      95,
                      55,
                      155
                ],
                "width": 1080,
                "height": 810,
                "baseLayer": "BlueMarble_NextGeneration"
          }
    ],
    overlays: ["Coastlines_15m"],
    bbox: [-58, -135, 58, -15],
    width: 1080,
    height: 1044,
    daysOffset: 1,
    maxFallbackDays: 4,
    cycleLayers: true,
    cycleDays: false,
    daysCycleRange: 7,
    cycleInterval: 15000,
    updateInterval: 3600000,
    fadeSpeed: 1200,
    brightness: 0.82,
    contrast: 1.08,
    saturation: 1,
    vignette: 0.55,
    maxDisplayWidth: "780px",
    maxDisplayHeight: "54vh",
    showCaption: true,
    showDate: true,
    showCoordinates: true,
    useNodeHelper: true
  },

  start: function () {
    Log.info("Starting module: " + this.name);
    this.activeLayerIndex = 0;
    this.activeDaysOffset = Number(this.config.daysOffset) || 1;
    this.imageSrc = null;
    this.resolvedDate = null;
    this.activeLayerMeta = null;
    this.errorMessage = null;
    this.cycleTimer = null;
    this.refreshTimer = null;

    this.normalizedLayers = this.normalizeLayers(this.config.layers);
    this.requestActiveImagery();
    this.scheduleTimers();
  },

  getStyles: function () {
    return ["MMM-EarthdataGIBS.css"];
  },

  normalizeLayers: function (layers) {
    if (!Array.isArray(layers) || layers.length === 0) {
      return [
        {
          id: "VIIRS_NOAA20_CorrectedReflectance_TrueColor",
          title: "VIIRS NOAA-20 True Color",
          format: "image/jpeg"
        }
      ];
    }
    return layers.map(function (entry) {
      if (typeof entry === "string") {
        return { id: entry, title: entry, format: "image/jpeg" };
      }
      return {
        id: entry.id,
        title: entry.title || entry.id,
        format: entry.format || "image/jpeg",
        baseLayer: entry.baseLayer || null,
        staticDate: entry.staticDate || null,
        bbox: Array.isArray(entry.bbox) && entry.bbox.length === 4 ? entry.bbox : null,
        width: entry.width || null,
        height: entry.height || null
      };
    });
  },

  scheduleTimers: function () {
    var self = this;
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    if (this.cycleTimer) clearInterval(this.cycleTimer);

    this.refreshTimer = setInterval(function () {
      self.requestActiveImagery();
    }, Math.max(60000, this.config.updateInterval));

    if (this.config.cycleDays) {
      this.cycleTimer = setInterval(function () {
        var maxRange = Math.max(2, Number(self.config.daysCycleRange) || 7);
        self.activeDaysOffset =
          self.activeDaysOffset <= 1 ? maxRange : self.activeDaysOffset - 1;
        self.requestActiveImagery();
      }, Math.max(5000, this.config.cycleInterval));
    } else if (this.config.cycleLayers && this.normalizedLayers.length > 1) {
      this.cycleTimer = setInterval(function () {
        self.activeLayerIndex =
          (self.activeLayerIndex + 1) % self.normalizedLayers.length;
        self.requestActiveImagery();
      }, Math.max(5000, this.config.cycleInterval));
    }
  },

  formatUtcDate: function (daysOffset) {
    var target = new Date(Date.now() - Math.max(0, daysOffset) * 86400000);
    var y = target.getUTCFullYear();
    var m = String(target.getUTCMonth() + 1).padStart(2, "0");
    var d = String(target.getUTCDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  },

  buildWmsUrl: function (layerObj, dateStr) {
    var stack = [];
    if (layerObj.baseLayer) stack.push(layerObj.baseLayer);
    stack.push(layerObj.id);
    if (Array.isArray(this.config.overlays)) {
      this.config.overlays.forEach(function (ov) {
        if (stack.indexOf(ov) === -1) stack.push(ov);
      });
    }

    var bbox = layerObj.bbox || this.config.bbox;
    var reqWidth = layerObj.width || this.config.width;
    var reqHeight = layerObj.height || this.config.height;

    var params = new URLSearchParams({
      SERVICE: "WMS",
      REQUEST: "GetMap",
      VERSION: "1.3.0",
      LAYERS: stack.join(","),
      STYLES: "",
      FORMAT: layerObj.format || "image/jpeg",
      CRS: "EPSG:4326",
      BBOX: bbox.join(","),
      WIDTH: String(reqWidth),
      HEIGHT: String(reqHeight),
      TIME: layerObj.staticDate || dateStr
    });

    if (layerObj.format === "image/png") {
      params.set("TRANSPARENT", "TRUE");
    }
    return this.config.endpoint + "?" + params.toString();
  },

  requestActiveImagery: function () {
    var layerObj = this.normalizedLayers[this.activeLayerIndex] || this.normalizedLayers[0];
    var offsetToUse = this.config.cycleDays
      ? this.activeDaysOffset
      : this.config.daysOffset;
    var dateStr = layerObj.staticDate || this.formatUtcDate(offsetToUse);

    var bbox = layerObj.bbox || this.config.bbox;
    var reqWidth = layerObj.width || this.config.width;
    var reqHeight = layerObj.height || this.config.height;

    if (this.config.useNodeHelper) {
      this.sendSocketNotification("GIBS_FETCH_IMAGERY", {
        moduleId: this.identifier,
        endpoint: this.config.endpoint,
        layer: layerObj,
        overlays: this.config.overlays,
        bbox: bbox,
        width: reqWidth,
        height: reqHeight,
        daysOffset: offsetToUse,
        maxFallbackDays: this.config.maxFallbackDays
      });
    } else {
      this.imageSrc = this.buildWmsUrl(layerObj, dateStr);
      this.resolvedDate = dateStr;
      this.activeLayerMeta = layerObj;
      this.errorMessage = null;
      this.updateDom(this.config.fadeSpeed);
    }
  },

  socketNotificationReceived: function (notification, payload) {
    if (!payload || payload.moduleId !== this.identifier) return;

    if (notification === "GIBS_IMAGERY_RESULT") {
      this.imageSrc = payload.dataUrl;
      this.resolvedDate = payload.resolvedDate;
      this.activeLayerMeta = payload.layer;
      this.errorMessage = null;
      this.updateDom(this.config.fadeSpeed);
    } else if (notification === "GIBS_IMAGERY_ERROR") {
      this.errorMessage = payload.message || "Unable to fetch NASA GIBS imagery";
      this.updateDom(this.config.fadeSpeed);
    }
  },

  formatCoord: function (val, axis) {
    var abs = Math.abs(Number(val)).toFixed(1);
    if (axis === "lat") return abs + "°" + (val >= 0 ? "N" : "S");
    return abs + "°" + (val >= 0 ? "E" : "W");
  },

  getDom: function () {
    var wrapper = document.createElement("div");
    wrapper.className = "mmm-gibs-wrapper";
    wrapper.style.maxWidth = this.config.maxDisplayWidth;

    if (this.errorMessage && !this.imageSrc) {
      var err = document.createElement("div");
      err.className = "mmm-gibs-status dimmed small";
      err.textContent = "NASA GIBS: " + this.errorMessage;
      wrapper.appendChild(err);
      return wrapper;
    }

    if (!this.imageSrc) {
      var loading = document.createElement("div");
      loading.className = "mmm-gibs-status dimmed small";
      loading.textContent = "Loading NASA Earthdata GIBS imagery...";
      wrapper.appendChild(loading);
      return wrapper;
    }

    var frame = document.createElement("div");
    frame.className = "mmm-gibs-frame";

    var img = document.createElement("img");
    img.className = "mmm-gibs-image";
    img.src = this.imageSrc;
    img.alt = (this.activeLayerMeta && this.activeLayerMeta.title) || "NASA Earthdata GIBS";
    if (this.config.maxDisplayHeight) {
      img.style.maxHeight = this.config.maxDisplayHeight;
    }
    img.style.filter =
      "brightness(" +
      this.config.brightness +
      ") contrast(" +
      this.config.contrast +
      ") saturate(" +
      this.config.saturation +
      ")";

    frame.appendChild(img);

    if (this.config.vignette > 0) {
      var vignette = document.createElement("div");
      vignette.className = "mmm-gibs-vignette";
      var spread = Math.round(48 * this.config.vignette);
      vignette.style.boxShadow =
        "inset 0 0 " + spread + "px " + Math.round(spread * 0.45) + "px #000000";
      frame.appendChild(vignette);
    }

    wrapper.appendChild(frame);

    if (this.config.showCaption || this.config.showDate || this.config.showCoordinates) {
      var meta = document.createElement("div");
      meta.className = "mmm-gibs-meta xsmall dimmed";
      var parts = [];
      if (this.config.showCaption && this.activeLayerMeta) {
        parts.push(this.activeLayerMeta.title);
      }
      if (this.config.showDate && this.resolvedDate) {
        parts.push(this.resolvedDate + " UTC");
      }
      var activeBbox = (this.activeLayerMeta && this.activeLayerMeta.bbox) || this.config.bbox;
      if (this.config.showCoordinates && Array.isArray(activeBbox) && activeBbox.length === 4) {
        parts.push(
          this.formatCoord(activeBbox[0], "lat") +
            "–" +
            this.formatCoord(activeBbox[2], "lat") +
            " / " +
            this.formatCoord(activeBbox[1], "lon") +
            "–" +
            this.formatCoord(activeBbox[3], "lon")
        );
      }
      meta.textContent = parts.join(" · ");
      wrapper.appendChild(meta);
    }

    return wrapper;
  },

  suspend: function () {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    if (this.cycleTimer) clearInterval(this.cycleTimer);
  },

  resume: function () {
    this.requestActiveImagery();
    this.scheduleTimers();
  }
});
