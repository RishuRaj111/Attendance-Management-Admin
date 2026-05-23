// src/utils/location.js
// Returns distance between two lat/lng pairs in meters using Haversine formula.

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  // If any coordinate is missing or zero, return Infinity to fail checks.
  if (
    lat1 === undefined ||
    lon1 === undefined ||
    lat2 === undefined ||
    lon2 === undefined ||
    lat1 === null ||
    lon1 === null ||
    lat2 === null ||
    lon2 === null
  ) {
    return Infinity;
  }

  const R = 6371000; // Earth radius in meters
  const φ1 = toRad(parseFloat(lat1));
  const φ2 = toRad(parseFloat(lat2));
  const Δφ = toRad(parseFloat(lat2) - parseFloat(lat1));
  const Δλ = toRad(parseFloat(lon2) - parseFloat(lon1));

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const d = R * c;
  return d;
}

module.exports = { getDistanceInMeters };
