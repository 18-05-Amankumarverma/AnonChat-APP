import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";

export const LOCATION_PERMISSION_KEY = "location_permission";
export const LOCATION_KEY = "location";

export type StoredLocation = {
  latitude: number;
  longitude: number;
};

export async function saveCurrentLocation() {
  const currentLocation = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  const coords: StoredLocation = {
    latitude: currentLocation.coords.latitude,
    longitude: currentLocation.coords.longitude,
  };

  await AsyncStorage.multiSet([
    [LOCATION_PERMISSION_KEY, "true"],
    [LOCATION_KEY, JSON.stringify(coords)],
  ]);

  return coords;
}

export async function clearSavedLocation() {
  await AsyncStorage.multiSet([[LOCATION_PERMISSION_KEY, "false"]]);
  await AsyncStorage.removeItem(LOCATION_KEY);
}

export async function getSavedLocation() {
  const savedLocation = await AsyncStorage.getItem(LOCATION_KEY);

  if (!savedLocation) {
    return null;
  }

  const coords = JSON.parse(savedLocation) as Partial<StoredLocation>;

  if (
    typeof coords.latitude !== "number" ||
    typeof coords.longitude !== "number"
  ) {
    return null;
  }

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
}

export async function formatLocation(coords: StoredLocation) {
  const address = await Location.reverseGeocodeAsync(coords);
  const place = address[0];

  if (!place) {
    return "Unknown location";
  }

  return (
    [place.city, place.region, place.country].filter(Boolean).join(", ") ||
    "Unknown location"
  );
}
