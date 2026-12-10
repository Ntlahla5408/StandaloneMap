export interface LocationSearchResult {
  id: string;
  title: string;
  displayName: string;
  coordinate: {
    latitude: number;
    longitude: number;
  };
}

interface NominatimSearchItem {
  place_id: number;
  osm_type: string;
  osm_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
}

export async function searchLocations(
  query: string,
  signal?: AbortSignal,
): Promise<LocationSearchResult[]> {
  const trimmedQuery = query.trim();
  if (trimmedQuery.length < 3) {
    throw new Error('Enter at least 3 characters to search.');
  }

  const parameters = new URLSearchParams({
    format: 'jsonv2',
    limit: '6',
    q: trimmedQuery,
    addressdetails: '1',
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${parameters.toString()}`,
    {
      signal,
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Location search returned HTTP ${response.status}.`);
  }

  const results = (await response.json()) as NominatimSearchItem[];

  return results.map((item) => ({
    id: `${item.osm_type}-${item.osm_id || item.place_id}`,
    title: item.name?.trim() || item.display_name.split(',')[0],
    displayName: item.display_name,
    coordinate: {
      latitude: Number(item.lat),
      longitude: Number(item.lon),
    },
  })).filter((item) =>
    Number.isFinite(item.coordinate.latitude) &&
    Number.isFinite(item.coordinate.longitude),
  );
}
