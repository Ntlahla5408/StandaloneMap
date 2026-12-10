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
    id: 'gqeberha-test-location',
    title: 'Gqeberha Test Location',
    description: 'This marker is shared across Android, iOS and web.',
    coordinate: {
      latitude: -33.9608,
      longitude: 25.6022,
    },
  },
];
