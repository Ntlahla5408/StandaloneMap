import MapView, { Region } from 'react-native-maps';
import { StyleSheet, View } from 'react-native';

const initialRegion: Region = {
  latitude: -33.9608,
  longitude: 25.6022,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

export default function MapScreen() {
  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={initialRegion}
        showsCompass
        showsScale
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
});
