import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import {
  MAX_MAP_POINTS,
  regionForRoute,
  RouteCoordinate,
  simplifyRoute,
} from '@/lib/trail/route';

export type MapPin = {
  id: string;
  number: number;
  label: string;
  latitude: number;
  longitude: number;
};

type Props = {
  coordinates: RouteCoordinate[];
  pins?: MapPin[];
  height?: number;
};

const ROUTE_COLOR = '#1D2A5B';

/**
 * The route on a real map: Apple Maps on iOS (no API key needed), Google Maps
 * on Android. The map tiles need a connection; offline, the line and markers
 * still draw, over a blank background.
 */
export default function RouteMap({
  coordinates,
  pins = [],
  height = 260,
}: Props) {
  const line = useMemo(
    () => simplifyRoute(coordinates, MAX_MAP_POINTS),
    [coordinates],
  );
  const region = useMemo(() => regionForRoute(coordinates), [coordinates]);
  const mapRef = useRef<MapView>(null);

  // Keep the whole route in view as it grows, without rebuilding the map.
  useEffect(() => {
    if (region) mapRef.current?.animateToRegion(region, 250);
  }, [region]);

  if (!region || line.length === 0) return null;
  const start = line[0];
  const end = line.at(-1)!;

  return (
    <View style={[styles.frame, { height }]}>
      <MapView
        accessibilityLabel="Map of the recorded route"
        initialRegion={region}
        pitchEnabled={false}
        ref={mapRef}
        rotateEnabled={false}
        showsPointsOfInterests={false}
        style={StyleSheet.absoluteFill}
        toolbarEnabled={false}
      >
        {line.length > 1 && (
          <Polyline
            coordinates={line}
            lineCap="round"
            lineJoin="round"
            strokeColor={ROUTE_COLOR}
            strokeWidth={4}
          />
        )}
        <Marker
          anchor={{ x: 0.5, y: 0.5 }}
          coordinate={start}
          title="Start"
          tracksViewChanges={false}
        >
          <View style={[styles.dot, styles.startDot]} />
        </Marker>
        <Marker
          anchor={{ x: 0.5, y: 0.5 }}
          coordinate={end}
          title="End"
          tracksViewChanges={false}
        >
          <View style={[styles.dot, styles.endDot]} />
        </Marker>
        {pins.map(pin => (
          <Marker
            key={pin.id}
            anchor={{ x: 0.5, y: 0.5 }}
            coordinate={{ latitude: pin.latitude, longitude: pin.longitude }}
            title={`Pin ${pin.number}`}
            description={pin.label}
            tracksViewChanges={false}
          >
            <View style={styles.pin}>
              <Text style={styles.pinText}>{pin.number}</Text>
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  dot: {
    borderColor: ROUTE_COLOR,
    borderRadius: 9,
    borderWidth: 3,
    height: 18,
    width: 18,
  },
  startDot: {
    backgroundColor: ROUTE_COLOR,
    borderRadius: 6,
    height: 12,
    width: 12,
  },
  endDot: {
    backgroundColor: '#FFFFFF',
  },
  pin: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderRadius: 12,
    borderWidth: 2,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  pinText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '600',
  },
});
