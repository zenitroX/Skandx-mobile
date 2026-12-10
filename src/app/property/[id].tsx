// Old detail route, kept so existing links (skandx://property/<id>, older screens) still work.
// The detail screen now lives at /listing/[id].
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function PropertyRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={{ pathname: '/listing/[id]', params: { id } }} />;
}
