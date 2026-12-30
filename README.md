# MMM-EarthdataGIBS

A MagicMirror² module that displays near-real-time satellite imagery from **NASA Earthdata Global Imagery Browse Services (GIBS)** via open WMS 1.3.0 endpoints (no API key required).

## Features

- Direct integration with NASA GIBS (`gibs.earthdata.nasa.gov`) supporting True Color, Day/Night Band, Sea Surface Temperature, IMERG Rainfall, Aerosol Optical Depth, and GOES GeoColor layers.
- Server-side `node_helper.js` image caching and automatic UTC date fallback when the current day's satellite pass is still downlinking.
- Smart-mirror optical controls: brightness, contrast, saturation/monochrome mode, and edge vignette blending into pure `#000000` two-way mirror glass.
- Layer cycling and custom geographic bounding boxes (`latMin, lonMin, latMax, lonMax`).

## Installation

```bash
cd ~/MagicMirror/modules
# Extract MMM-EarthdataGIBS.zip here or create the MMM-EarthdataGIBS directory
```

Verify the directory contains:
- `MMM-EarthdataGIBS.js`
- `node_helper.js`
- `MMM-EarthdataGIBS.css`
- `package.json`

## Configuration

Add the following block to `~/MagicMirror/config/config.js`:

```javascript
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
```

## Verified NASA GIBS Layers

| Layer ID | Title | Cadence | Resolution |
| :--- | :--- | :--- | :--- |
| `VIIRS_NOAA20_CorrectedReflectance_TrueColor` | VIIRS NOAA-20 True Color | Daily | 375 m |
| `VIIRS_NOAA21_CorrectedReflectance_TrueColor` | VIIRS NOAA-21 True Color | Daily | 375 m |
| `MODIS_Terra_CorrectedReflectance_TrueColor` | MODIS Terra True Color | Daily | 250 m |
| `MODIS_Aqua_CorrectedReflectance_TrueColor` | MODIS Aqua True Color | Daily | 250 m |
| `VIIRS_NOAA20_DayNightBand_At_Sensor_Radiance` | VIIRS Day/Night Band Radiance | Daily | 750 m |
| `MODIS_Terra_CorrectedReflectance_Bands721` | MODIS Bands 7-2-1 False Color | Daily | 250 m |
| `VIIRS_NOAA20_CorrectedReflectance_BandsM11-I2-I1` | VIIRS Bands M11-I2-I1 False Color | Daily | 375 m |
| `VIIRS_CityLights_2012` | Black Marble City Lights | Static Baseline | 500 m |
| `GHRSST_L4_MUR_Sea_Surface_Temperature` | MUR Sea Surface Temperature | Daily (2d lag) | 1 km |
| `IMERG_Precipitation_Rate` | IMERG Global Precipitation Rate | Daily (2d lag) | 10 km |
| `MODIS_Terra_Aerosol` | MODIS Aerosol Optical Depth | Daily | 10 km |
| `GOES-East_ABI_GeoColor` | GOES-East ABI GeoColor | Daily Composite | 1 km |
| `GOES-West_ABI_GeoColor` | GOES-West ABI GeoColor | Daily Composite | 1 km |
| `BlueMarble_NextGeneration` | Blue Marble Next Generation | Static Baseline | 500 m |
