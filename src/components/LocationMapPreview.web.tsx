// expo-maps has no web module, and importing it stops the whole web preview from starting.
export function LocationMapPreview(_: { coords: { latitude: number; longitude: number }; title?: string }) {
  return null;
}
