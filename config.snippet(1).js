{
  module: "MMM-EarthdataGIBS",
  position: "middle_center",
  config: {
        "layers": [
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
        "overlays": [
          "Coastlines_15m"
        ],
        "bbox": [
          -58,
          -135,
          58,
          -15
        ],
        "width": 1080,
        "height": 1044,
        "daysOffset": 1,
        "cycleLayers": true,
        "cycleDays": false,
        "daysCycleRange": 7,
        "cycleInterval": 15000,
        "updateInterval": 3600000,
        "fadeSpeed": 1200,
        "brightness": 0.82,
        "contrast": 1.08,
        "saturation": 1,
        "vignette": 0.55,
        "maxDisplayWidth": "780px",
        "maxDisplayHeight": "54vh",
        "showCaption": true,
        "showDate": true,
        "showCoordinates": true,
        "useNodeHelper": true
      }
},