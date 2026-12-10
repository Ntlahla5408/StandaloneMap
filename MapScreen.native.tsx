import { useRef, useState } from 'react';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { INITIAL_MAP_REGION } from './mapConfig';
import { MAP_MARKERS, MapMarkerData } from './mapMarkers';
import { MAP_ROUTES } from './mapRoutes';

const initialRegion: Region = INITIAL_MAP_REGION;

export default function MapScreen() {
  const mapRef = useRef<MapView | null>(null);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  const selectedMarker = MAP_MARKERS.find(
    (marker) => marker.id === selectedMarkerId,
  );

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
          {selectedMarker
            ? `${selectedMarker.title} selected`
            : `Native map · ${MAP_MARKERS.length} shared marker(s) · ${MAP_ROUTES.length} sample route(s)`}
        </Text>
        <Text style={styles.routeLabel}>
          {MAP_ROUTES[0].title} · straight-line demonstration
        </Text>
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
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={initialRegion}
          showsCompass
          showsScale
          onMapReady={() => console.log('StandaloneMap: native map is ready')}
        >
          {MAP_ROUTES.map((route) => (
            <Polyline
              key={route.id}
              coordinates={route.coordinates}
              strokeColor="#176b87"
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
          ))}
          {MAP_MARKERS.map((marker) => (
            <Marker
              key={marker.id}
              coordinate={marker.coordinate}
              title={marker.title}
              description={marker.description}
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
    backgroundColor: '#dce8ed',
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
