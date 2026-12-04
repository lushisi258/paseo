import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Image } from "expo-image";
import { ToastAndroid, View, type StyleProp, type ViewStyle } from "react-native";
import { Download } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { savePreviewToGallery } from "@/native/gallery";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import type { ViewportFitOptions, ViewportSize } from "./geometry";
import { measureImage } from "./image-size";
import { ZoomableViewport } from "./index";
import type { ZoomableViewportAction } from "./types";

// Expo Image draws SVG as well as raster images; React Native's Image cannot draw SVG on native.
const ViewportImage = withUnistyles(Image);

interface ZoomableImageProps {
  uri: string;
  accessibilityLabel?: string;
  actions?: ZoomableViewportAction[];
  contentSize?: ViewportSize;
  fit?: ViewportFitOptions;
  maxScale?: number;
  minScale?: number;
  onError?: () => void;
  onPressOutsideContent?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  wheelActivation?: "always" | "modifier";
}

export function ZoomableImage({
  uri,
  accessibilityLabel,
  actions,
  contentSize,
  fit,
  maxScale,
  minScale = 1,
  onError,
  onPressOutsideContent,
  style,
  testID = "zoomable-image",
  wheelActivation = "always",
}: ZoomableImageProps) {
  const [loaded, setLoaded] = useState<{ uri: string; size: ViewportSize } | null>(null);
  const resolvedSize = contentSize ?? (loaded?.uri === uri ? loaded.size : null);
  const source = useMemo(() => ({ uri }), [uri]);
  const [paintedUri, setPaintedUri] = useState<string | null>(null);
  const handleLoad = useCallback(() => setPaintedUri(uri), [uri]);

  const { t } = useTranslation();
  const saving = useRef(false);
  const imageActions = useMemo(() => {
    const save = savePreviewToGallery;
    if (!save) return actions;
    return [
      {
        icon: Download,
        label: t("workspace.fileActions.download"),
        testID: `${testID}-download`,
        onPress: async () => {
          if (saving.current) return;
          saving.current = true;
          try {
            await save(uri);
            ToastAndroid.show(t("common.states.downloadComplete"), ToastAndroid.SHORT);
          } catch {
            ToastAndroid.show(t("downloads.failed"), ToastAndroid.LONG);
          } finally {
            saving.current = false;
          }
        },
      },
      ...(actions ?? []),
    ];
  }, [actions, t, testID, uri]);

  useEffect(() => {
    if (contentSize) return;
    let active = true;
    void (async () => {
      try {
        const size = await measureImage(uri);
        if (active) setLoaded({ uri, size });
      } catch {
        if (active) onError?.();
      }
    })();
    return () => {
      active = false;
    };
  }, [contentSize, onError, uri]);

  // Paint nothing until the image can be fitted: an unfitted image fills the whole area for the
  // frames before the size arrives, then jumps to its fitted box. Then keep the viewport, toolbar
  // included, hidden until the image itself has loaded, so they appear together.
  if (!resolvedSize) {
    return <View style={[styles.root, style]} testID={testID} />;
  }

  return (
    <ZoomableViewport
      accessibilityLabel={accessibilityLabel}
      actions={imageActions}
      contentSize={resolvedSize}
      fit={fit}
      maxScale={maxScale}
      minScale={minScale}
      onPressOutsideContent={onPressOutsideContent}
      style={[style, paintedUri !== uri && styles.loading]}
      testID={testID}
      wheelActivation={wheelActivation}
    >
      <ViewportImage
        // No transition, so the image appears together with its toolbar.
        transition={null}
        contentFit="contain"
        onError={onError}
        onLoad={handleLoad}
        source={source}
        style={styles.image}
        testID={`${testID}-image`}
      />
    </ZoomableViewport>
  );
}

const styles = StyleSheet.create(() => ({
  root: { flex: 1, minHeight: 0 },
  image: { width: "100%", height: "100%" },
  loading: { opacity: 0 },
}));
