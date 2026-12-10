import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { INITIAL_MAP_CENTER, INITIAL_MAP_ZOOM } from './mapConfig';
import { MAP_MARKERS } from './mapMarkers';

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
      setMapStatus(`Map ready · ${MAP_MARKERS.length} shared marker(s)`);
    });

    map.on('error', (event) => {
      console.error('StandaloneMap: web map error', event.error);
    });

    MAP_MARKERS.forEach((marker) => {
      const popupContent = document.createElement('div');
      const title = document.createElement('strong');
      const description = document.createElement('p');

      title.textContent = marker.title;
      description.textContent = marker.description;
      description.style.margin = '6px 0 0';

      popupContent.append(title, description);

      const popup = new maplibregl.Popup({ offset: 25 }).setDOMContent(popupContent);

      popup.on('open', () => {
        setMapStatus(`${marker.title} selected`);
      });
      popup.on('close', () => {
        setMapStatus(`Map ready · ${MAP_MARKERS.length} shared marker(s)`);
      });

      new maplibregl.Marker({ color: '#176b87' })
        .setLngLat([marker.coordinate.longitude, marker.coordinate.latitude])
        .setPopup(popup)
        .addTo(map);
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
