const HEADERS = {
  'User-Agent': 'CalifncoWaterPurifierApp/1.0 (https://califnco-admin-rosy.vercel.app)',
  Accept: 'application/json',
};

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function formatPhotonFeature(feature) {
  const props = feature?.properties || {};
  const coords = feature?.geometry?.coordinates || [];
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  const parts = [
    props.name,
    props.street,
    props.suburb || props.district || props.locality,
    props.city || props.county,
    props.state,
    props.postcode,
    props.country,
  ].filter(Boolean);

  return {
    displayName: parts.join(', '),
    lat,
    lng,
  };
}

export async function searchPlaces(query) {
  const trimmed = String(query || '').trim();
  if (!trimmed) return [];

  // 1. Try OpenStreetMap Nominatim (India-biased first, then global)
  try {
    const inUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      trimmed,
    )}&format=jsonv2&limit=6&addressdetails=1&countrycodes=in`;
    let data = await fetchJsonWithTimeout(inUrl, { headers: HEADERS });
    if (!Array.isArray(data) || data.length === 0) {
      const globalUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        trimmed,
      )}&format=jsonv2&limit=6&addressdetails=1`;
      data = await fetchJsonWithTimeout(globalUrl, { headers: HEADERS });
    }
    if (Array.isArray(data) && data.length > 0) {
      const mapped = data
        .map((item) => ({
          displayName: String(item.display_name || ''),
          lat: Number(item.lat),
          lng: Number(item.lon),
        }))
        .filter((p) => p.displayName && Number.isFinite(p.lat) && Number.isFinite(p.lng));
      if (mapped.length > 0) return mapped;
    }
  } catch {
    // Fall through to Photon OSM geocoder
  }

  // 2. Fallback to Photon (free OpenStreetMap geocoding, no API key required)
  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
    trimmed,
  )}&limit=6`;
  const photonData = await fetchJsonWithTimeout(photonUrl, { headers: { Accept: 'application/json' } });
  const features = Array.isArray(photonData?.features) ? photonData.features : [];
  return features
    .map(formatPhotonFeature)
    .filter((p) => p.displayName && Number.isFinite(p.lat) && Number.isFinite(p.lng));
}

export async function reverseGeocode(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat.toFixed(
      6,
    )}&lon=${lng.toFixed(6)}&format=jsonv2`;
    const data = await fetchJsonWithTimeout(url, { headers: HEADERS });
    const name = String(data?.display_name || '').trim();
    if (name) return name;
  } catch {
    // Fall through to Photon reverse geocoding
  }

  try {
    const photonUrl = `https://photon.komoot.io/reverse?lon=${lng.toFixed(
      6,
    )}&lat=${lat.toFixed(6)}`;
    const data = await fetchJsonWithTimeout(photonUrl, {
      headers: { Accept: 'application/json' },
    });
    const first = Array.isArray(data?.features) ? data.features[0] : null;
    if (first) {
      const formatted = formatPhotonFeature(first);
      if (formatted.displayName) return formatted.displayName;
    }
  } catch {
    // Return null so caller falls back to pinned coordinates
  }
  return null;
}
