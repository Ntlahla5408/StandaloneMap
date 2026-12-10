export interface MapMarkerData {
  id: string;
  title: string;
  description: string;
  coordinate: {
    latitude: number;
    longitude: number;
  };
}

export const MAP_MARKERS: MapMarkerData[] = [
  {
    id: 'gqeberha-test-location-1',
    title: 'Gqeberha Test Location 1',
    description: 'First sample marker for testing shared map locations.',
    coordinate: {
      latitude: -33.9608,
      longitude: 25.6022,
    },
  },
  {
    id: 'gqeberha-test-location-2',
    title: 'Gqeberha Test Location 2',
    description: 'Second sample marker, positioned near the first marker.',
    coordinate: {
      latitude: -33.965,
      longitude: 25.61,
    },
  },
  {
    id: 'gqeberha-test-location-3',
    title: 'Gqeberha Test Location 3',
    description: 'Third sample marker, positioned near the other markers.',
    coordinate: {
      latitude: -33.9545,
      longitude: 25.6085,
    },
  },
];
