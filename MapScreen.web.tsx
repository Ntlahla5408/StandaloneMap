import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { INITIAL_MAP_CENTER, INITIAL_MAP_ZOOM } from './mapConfig';
import { MAP_MARKERS, MapMarkerData } from './mapMarkers';
import { MAP_ROUTES } from './mapRoutes';
import { DrivingRouteResult, getDrivingRoute } from './routingService';

const initialCenter: [number, number] = [
  INITIAL_MAP_CENTER.longitude,
  INITIAL_MAP_CENTER.latitude,
];

function formatDistance(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(1)} km`
    : `${Math.round(meters)} m`;
}

function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes >= 60
    ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min`
    : `${minutes} min`;
}

export default function MapScreen() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRefs = useRef<Map<string, maplibregl.Marker>>(new Map());
  const routeBoundsRef = useRef<maplibregl.LngLatBounds | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [routeStatus, setRouteStatus] = useState('Calculating road route…');

  const selectedMarker = MAP_MARKERS.find(
    (marker) => marker.id === selectedMarkerId,
  );

  const showFullRoute = () => {
    const map = mapRef.current;
    const routeBounds = routeBoundsRef.current;
    if (!map || !routeBounds) return;

    markerRefs.current.forEach((marker) => marker.getPopup()?.remove());
    setSelectedMarkerId(null);
    map.fitBounds(routeBounds, {
      padding: 56,
      maxZoom: 15,
      duration: 800,
    });
  };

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
    if (!mapContainerRef.current) return;

    const controller = new AbortController();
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
      setMapReady(true);

      getDrivingRoute(MAP_ROUTES[0], controller.signal)
        .then((result: DrivingRouteResult) => {
          if (controller.signal.aborted) return;

          map.addSource('driving-route-source', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: { routeId: MAP_ROUTES[0].id },
              geometry: {
                type: 'LineString',
                coordinates: result.coordinates.map((coordinate) => [
                  coordinate.longitude,
                  coordinate.latitude,
                ]),
              },
            },
          });

          map.addLayer({
            id: 'driving-route-casing',
            type: 'line',
            source: 'driving-route-source',
            layout: {
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#ffffff',
              'line-width': 10,
            },
          });

          map.addLayer({
            id: 'driving-route-line',
            type: 'line',
            source: 'driving-route-source',
            layout: {
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#0878f9',
              'line-width': 6,
            },
          });

          const routeBounds = new maplibregl.LngLatBounds();
          result.coordinates.forEach((coordinate) => {
            routeBounds.extend([coordinate.longitude, coordinate.latitude]);
          });
          routeBoundsRef.current = routeBounds;
          map.fitBounds(routeBounds, {
            padding: 56,
            maxZoom: 15,
            duration: 800,
          });

          setRouteStatus(
            `Road route · ${formatDistance(result.distanceMeters)} · ${formatDuration(result.durationSeconds)}`,
          );
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          const message = error instanceof Error ? error.message : 'Unknown routing error';
          setRouteStatus(`Road route unavailable · ${message}`);
          console.error('StandaloneMap: routing error', error);
        });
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
      popup.on('open', () => setSelectedMarkerId(marker.id));
      popup.on('close', () => {
        setSelectedMarkerId((currentId) =>
          currentId === marker.id ? null : currentId,
        );
      });

      const markerColor =
        marker.id === MAP_MARKERS[0].id
          ? '#16a34a'
          : marker.id === MAP_MARKERS[MAP_MARKERS.length - 1].id
            ? '#dc2626'
            : '#176b87';

      const mapMarker = new maplibregl.Marker({ color: markerColor })
        .setLngLat([marker.coordinate.longitude, marker.coordinate.latitude])
        .setPopup(popup)
        .addTo(map);
      markerRefs.current.set(marker.id, mapMarker);
    });

    return () => {
      controller.abort();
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
                ? routeStatus
                : 'Loading map…'}
          </Text>
          <Text style={styles.routeLabel}>
            {MAP_ROUTES[0].title} · real road route (driving)
          </Text>
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.startDot]} />
              <Text style={styles.legendText}>Start</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.waypointDot]} />
              <Text style={styles.legendText}>Intermediate stop</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.destinationDot]} />
              <Text style={styles.legendText}>Destination</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={styles.routeSwatch} />
              <Text style={styles.legendText}>Driving route</Text>
            </View>
          </View>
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
        <Pressable
          accessibilityRole="button"
          disabled={!routeBoundsRef.current}
          onPress={showFullRoute}
          style={[
            styles.fullRouteButton,
            !routeBoundsRef.current && styles.fullRouteButtonDisabled,
          ]}
        >
          <Text style={styles.fullRouteButtonText}>Show full route</Text>
        </Pressable>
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

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 14,
    rowGap: 7,
    marginTop: 9,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  startDot: {
    backgroundColor: '#16a34a',
  },
  waypointDot: {
    backgroundColor: '#176b87',
  },
  destinationDot: {
    backgroundColor: '#dc2626',
  },
  routeSwatch: {
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#0878f9',
  },
  legendText: {
    fontSize: 11,
    color: '#52616b',
  },
  markerList: {
    paddingTop: 12,
    paddingBottom: 2,
    paddingRight: 8,
    gap: 8,
  },
  fullRouteButton: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#176b87',
  },
  fullRouteButtonDisabled: {
    opacity: 0.45,
  },
  fullRouteButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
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
