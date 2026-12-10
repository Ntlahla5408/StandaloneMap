import { useEffect, useRef, useState } from 'react';
import { MAP_MARKERS, MapMarkerData } from './mapMarkers';
import { MapRouteData } from './mapRoutes';
import { DrivingRouteResult, getDrivingRoute } from './routingService';
import { LocationSearchResult, searchLocations } from './locationSearchService';

export function useRoutePlanner() {
  const [stops, setStops] = useState<MapMarkerData[]>(MAP_MARKERS);
  const [roadRoute, setRoadRoute] = useState<DrivingRouteResult | null>(null);
  const [routeStatus, setRouteStatus] = useState('Calculating road route…');
  const [isRouting, setIsRouting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [searchStatus, setSearchStatus] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const searchControllerRef = useRef<AbortController | null>(null);
  const routeControllerRef = useRef<AbortController | null>(null);
  const lastSearchStartedAtRef = useRef(0);

  useEffect(() => {
    if (stops.length < 2) {
      setRoadRoute(null);
      setRouteStatus('Add at least two stops to calculate a route.');
      setIsRouting(false);
      return;
    }

    const controller = new AbortController();
    routeControllerRef.current = controller;
    const route: MapRouteData = {
      id: 'planned-route',
      title: 'Planned route',
      description: 'A driving route through your selected stops in order.',
      coordinates: stops.map((stop) => stop.coordinate),
    };

    setIsRouting(true);
    setRouteStatus('Calculating road route…');

    const debounce = setTimeout(() => {
      getDrivingRoute(route, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setRoadRoute(result);
          setRouteStatus('Route calculated');
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          const message = error instanceof Error ? error.message : 'Unknown routing error';
          setRoadRoute(null);
          setRouteStatus(`Route unavailable · ${message}`);
          console.error('StandaloneMap: routing error', error);
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsRouting(false);
        });
    }, 1000);

    return () => {
      clearTimeout(debounce);
      controller.abort();
      if (routeControllerRef.current === controller) routeControllerRef.current = null;
    };
  }, [stops]);

  useEffect(() => () => searchControllerRef.current?.abort(), []);

  const searchForLocations = async () => {
    searchControllerRef.current?.abort();
    const controller = new AbortController();
    searchControllerRef.current = controller;
    setIsSearching(true);
    setSearchResults([]);
    setSearchStatus('Searching OpenStreetMap…');

    try {
      const waitMilliseconds = Math.max(
        0,
        1100 - (Date.now() - lastSearchStartedAtRef.current),
      );
      if (waitMilliseconds > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitMilliseconds));
      }
      if (controller.signal.aborted) return;
      lastSearchStartedAtRef.current = Date.now();

      const results = await searchLocations(searchQuery, controller.signal);
      if (controller.signal.aborted) return;
      setSearchResults(results);
      setSearchStatus(results.length ? `${results.length} places found` : 'No matching places found.');
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : 'Location search failed.';
      setSearchStatus(message);
    } finally {
      if (!controller.signal.aborted) setIsSearching(false);
    }
  };

  const rerouteFromCurrentLocation = async (currentLocation: { latitude: number; longitude: number }) => {
    const remainingStops = stops.slice(1);
    if (remainingStops.length === 0) {
      throw new Error('There is no destination remaining to reroute towards.');
    }

    routeControllerRef.current?.abort();
    const controller = new AbortController();
    routeControllerRef.current = controller;
    const reroute: MapRouteData = {
      id: 'automatic-reroute',
      title: 'Updated route',
      description: 'A driving route recalculated from your current location.',
      coordinates: [currentLocation, ...remainingStops.map((stop) => stop.coordinate)],
    };

    setIsRouting(true);
    setRouteStatus('Recalculating route from your current location…');
    try {
      const result = await getDrivingRoute(reroute, controller.signal);
      if (controller.signal.aborted) return;
      setRoadRoute(result);
      setRouteStatus('Route automatically updated');
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : 'Unknown routing error';
      setRouteStatus(`Automatic reroute failed · ${message}`);
      throw error;
    } finally {
      if (!controller.signal.aborted) setIsRouting(false);
    }
  };

  const addStop = (result: LocationSearchResult) => {
    setStops((currentStops) => {
      if (currentStops.some((stop) => stop.id === result.id)) return currentStops;
      return [
        ...currentStops,
        {
          id: result.id,
          title: result.title,
          description: result.displayName,
          coordinate: result.coordinate,
        },
      ];
    });
    setSearchQuery('');
    setSearchResults([]);
    setSearchStatus(`Added ${result.title} to your route.`);
  };

  const removeStop = (stopId: string) => {
    setStops((currentStops) => currentStops.filter((stop) => stop.id !== stopId));
  };

  return {
    stops,
    setStops,
    roadRoute,
    routeStatus,
    isRouting,
    searchQuery,
    setSearchQuery,
    searchResults,
    searchStatus,
    isSearching,
    searchForLocations,
    addStop,
    removeStop,
    rerouteFromCurrentLocation,
  };
}
