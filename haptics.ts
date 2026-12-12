/**
 * 触覚フィードバック（Issue #122）
 *
 * 操作が確定したタイミングでだけ呼ぶ。ドラムロールの +/- のような毎入力には付けない。
 *
 * | 種類      | 使う場面                                   | expo-haptics                         |
 * |-----------|--------------------------------------------|--------------------------------------|
 * | success   | 記録・保存・ゲーム終了などの確定           | notificationAsync(Success)           |
 * | warning   | 入力エラー、記録の削除を確定したとき       | notificationAsync(Warning)           |
 * | error     | 保存など処理そのものが失敗したとき         | notificationAsync(Error)             |
 * | light     | 入力値のリセットなど軽い操作               | impactAsync(Light)                   |
 */
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export type HapticKind = 'success' | 'warning' | 'error' | 'light';

const runners: Record<HapticKind, () => Promise<void>> = {
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
};

/**
 * 触覚フィードバックを発火する。待たずに戻る（操作をブロックしない）。
 * iOS / Android 以外（Web など）では何もしない。失敗しても例外を投げない。
 */
export function triggerHaptic(kind: HapticKind): void {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  try {
    runners[kind]().catch(() => {});
  } catch {
    // ネイティブモジュールが使えない環境など。フィードバックが無いだけで操作は続ける
  }
}
