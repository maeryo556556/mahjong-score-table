// テーマ（ライト / ダーク）の解決とスタイル生成（Issue #120）
// app.json の userInterfaceStyle を "automatic" にしたうえで、useColorScheme でシステムの外観設定に追従する。
import { StyleSheet, useColorScheme } from 'react-native';
import { getThemeColors, resolveColorScheme } from './colors';
import type { ColorScheme, ThemeColors } from './colors';

export * from './colors';

/** 現在のシステムの外観設定（light / dark） */
export function useResolvedColorScheme(): ColorScheme {
  return resolveColorScheme(useColorScheme());
}

/** 現在の外観設定に対応する色トークン */
export function useThemeColors(): ThemeColors {
  return getThemeColors(useResolvedColorScheme());
}

/**
 * 色トークンからスタイルを作る関数を受け取り、現在の外観設定のスタイルを返すフックを作る。
 * スタイルはライト・ダークそれぞれ初回に一度だけ StyleSheet.create する（再レンダーごとに作り直さない）。
 */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(factory: (colors: ThemeColors) => T) {
  const cache: Partial<Record<ColorScheme, T>> = {};
  return function useStyles(): T {
    const scheme = useResolvedColorScheme();
    return (cache[scheme] ??= StyleSheet.create(factory(getThemeColors(scheme))));
  };
}
