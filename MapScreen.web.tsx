import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { INITIAL_MAP_CENTER, INITIAL_MAP_ZOOM } from './mapConfig';
import { MAP_MARKERS, MapMarkerData } from './mapMarkers';
import { MAP_ROUTES } from './mapRoutes';

const initialCenter: [number, number] = [
  INITIAL_MAP_CENTER.longitude,
  INITIAL_MAP_CENTER.latitude,
];

export default function MapScreen() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRefs = useRef<Map<string, maplibregl.Marker>>(new Map());
  const [mapReady, setMapReady] = useState(false);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  const selectedMarker = MAP_MARKERS.find(
    (marker) => marker.id === selectedMarkerId,
  );

  const focusMarker = (marker: MapMarkerData) => {
    setSelectedMarkerId(marker.id);
    mapRef.current?.flyTo({
      center: [marker.coordinate.longitude, marker.coordinate.latitude],
      zoom: 15,
      essential: true,
    });

    const mapMarker = markerRefs.current.get(marker.id);
    if (mapMarker && !mapMarker.getPopup()?.isOpen()) {
      mapMarker.togglePopup();
    }
  };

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

    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true }),
      'top-right',
    );
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    map.once('load', () => {
      MAP_ROUTES.forEach((route) => {
        const sourceId = `route-source-${route.id}`;
        const layerId = `route-line-${route.id}`;

        map.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {
              routeId: route.id,
              title: route.title,
            },
            geometry: {
              type: 'LineString',
              coordinates: route.coordinates.map((coordinate) => [
                coordinate.longitude,
                coordinate.latitude,
              ]),
            },
          },
        });

        map.addLayer({
          id: layerId,
          type: 'line',
          source: sourceId,
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#176b87',
            'line-width': 5,
          },
        });
      });

      setMapReady(true);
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
        setSelectedMarkerId(marker.id);
      });
      popup.on('close', () => {
        setSelectedMarkerId((currentId) =>
          currentId === marker.id ? null : currentId,
        );
      });

      const mapMarker = new maplibregl.Marker({ color: '#176b87' })
        .setLngLat([marker.coordinate.longitude, marker.coordinate.latitude])
        .setPopup(popup)
        .addTo(map);

      markerRefs.current.set(marker.id, mapMarker);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      markerRefs.current.clear();
    };
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>StandaloneMap</Text>
          <Text style={styles.status}>
            {selectedMarker
              ? `${selectedMarker.title} selected`
              : mapReady
                ? `Map ready · ${MAP_MARKERS.length} shared marker(s) · ${MAP_ROUTES.length} sample route(s)`
                : 'Loading map…'}
          </Text>
          <Text style={styles.routeLabel}>
            {MAP_ROUTES[0].title} · straight-line demonstration
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.markerList}
        >
          {MAP_MARKERS.map((marker) => (
            <Pressable
              key={marker.id}
              onPress={() => focusMarker(marker)}
              style={[
                styles.markerButton,
                selectedMarkerId === marker.id && styles.markerButtonSelected,
              ]}
            >
              <Text
                style={[
                  styles.markerButtonText,
                  selectedMarkerId === marker.id && styles.markerButtonTextSelected,
                ]}
              >
                {marker.title}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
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
    paddingBottom: 12,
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
  routeLabel: {
    marginTop: 5,
    fontSize: 12,
    color: '#176b87',
  },
  markerList: {
    paddingTop: 12,
    paddingBottom: 2,
    paddingRight: 8,
    gap: 8,
  },
  markerButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#b8cbd3',
  },
  markerButtonSelected: {
    backgroundColor: '#176b87',
    borderColor: '#176b87',
  },
  markerButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#244452',
  },
  markerButtonTextSelected: {
    color: '#ffffff',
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
