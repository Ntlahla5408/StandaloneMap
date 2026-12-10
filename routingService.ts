import { MapRouteData } from './mapRoutes';

export interface DrivingRouteResult {
  coordinates: {
    latitude: number;
    longitude: number;
  }[];
  distanceMeters: number;
  durationSeconds: number;
}

interface OsrmRouteResponse {
  code: string;
  message?: string;
  routes?: {
    distance: number;
    duration: number;
    geometry: {
      coordinates: [number, number][];
    };
  }[];
}

export async function getDrivingRoute(
  route: MapRouteData,
  signal?: AbortSignal,
): Promise<DrivingRouteResult> {
  if (route.coordinates.length < 2) {
    throw new Error('A route requires at least two waypoints.');
  }

  const coordinates = route.coordinates
    .map((coordinate) => `${coordinate.longitude},${coordinate.latitude}`)
    .join(';');

  const url =
    `https://router.project-osrm.org/route/v1/driving/${coordinates}` +
    '?overview=full&geometries=geojson&steps=false';

  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Routing service returned HTTP ${response.status}.`);
  }

  const data = (await response.json()) as OsrmRouteResponse;

  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error(data.message || 'No driving route was found.');
  }

  const bestRoute = data.routes[0];

  return {
    coordinates: bestRoute.geometry.coordinates.map(([longitude, latitude]) => ({
      latitude,
      longitude,
    })),
    distanceMeters: bestRoute.distance,
    durationSeconds: bestRoute.duration,
  };
}
