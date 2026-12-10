import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import type { DrivingRouteResult } from './routingService';
import { calculateRouteProgress } from './routeProgress';
import type { RouteProgress } from './routeProgress';

interface CurrentCoordinate {
  latitude: number;
  longitude: number;
}

export function useNavigationTracking(route: DrivingRouteResult | null) {
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<CurrentCoordinate | null>(null);
  const [locationStatus, setLocationStatus] = useState('Navigation is stopped.');
  const [routeProgress, setRouteProgress] = useState<RouteProgress | null>(null);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const startingRef = useRef(false);

  const stopNavigation = () => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    startingRef.current = false;
    setIsNavigating(false);
    setLocationStatus('Navigation is stopped.');
    setRouteProgress(null);
  };

  const startNavigation = async () => {
    if (!route || startingRef.current || isNavigating) return;
    startingRef.current = true;
    setLocationStatus('Requesting location permission…');

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationStatus('Location permission was denied. Allow location access to start navigation.');
        return;
      }

      setLocationStatus('Finding your current location…');
      const initialPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const initialCoordinate = {
        latitude: initialPosition.coords.latitude,
        longitude: initialPosition.coords.longitude,
      };
      setCurrentLocation(initialCoordinate);
      setLocationAccuracy(initialPosition.coords.accuracy ?? null);
      setRouteProgress(calculateRouteProgress(initialCoordinate, route.coordinates));

      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 5,
          timeInterval: 2000,
        },
        (position) => {
          const coordinate = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setCurrentLocation(coordinate);
          setLocationAccuracy(position.coords.accuracy ?? null);
          setRouteProgress(calculateRouteProgress(coordinate, route.coordinates));
          setLocationStatus('Live location is active.');
        },
        (reason) => setLocationStatus(`Location update error: ${reason}`),
      );

      subscriptionRef.current = subscription;
      setIsNavigating(true);
      setLocationStatus('Live location is active.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to access device location.';
      setLocationStatus(message);
    } finally {
      startingRef.current = false;
    }
  };

  useEffect(() => {
    if (!isNavigating || !currentLocation || !route) return;
    setRouteProgress(calculateRouteProgress(currentLocation, route.coordinates));
  }, [route, currentLocation, isNavigating]);

  useEffect(() => {
    if (!route && isNavigating) stopNavigation();
  }, [route, isNavigating]);

  useEffect(() => () => {
    subscriptionRef.current?.remove();
  }, []);

  return {
    isNavigating,
    currentLocation,
    locationStatus,
    locationAccuracy,
    routeProgress,
    startNavigation,
    stopNavigation,
  };
}
