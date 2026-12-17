import { nativeFontFaces } from "@nxtstep/design-tokens";
import { Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useMobileTheme } from "./theme-provider";

const BRAND_INDIGO = "#5B4EE8";

type NxtStepLogoProps = {
  size?: number;
  variant?: "mark" | "appIcon";
};

export function NxtStepLogo({ size = 64, variant = "mark" }: NxtStepLogoProps) {
  const { colors } = useMobileTheme();
  const isAppIcon = variant === "appIcon";
  const holeColor = isAppIcon ? "#08080A" : colors.background;
  const leftColor = isAppIcon ? "#FFFFFF" : colors.textPrimary;

  return (
    <Svg
      width={size}
      height={size}
      viewBox={isAppIcon ? "0 0 100 100" : "18 16 66 64"}
      fill="none"
      accessibilityLabel="NxtStep logo"
    >
      {isAppIcon ? <Rect width="100" height="100" rx="22" fill="#08080A" /> : null}
      <Path
        d="M 30 71 L 30 30.5 L 70 71"
        stroke={leftColor}
        strokeWidth={9.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M 70 71 L 70 30" stroke={BRAND_INDIGO} strokeWidth={9.6} strokeLinecap="round" />
      <Circle cx="70" cy="29.8" r="9.8" fill={BRAND_INDIGO} />
      <Circle cx="70" cy="29.8" r="4.2" fill={holeColor} />
      <Circle cx="30" cy="71" r="2.1" fill={holeColor} />
    </Svg>
  );
}

export function NxtStepBrand({
  size = 38,
  layout = "horizontal",
  subtitle,
}: {
  size?: number;
  layout?: "horizontal" | "stacked";
  subtitle?: string;
}) {
  const { colors } = useMobileTheme();
  const isStacked = layout === "stacked";

  return (
    <View
      style={{
        flexDirection: isStacked ? "column" : "row",
        alignItems: "center",
        gap: isStacked ? 14 : 10,
      }}
    >
      <NxtStepLogo size={size} variant="mark" />
      <View style={{ alignItems: isStacked ? "center" : "flex-start", gap: 6 }}>
        <Text
          style={{
            fontFamily: nativeFontFaces.headingBold,
            fontSize: isStacked ? 34 : 22,
            letterSpacing: -0.6,
            color: colors.textPrimary,
          }}
        >
          Nxt<Text style={{ color: BRAND_INDIGO }}>Step</Text>
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontFamily: nativeFontFaces.bodyRegular,
              fontSize: 15,
              color: colors.mutedText,
              textAlign: isStacked ? "center" : "left",
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
