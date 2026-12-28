import { RefreshControl, type RefreshControlProps } from 'react-native';

/**
 * Pull down to reload, with no spinner on show. Android cannot turn it off, so it is parked far
 * above the screen; iOS draws it in no colour. Scroll views pass their content in through `props`.
 */
export function QuietRefreshControl(props: RefreshControlProps) {
  return <RefreshControl {...props} progressViewOffset={-300} tintColor="transparent" />;
}
