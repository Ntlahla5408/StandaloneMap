import { StyleSheet, Text, View } from 'react-native';

export default function MapScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>StandaloneMap</Text>
      <Text style={styles.message}>
        The browser map renderer will be added in the next implementation step.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f5f7f8',
  },
  title: {
    marginBottom: 8,
    fontSize: 22,
    fontWeight: '600',
    color: '#172b3a',
  },
  message: {
    maxWidth: 320,
    textAlign: 'center',
    lineHeight: 22,
    color: '#52616b',
  },
});
