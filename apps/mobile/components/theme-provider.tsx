import {
  darkThemeColors,
  lightThemeColors,
  type ThemeColors,
  type ThemeMode,
} from "@nxtstep/design-tokens";
import * as React from "react";
import { useColorScheme } from "react-native";

export type MobileThemePreference = ThemeMode | "system";

interface MobileThemeContextValue {
  preference: MobileThemePreference;
  mode: ThemeMode;
  colors: ThemeColors;
  setPreference: (preference: MobileThemePreference) => void;
  toggleTheme: () => void;
}

const MobileThemeContext = React.createContext<MobileThemeContextValue | null>(null);

export function MobileThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  // Light theme is the unified product default across web and mobile.
  const [preference, setPreference] = React.useState<MobileThemePreference>("light");

  const mode: ThemeMode =
    preference === "system" ? (systemScheme === "dark" ? "dark" : "light") : preference;

  const colors = mode === "dark" ? darkThemeColors : lightThemeColors;

  const toggleTheme = React.useCallback(() => {
    setPreference((prev) => {
      const resolved = prev === "system" ? (systemScheme === "dark" ? "dark" : "light") : prev;
      return resolved === "dark" ? "light" : "dark";
    });
  }, [systemScheme]);

  const value = React.useMemo(
    () => ({ preference, mode, colors, setPreference, toggleTheme }),
    [preference, mode, colors, toggleTheme],
  );

  return <MobileThemeContext.Provider value={value}>{children}</MobileThemeContext.Provider>;
}

export function useMobileTheme(): MobileThemeContextValue {
  const ctx = React.useContext(MobileThemeContext);
  if (!ctx) {
    throw new Error("useMobileTheme must be used within a MobileThemeProvider");
  }
  return ctx;
}
