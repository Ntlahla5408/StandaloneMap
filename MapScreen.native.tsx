import MapView, { Region } from 'react-native-maps';
import { StyleSheet, Text, View } from 'react-native';

const initialRegion: Region = {
  latitude: -33.9608,
  longitude: 25.6022,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

export default function MapScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>StandaloneMap</Text>
        <Text style={styles.status}>Android native screen loaded</Text>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          initialRegion={initialRegion}
          showsCompass
          showsScale
          onMapReady={() => console.log('StandaloneMap: native map is ready')}
        />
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
    paddingBottom: 16,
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
  mapContainer: {
    flex: 1,
    backgroundColor: '#dce8ed',
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
