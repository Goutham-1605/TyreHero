// Formula:
// a = sin²(Δlat/2) + cos(lat1) × cos(lat2) × sin²(Δlng/2)
// c = 2 × atan2(√a, √(1−a))
// d = R × c
// where R = 6371 km (Earth's radius)

const haversineDistance = (lat1, lng1, lat2, lng2) => {
  const EARTH_RADIUS_KM = 6371;

  
  const toRad = (degrees) => (degrees * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1); 
  const dLng = toRad(lng2 - lng1); 
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = EARTH_RADIUS_KM * c;

  
  return parseFloat(distance.toFixed(2));
};

module.exports = haversineDistance;