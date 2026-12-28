import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@/components/Ionicons';
import { useAuction } from '@/hooks/queries';
import { fonts } from '@/lib/typography';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';

const VIEWER_HOST = 'docs.google.com';
const hostOf = (url: string) => /^https?:\/\/([^/?#]+)/i.exec(url)?.[1].toLowerCase() ?? null;

/**
 * Shows a listing's bank sale notice (PDF) inside the app.
 * The route takes only the listing id: the PDF address comes from that listing's API data, never from
 * the link, so a link from a web page or message cannot open its own page under this screen's header.
 */
export default function PdfScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, isLoading } = useAuction(id);
  const pdfUrl = data?.listing.noticePdfUrl ?? null;
  // Android's WebView cannot draw a PDF, so it loads Google's viewer for the file; iOS draws PDFs itself.
  const android = Platform.OS === 'android';
  const viewerUrl = pdfUrl && android
    ? `https://${VIEWER_HOST}/viewer?embedded=true&url=${encodeURIComponent(pdfUrl)}`
    : pdfUrl;
  // The page may only move within the document (or Google's viewer of it); any other link is blocked.
  const allowedHosts = new Set([pdfUrl && hostOf(pdfUrl), android ? VIEWER_HOST : null].filter(Boolean));
  // Scraped data, not verified as the bank's own site: show the real host rather than a bare trust claim.
  const sourceHost = pdfUrl ? hostOf(pdfUrl) : null;

  return (
    // Ends above the gesture bar, which would otherwise cover the viewer's page controls.
    <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
      <Stack.Screen
        options={{
          title: sourceHost ? `Sale notice · ${sourceHost}` : 'Bank sale notice',
          // If the viewer cannot show the file, it can still open in the browser.
          headerRight: pdfUrl
            ? () => (
                <Pressable
                  onPress={() => void Linking.openURL(pdfUrl)}
                  hitSlop={10}
                  accessibilityRole="link"
                  accessibilityLabel="Open the PDF in the browser"
                >
                  <Ionicons name="open-outline" size={22} color={colors.textPrimary} />
                </Pressable>
              )
            : undefined,
        }}
      />
      {viewerUrl ? (
        <WebView
          source={{ uri: viewerUrl }}
          style={styles.web}
          // Google's viewer needs script; a PDF drawn natively on iOS does not.
          javaScriptEnabled={android}
          // Every URL must reach the check below: the WebView opens ones outside this list in other apps.
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={(req) => !req.isTopFrame || req.url === 'about:blank' || allowedHosts.has(hostOf(req.url))}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary} />
            </View>
          )}
        />
      ) : (
        <View style={styles.center}>
          {isLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.message}>This document can&apos;t be opened.</Text>
          )}
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  web: { flex: 1, backgroundColor: colors.background },
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  message: { fontSize: 15, fontFamily: fonts.sans, color: colors.textSecondary },
});
