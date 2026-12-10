import { useEffect, useRef, useState } from 'react';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { INITIAL_MAP_REGION } from './mapConfig';
import { MAP_MARKERS, MapMarkerData } from './mapMarkers';
import { MAP_ROUTES } from './mapRoutes';
import { DrivingRouteResult, getDrivingRoute } from './routingService';

const initialRegion: Region = INITIAL_MAP_REGION;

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
  const mapRef = useRef<MapView | null>(null);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [roadRoute, setRoadRoute] = useState<DrivingRouteResult | null>(null);
  const [routeStatus, setRouteStatus] = useState('Calculating road route…');

  const selectedMarker = MAP_MARKERS.find(
    (marker) => marker.id === selectedMarkerId,
  );

  useEffect(() => {
    const controller = new AbortController();

    getDrivingRoute(MAP_ROUTES[0], controller.signal)
      .then((result) => {
        setRoadRoute(result);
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

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!mapReady || !roadRoute || !mapRef.current) return;

    mapRef.current.fitToCoordinates(roadRoute.coordinates, {
      edgePadding: { top: 48, right: 48, bottom: 48, left: 48 },
      animated: true,
    });
  }, [mapReady, roadRoute]);

  const showFullRoute = () => {
    if (!roadRoute || !mapRef.current) return;
    setSelectedMarkerId(null);
    mapRef.current.fitToCoordinates(roadRoute.coordinates, {
      edgePadding: { top: 48, right: 48, bottom: 48, left: 48 },
      animated: true,
    });
  };

  const focusMarker = (marker: MapMarkerData) => {
    setSelectedMarkerId(marker.id);
    mapRef.current?.animateToRegion(
      {
        ...marker.coordinate,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      600,
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>StandaloneMap</Text>
        <Text style={styles.status}>
          {selectedMarker ? `${selectedMarker.title} selected` : routeStatus}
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
          disabled={!roadRoute}
          onPress={showFullRoute}
          style={[styles.fullRouteButton, !roadRoute && styles.fullRouteButtonDisabled]}
        >
          <Text style={styles.fullRouteButtonText}>Show full route</Text>
        </Pressable>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={initialRegion}
          showsCompass
          showsScale
          onMapReady={() => {
            console.log('StandaloneMap: native map is ready');
            setMapReady(true);
          }}
        >
          {roadRoute && (
            <>
              <Polyline
                coordinates={roadRoute.coordinates}
                strokeColor="#ffffff"
                strokeWidth={10}
                lineCap="round"
                lineJoin="round"
              />
              <Polyline
                coordinates={roadRoute.coordinates}
                strokeColor="#0878f9"
                strokeWidth={6}
                lineCap="round"
                lineJoin="round"
              />
            </>
          )}
          {MAP_MARKERS.map((marker, index) => (
            <Marker
              key={marker.id}
              coordinate={marker.coordinate}
              title={marker.title}
              description={marker.description}
              pinColor={
                index === 0
                  ? '#16a34a'
                  : index === MAP_MARKERS.length - 1
                    ? '#dc2626'
                    : '#176b87'
              }
              onPress={() => setSelectedMarkerId(marker.id)}
            />
          ))}
        </MapView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingTop: 56,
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
    fontSize: 14,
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
    backgroundColor: '#dce8ed',
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
