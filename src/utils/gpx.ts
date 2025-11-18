

export interface TrackPoint {
  lat: number;
  lon: number;
  ele: number;
  time?: Date;
  distanceFromStart: number;
  gradient: number;
}

export interface RouteStats {
  name: string | null;
  totalDistance: number; // meters
  elevationGain: number; // meters
  elevationLoss: number; // meters
  minElevation: number;
  maxElevation: number;
  points: TrackPoint[];
  geoJson: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  geoJson2D: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  wallGeoJson: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
}

function getDistanceFromLatLonInM(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000; // Radius of the earth in m
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in m
  return d;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export const parseGPX = (gpxContent: string): RouteStats => {
  const parser = new DOMParser();
  const gpx = parser.parseFromString(gpxContent, "text/xml");

  // Try to extract a human-friendly route name from <trk><name>
  const nameNode = gpx.querySelector("trk > name") || gpx.querySelector("name");
  const routeName = nameNode?.textContent?.trim() || null;

  // We can use togeojson to get the basic geometry, but we need to parse manually for elevation and time to be precise with gradients
  // Actually, let's do manual parsing for points to get full control
  const trkpts = gpx.querySelectorAll("trkpt");
  const points: TrackPoint[] = [];

  let totalDistance = 0;
  let elevationGain = 0;
  let elevationLoss = 0;
  let minElevation = Infinity;
  let maxElevation = -Infinity;

  for (let i = 0; i < trkpts.length; i++) {
    const pt = trkpts[i];
    const lat = parseFloat(pt.getAttribute("lat") || "0");
    const lon = parseFloat(pt.getAttribute("lon") || "0");
    const ele = parseFloat(pt.querySelector("ele")?.textContent || "0");
    const timeStr = pt.querySelector("time")?.textContent;
    const time = timeStr ? new Date(timeStr) : undefined;

    let distanceFromStart = 0;
    let gradient = 0;

    if (i > 0) {
      const prev = points[i - 1];
      const dist = getDistanceFromLatLonInM(prev.lat, prev.lon, lat, lon);
      totalDistance += dist;
      distanceFromStart = totalDistance;

      const eleDiff = ele - prev.ele;
      if (eleDiff > 0) elevationGain += eleDiff;
      if (eleDiff < 0) elevationLoss += Math.abs(eleDiff);

      if (dist > 0) {
        gradient = (eleDiff / dist) * 100;
      }
    }

    if (ele < minElevation) minElevation = ele;
    if (ele > maxElevation) maxElevation = ele;

    points.push({
      lat,
      lon,
      ele,
      time,
      distanceFromStart,
      gradient
    });
  }

  // Create GeoJSON with segments for coloring
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  const wallFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const width = 0.0001; // Approx 10m width for the wall

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];

    const relativeHeight = p2.ele - minElevation;
    const exaggeratedHeight = relativeHeight * 4; // exaggerate for visibility

    features.push({
      type: "Feature",
      properties: {
        gradient: p2.gradient,
        ele: p2.ele,
        minEle: minElevation,
        relativeHeight,
        exaggeratedHeight,
        distance: p2.distanceFromStart
      },
      geometry: {
        type: "LineString",
        coordinates: [
          [p1.lon, p1.lat, p1.ele],
          [p2.lon, p2.lat, p2.ele]
        ]
      }
    });

    // Calculate wall polygon
    const dx = p2.lon - p1.lon;
    const dy = p2.lat - p1.lat;
    const len = Math.sqrt(dx * dx + dy * dy);

    if (len > 0) {
      const nx = (-dy / len) * width;
      const ny = (dx / len) * width;

      wallFeatures.push({
        type: "Feature",
        properties: {
          gradient: p2.gradient,
          ele: p2.ele,
          minEle: minElevation,
          relativeHeight,
          exaggeratedHeight,
          base: p1.ele, // Absolute base elevation
          height: p1.ele + exaggeratedHeight // Absolute top elevation
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [p1.lon + nx, p1.lat + ny],
            [p2.lon + nx, p2.lat + ny],
            [p2.lon - nx, p2.lat - ny],
            [p1.lon - nx, p1.lat - ny],
            [p1.lon + nx, p1.lat + ny]
          ]]
        }
      });
    }
  }

  return {
    name: routeName,
    totalDistance,
    elevationGain,
    elevationLoss,
    minElevation,
    maxElevation,
    points,
    geoJson: {
      type: "FeatureCollection",
      features
    },
    geoJson2D: {
      type: "FeatureCollection",
      features: features.map(f => ({
        ...f,
        geometry: {
          ...f.geometry,
          coordinates: f.geometry.coordinates.map(c => [c[0], c[1]])
        }
      }))
    },
    wallGeoJson: {
      type: "FeatureCollection",
      features: wallFeatures
    }
  };
};
