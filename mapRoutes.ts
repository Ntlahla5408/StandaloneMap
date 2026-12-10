import { MAP_MARKERS } from './mapMarkers';

export interface MapRouteData {
  id: string;
  title: string;
  description: string;
  coordinates: {
    latitude: number;
    longitude: number;
  }[];
}

export const MAP_ROUTES: MapRouteData[] = [
  {
    id: 'sample-gqeberha-route',
    title: 'Sample Gqeberha Route',
    description: 'A driving route connecting the three test locations in order.',
    coordinates: [
      MAP_MARKERS[0].coordinate,
      MAP_MARKERS[1].coordinate,
      MAP_MARKERS[2].coordinate,
    ],
  },
];
