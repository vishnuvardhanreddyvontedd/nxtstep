import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import { Eye, EyeOff, Search, X } from "lucide-react-native";
import * as React from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";

export interface MobileInputProps extends TextInputProps {
  label?: string;
  error?: string;
  inputRef?: React.Ref<React.ComponentRef<typeof TextInput>>;
}

export function Input({
  label,
  error,
  inputRef,
  secureTextEntry,
  autoCorrect,
  spellCheck,
  style,
  ...props
}: MobileInputProps) {
  const { colors } = useMobileTheme();
  const [focused, setFocused] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);
  const isPasswordField = Boolean(secureTextEntry);

  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text
          style={{
            fontFamily: nativeFontFaces.bodyMedium,
            fontSize: 13,
            color: colors.textPrimary,
          }}
        >
          {label}
        </Text>
      ) : null}
      <View
        style={{
          minHeight: componentDimensions.inputHeight,
          borderRadius: borderRadii.input,
          borderWidth: 1,
          borderColor: error ? colors.error : focused ? colors.primary : colors.inputBorder,
          backgroundColor: colors.card,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <TextInput
          ref={inputRef}
          placeholderTextColor={colors.mutedText}
          secureTextEntry={isPasswordField && !revealed}
          autoCorrect={autoCorrect ?? (isPasswordField ? false : undefined)}
          spellCheck={spellCheck ?? (isPasswordField ? false : undefined)}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[
            {
              flex: 1,
              minHeight: componentDimensions.inputHeight,
              paddingHorizontal: 14,
              paddingVertical: 10,
              fontFamily: nativeFontFaces.bodyRegular,
              fontSize: 14,
              color: colors.textPrimary,
            },
            style,
          ]}
          {...props}
        />
        {isPasswordField ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            onPress={() => setRevealed((prev) => !prev)}
            hitSlop={10}
            style={{
              width: componentDimensions.touchTargetMin,
              height: componentDimensions.inputHeight,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {revealed ? (
              <EyeOff size={18} color={colors.mutedText} />
            ) : (
              <Eye size={18} color={colors.mutedText} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text
          style={{
            fontFamily: nativeFontFaces.bodyRegular,
            fontSize: 12,
            color: colors.error,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function SearchInput({
  value,
  onChangeText,
  onClear,
  placeholder = "Search...",
}: {
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
  placeholder?: string;
}) {
  const { colors } = useMobileTheme();

  return (
    <View
      style={{
        minHeight: componentDimensions.inputHeight,
        borderRadius: borderRadii.input,
        borderWidth: 1,
        borderColor: colors.inputBorder,
        backgroundColor: colors.card,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        gap: 8,
      }}
    >
      <Search size={16} color={colors.mutedText} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedText}
        returnKeyType="search"
        style={{
          flex: 1,
          minHeight: componentDimensions.inputHeight,
          fontFamily: nativeFontFaces.bodyRegular,
          fontSize: 14,
          color: colors.textPrimary,
        }}
      />
      {value.length > 0 && onClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={onClear}
          hitSlop={10}
          style={{ padding: 4 }}
        >
          <X size={16} color={colors.mutedText} />
        </Pressable>
      ) : null}
    </View>
  );
}
