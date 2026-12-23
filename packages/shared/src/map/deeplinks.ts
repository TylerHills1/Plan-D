export interface LatLng {
  lat: number;
  lng: number;
}

/** Opens Google Maps directions to the point, using transit, from the viewer's location. */
export function googleMapsDirectionsUrl(destination: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}&travelmode=transit`;
}

/** Opens Apple Maps directions to the point, from the viewer's location. */
export function appleMapsDirectionsUrl(destination: LatLng): string {
  return `https://maps.apple.com/?daddr=${destination.lat},${destination.lng}&dirflg=r`;
}
