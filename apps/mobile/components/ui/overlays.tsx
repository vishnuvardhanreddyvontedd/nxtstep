import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import { X } from "lucide-react-native";
import * as React from "react";
import { Modal as RNModal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMobileTheme } from "@/components/theme-provider";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";

interface MobileOverlayProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export function Modal({ visible, onClose, title, description, children }: MobileOverlayProps) {
  const { colors } = useMobileTheme();
  const { keyboardInset, onContainerLayout } = useKeyboardInset();

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        onLayout={onContainerLayout}
        style={{
          flex: 1,
          backgroundColor: "rgba(17, 17, 24, 0.5)",
          justifyContent: "center",
          padding: 20,
          paddingBottom: 20 + keyboardInset,
        }}
      >
        <Pressable
          onPress={onClose}
          style={{ position: "absolute", inset: 0 }}
          accessibilityLabel="Dismiss dialog"
        />
        <View
          style={{
            maxHeight: "82%",
            borderRadius: borderRadii.cardLg,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.card,
            padding: 20,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              {title ? (
                <Text
                  style={{
                    fontFamily: nativeFontFaces.headingSemiBold,
                    fontSize: 18,
                    color: colors.textPrimary,
                  }}
                >
                  {title}
                </Text>
              ) : null}
              {description ? (
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyRegular,
                    fontSize: 13,
                    color: colors.mutedText,
                  }}
                >
                  {description}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close dialog"
              onPress={onClose}
              style={{
                width: componentDimensions.touchTargetMin,
                height: componentDimensions.touchTargetMin,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: borderRadii.full,
              }}
            >
              <X size={18} color={colors.mutedText} />
            </Pressable>
          </View>
          <ScrollView style={{ marginTop: 12 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </RNModal>
  );
}

export function BottomSheet({
  visible,
  onClose,
  title,
  description,
  children,
}: MobileOverlayProps) {
  const { colors } = useMobileTheme();
  const insets = useSafeAreaInsets();
  const { keyboardInset, onContainerLayout } = useKeyboardInset();

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        onLayout={onContainerLayout}
        style={{
          flex: 1,
          backgroundColor: "rgba(17, 17, 24, 0.45)",
          justifyContent: "flex-end",
          paddingBottom: keyboardInset,
        }}
      >
        <Pressable onPress={onClose} style={{ flex: 1 }} accessibilityLabel="Close bottom sheet" />
        <View
          style={{
            maxHeight: "86%",
            borderTopLeftRadius: borderRadii.sheet,
            borderTopRightRadius: borderRadii.sheet,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.card,
            paddingTop: 10,
            paddingHorizontal: 20,
            paddingBottom: keyboardInset > 0 ? 16 : Math.max(insets.bottom, 20),
          }}
        >
          <View
            style={{
              alignSelf: "center",
              width: 40,
              height: 4,
              borderRadius: 9999,
              backgroundColor: colors.secondarySurface,
              marginBottom: 14,
            }}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              {title ? (
                <Text
                  style={{
                    fontFamily: nativeFontFaces.headingSemiBold,
                    fontSize: 18,
                    color: colors.textPrimary,
                  }}
                >
                  {title}
                </Text>
              ) : null}
              {description ? (
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyRegular,
                    fontSize: 13,
                    color: colors.mutedText,
                  }}
                >
                  {description}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sheet"
              onPress={onClose}
              style={{
                width: componentDimensions.touchTargetMin,
                height: componentDimensions.touchTargetMin,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: borderRadii.full,
              }}
            >
              <X size={18} color={colors.mutedText} />
            </Pressable>
          </View>
          <ScrollView style={{ marginTop: 12 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </RNModal>
  );
}
