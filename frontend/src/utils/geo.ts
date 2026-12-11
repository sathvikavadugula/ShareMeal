export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  hyderabad: { lat: 17.385, lng: 78.4867 },
  secunderabad: { lat: 17.4399, lng: 78.4983 },
  'banjara hills': { lat: 17.4156, lng: 78.4357 },
  'jubilee hills': { lat: 17.4319, lng: 78.4073 },
  gachibowli: { lat: 17.4401, lng: 78.3489 },
  madhapur: { lat: 17.4483, lng: 78.3915 },
  kukatpally: { lat: 17.4947, lng: 78.3996 },
  dilsukhnagar: { lat: 17.3688, lng: 78.5247 },
  shamshabad: { lat: 17.2403, lng: 78.4294 },
  shadnagar: { lat: 17.0697, lng: 78.2045 },
  jadcherla: { lat: 16.7733, lng: 78.1408 },
  jcl: { lat: 16.7733, lng: 78.1408 },
  mahabubnagar: { lat: 16.7488, lng: 78.0035 },
  mbnr: { lat: 16.7488, lng: 78.0035 },
  wanaparthy: { lat: 16.3622, lng: 78.0617 },
  nagarkurnool: { lat: 16.4842, lng: 78.3134 },
  kurnool: { lat: 15.8281, lng: 78.0373 },
  warangal: { lat: 17.9689, lng: 79.5941 },
  karimnagar: { lat: 18.4386, lng: 79.1288 },
  nalgonda: { lat: 17.0575, lng: 79.2684 },
  nizamabad: { lat: 18.6725, lng: 78.0941 },
  khammam: { lat: 17.2473, lng: 80.1514 },
  sangareddy: { lat: 17.619, lng: 78.0818 },
  medak: { lat: 18.0487, lng: 78.2618 },
  siddipet: { lat: 18.1018, lng: 78.852 },
  vijayawada: { lat: 16.5062, lng: 80.648 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  tirupati: { lat: 13.6288, lng: 79.4192 },
  guntur: { lat: 16.3067, lng: 80.4365 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.209 },
  chennai: { lat: 13.0827, lng: 80.2707 },
};

export const SUGGESTED_CITIES = [
  'Mahabubnagar',
  'Jadcherla',
  'Hyderabad',
  'Secunderabad',
  'Banjara Hills',
  'Jubilee Hills',
  'Shamshabad',
  'Shadnagar',
  'Kurnool',
  'Wanaparthy',
  'Nagarkurnool',
  'Warangal',
  'Karimnagar',
  'Nalgonda',
  'Nizamabad',
  'Khammam',
];

function resolveCoords(locationText: string): { lat: number; lng: number } | null {
  if (!locationText) return null;
  const str = locationText.toLowerCase();
  for (const [key, coords] of Object.entries(CITY_COORDINATES)) {
    if (str.includes(key)) {
      return coords;
    }
  }
  return null;
}

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function getDonationDistanceKm(location: string, ngoCity: string): number | null {
  const ngoCoords = resolveCoords(ngoCity);
  const donCoords = resolveCoords(location);

  if (ngoCoords && donCoords) {
    return calculateDistanceKm(ngoCoords.lat, ngoCoords.lng, donCoords.lat, donCoords.lng);
  }

  if (ngoCity && location && location.toLowerCase().includes(ngoCity.toLowerCase())) {
    return 5;
  }

  return null;
}
