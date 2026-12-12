/**
 * 触覚フィードバックのラッパー（Issue #122）
 */
const mockPlatform = { OS: 'ios' as string };
jest.mock('react-native', () => ({ Platform: mockPlatform }), { virtual: true });

const mockNotificationAsync = jest.fn<Promise<void>, [string]>(() => Promise.resolve());
const mockImpactAsync = jest.fn<Promise<void>, [string]>(() => Promise.resolve());
jest.mock(
  'expo-haptics',
  () => ({
    notificationAsync: (type: string) => mockNotificationAsync(type),
    impactAsync: (style: string) => mockImpactAsync(style),
    NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
    ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  }),
  { virtual: true },
);

import { triggerHaptic } from '../haptics';

const flushPromises = () => new Promise(resolve => setImmediate(resolve));

beforeEach(() => {
  mockPlatform.OS = 'ios';
  mockNotificationAsync.mockReset().mockImplementation(() => Promise.resolve());
  mockImpactAsync.mockReset().mockImplementation(() => Promise.resolve());
});

describe('triggerHaptic', () => {
  test.each(['ios', 'android'])('%s では種類ごとに対応するフィードバックを発火する', os => {
    mockPlatform.OS = os;
    triggerHaptic('success');
    triggerHaptic('warning');
    triggerHaptic('error');
    triggerHaptic('light');
    expect(mockNotificationAsync.mock.calls).toEqual([['success'], ['warning'], ['error']]);
    expect(mockImpactAsync.mock.calls).toEqual([['light']]);
  });

  test.each(['web', 'windows', 'macos'])('%s では何もしない', os => {
    mockPlatform.OS = os;
    triggerHaptic('success');
    triggerHaptic('light');
    expect(mockNotificationAsync).not.toHaveBeenCalled();
    expect(mockImpactAsync).not.toHaveBeenCalled();
  });

  test('待たずに戻る（戻り値は Promise ではない）', () => {
    mockNotificationAsync.mockImplementation(() => new Promise(() => {}));
    expect(triggerHaptic('success')).toBeUndefined();
  });

  test('非同期で失敗しても未処理の reject にならない', async () => {
    const onUnhandled = jest.fn();
    process.on('unhandledRejection', onUnhandled);
    try {
      mockNotificationAsync.mockImplementation(() => Promise.reject(new Error('unavailable')));
      expect(() => triggerHaptic('warning')).not.toThrow();
      await flushPromises();
      expect(onUnhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  test('同期的に例外が出ても呼び出し元に伝えない', () => {
    mockImpactAsync.mockImplementation(() => {
      throw new Error('native module missing');
    });
    expect(() => triggerHaptic('light')).not.toThrow();
  });
});
