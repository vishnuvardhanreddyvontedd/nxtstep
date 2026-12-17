import * as React from "react";
import { Keyboard, Platform, type LayoutChangeEvent } from "react-native";

/**
 * Returns the bottom inset needed to keep docked actions above the soft keyboard.
 * On Android, checks whether the OS already resized the container before applying
 * manual padding so both Expo Go (`adjustPan`/edge-to-edge) and resized standalone
 * builds avoid hidden buttons or double-padding.
 */
export function useKeyboardInset(): {
  keyboardInset: number;
  onContainerLayout: (event: LayoutChangeEvent) => void;
} {
  const [keyboardHeight, setKeyboardHeight] = React.useState(0);
  const baseHeightRef = React.useRef<number | null>(null);
  const currentHeightRef = React.useRef<number | null>(null);
  const [osResized, setOsResized] = React.useState(false);

  const onContainerLayout = React.useCallback(
    (event: LayoutChangeEvent) => {
      const nextHeight = event.nativeEvent.layout.height;
      currentHeightRef.current = nextHeight;

      if (keyboardHeight === 0) {
        if (baseHeightRef.current === null || nextHeight > baseHeightRef.current) {
          baseHeightRef.current = nextHeight;
        }
        setOsResized(false);
        return;
      }

      if (baseHeightRef.current !== null) {
        setOsResized(baseHeightRef.current - nextHeight > 60);
      }
    },
    [keyboardHeight],
  );

  React.useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      const nextKbHeight = event.endCoordinates?.height ?? 0;
      setKeyboardHeight(nextKbHeight);
      if (
        Platform.OS === "android" &&
        baseHeightRef.current !== null &&
        currentHeightRef.current !== null
      ) {
        setOsResized(baseHeightRef.current - currentHeightRef.current > 60);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      setOsResized(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (Platform.OS === "android" && osResized) {
    return { keyboardInset: 0, onContainerLayout };
  }

  return { keyboardInset: keyboardHeight, onContainerLayout };
}
