import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { INITIAL_MAP_CENTER, INITIAL_MAP_ZOOM } from './mapConfig';

const initialCenter: [number, number] = [
  INITIAL_MAP_CENTER.longitude,
  INITIAL_MAP_CENTER.latitude,
];

export default function MapScreen() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [mapStatus, setMapStatus] = useState('Loading map…');

  useEffect(() => {
    if (!mapContainerRef.current) {
      return;
    }

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: initialCenter,
      zoom: INITIAL_MAP_ZOOM,
      attributionControl: true,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true }),
      'top-right',
    );
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    map.once('load', () => {
      setMapStatus('Map ready · OpenFreeMap / MapLibre');
    });

    map.on('error', (event) => {
      console.error('StandaloneMap: web map error', event.error);
    });

    return () => {
      map.remove();
    };
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>StandaloneMap</Text>
          <Text style={styles.status}>{mapStatus}</Text>
        </View>
      </View>

      <View style={styles.mapContainer}>
        <div ref={mapContainerRef} style={styles.map} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: '#e8f2f6',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: '#172b3a',
  },
  status: {
    marginTop: 4,
    fontSize: 13,
    color: '#52616b',
  },
  mapContainer: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#dce8ed',
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
