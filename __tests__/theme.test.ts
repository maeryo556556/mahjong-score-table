/**
 * デザイントークン（色）とテーマ解決のテスト（Issue #120）
 */
import {
  darkColors,
  getThemeColors,
  lightColors,
  rankBadgeColor,
  rankBorderColor,
  resolveColorScheme,
} from '../theme/colors';
import type { ThemeColors } from '../theme/colors';

// ---- WCAG のコントラスト比（半透明の色は背景に重ねた色で計算する） ----
type Rgba = [number, number, number, number];

const parseColor = (color: string): Rgba => {
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, ch => ch + ch) : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  const rgba = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, a = 1] = rgba[1].split(',').map(v => parseFloat(v));
    return [r, g, b, a];
  }
  throw new Error(`色として解釈できません: ${color}`);
};

const composite = (fg: string, bg: string): Rgba => {
  const [fr, fg2, fb, fa] = parseColor(fg);
  const [br, bg2, bb] = parseColor(bg);
  return [fr * fa + br * (1 - fa), fg2 * fa + bg2 * (1 - fa), fb * fa + bb * (1 - fa), 1];
};

const luminance = ([r, g, b]: Rgba) => {
  const [lr, lg, lb] = [r, g, b].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
};

const contrast = (fg: string, bg: string) => {
  const a = luminance(composite(fg, bg));
  const b = luminance(parseColor(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

type ColorKey = { [K in keyof ThemeColors]: ThemeColors[K] extends string ? K : never }[keyof ThemeColors];

describe('resolveColorScheme', () => {
  it('システムがダークならダーク、それ以外（ライト・未設定）はライト', () => {
    expect(resolveColorScheme('dark')).toBe('dark');
    expect(resolveColorScheme('light')).toBe('light');
    expect(resolveColorScheme(null)).toBe('light');
    expect(resolveColorScheme(undefined)).toBe('light');
    expect(resolveColorScheme('unspecified')).toBe('light');
  });

  it('解決したスキームに対応するパレットを返す', () => {
    expect(getThemeColors('light')).toBe(lightColors);
    expect(getThemeColors('dark')).toBe(darkColors);
  });
});

describe('ライトのパレット', () => {
  it('Issue #120 以前に各画面へ直書きしていた色をそのまま使う（ライトの見た目を変えない）', () => {
    expect(lightColors.backgroundGradient).toEqual(['#1e3c72', '#2a5298']);
    expect(lightColors.liveBackgroundGradient).toEqual(['#f9a825', '#fdd835']);
    expect(lightColors.surface).toBe('#fff');
    expect(lightColors.textHeading).toBe('#1e3c72');
    expect(lightColors.text).toBe('#333');
    expect(lightColors.primary).toBe('#2a5298');
    expect(lightColors.danger).toBe('#dc3545');
    expect(lightColors.scorePositive).toBe('#28a745');
    expect(lightColors.scoreNegative).toBe('#dc3545');
    // docs/feature-definition.md に明記されている色
    expect(lightColors.chipSurface).toBe('#ffecb3');
    expect(lightColors.emphasisBand).toBe('#1e3c72');
    expect(lightColors.onWarning).toBe(lightColors.onFilled);
  });
});

describe('ダークのパレット', () => {
  it('ライトと同じトークンをすべて定義している', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  it('背景・サーフェスは暗く、本文は明るい', () => {
    expect(luminance(parseColor(darkColors.surface))).toBeLessThan(0.05);
    darkColors.backgroundGradient.forEach(c => expect(luminance(parseColor(c))).toBeLessThan(0.05));
    darkColors.liveBackgroundGradient.forEach(c => expect(luminance(parseColor(c))).toBeLessThan(0.1));
    expect(luminance(parseColor(darkColors.text))).toBeGreaterThan(0.7);
  });

  it('ステータスバーは背景が暗いので白文字', () => {
    expect(darkColors.statusBar).toBe('light');
    expect(darkColors.liveStatusBar).toBe('light');
  });

  // 文字（前景）と、その文字を置く背景の組み合わせ。WCAG AA（通常の文字 4.5:1）を満たす
  const textOnSurfaces: [ColorKey, ColorKey][] = [
    ['text', 'surface'],
    ['textHeading', 'surface'],
    ['textLabel', 'surface'],
    ['textSecondary', 'surface'],
    ['textMuted', 'surface'],
    ['textHint', 'surface'],
    ['textAccent', 'surface'],
    ['inputText', 'surface'],
    ['scorePositive', 'surface'],
    ['scoreNegative', 'surface'],
    ['scoreNeutral', 'surface'],
    ['scoreNeutralSubtle', 'surface'],
    ['text', 'surfaceMuted'],
    ['textLabel', 'surfaceMuted'],
    ['textMuted', 'surfaceMuted'],
    ['scorePositive', 'surfaceMuted'],
    ['scoreNegative', 'surfaceMuted'],
    ['scoreNeutralSubtle', 'surfaceMuted'],
    ['controlText', 'surfaceControl'],
    ['textHeading', 'surfaceMuted'],
    ['textSecondary', 'neutralButton'],
    ['chipText', 'chipRowSurface'],
    ['text', 'chipSurface'],
    ['textHeading', 'chipSurface'],
    ['text', 'infoSurface'],
    ['textMuted', 'infoSurface'],
    ['textHeading', 'infoSurface'],
    ['textAccent', 'infoSurface'],
    ['infoBadgeText', 'infoSurface'],
    ['text', 'liveSurface'],
    ['textMuted', 'liveSurface'],
    ['textHeading', 'liveSurface'],
    ['text', 'selectedSurface'],
    ['text', 'firstPlaceSurface'],
    ['onFilled', 'primary'],
    ['onFilled', 'secondary'],
    ['onFilled', 'info'],
    ['onFilled', 'success'],
    ['onFilled', 'danger'],
    ['onFilled', 'emphasisBand'],
    ['onWarning', 'warning'],
    ['onLiveAccent', 'liveAccent'],
    ['onLiveStartButton', 'liveStartButton'],
  ];

  it.each(textOnSurfaces)('%s は %s の上で 4.5:1 以上のコントラストがある', (fg, bg) => {
    expect(contrast(darkColors[fg], darkColors[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it('背景（グラデーション）の上の文字も 4.5:1 以上', () => {
    darkColors.backgroundGradient.forEach(bg => {
      (['onBackground', 'onBackgroundMuted', 'onBackgroundWarning'] as const).forEach(fg => {
        expect(contrast(darkColors[fg], bg)).toBeGreaterThanOrEqual(4.5);
      });
    });
    darkColors.liveBackgroundGradient.forEach(bg => {
      (['onLiveBackground', 'onLiveBackgroundMuted'] as const).forEach(fg => {
        expect(contrast(darkColors[fg], bg)).toBeGreaterThanOrEqual(4.5);
      });
    });
  });

  it('入力欄のプレースホルダーは本文より弱いが判読できる（3:1 以上）', () => {
    const placeholder = contrast(darkColors.inputPlaceholder, darkColors.surface);
    expect(placeholder).toBeGreaterThanOrEqual(3);
    expect(placeholder).toBeLessThan(contrast(darkColors.inputText, darkColors.surface));
  });

  it('枠線・区切り線はサーフェスと見分けられる', () => {
    (['border', 'borderStrong', 'divider', 'inputBorder', 'accentLine'] as const).forEach(key => {
      expect(contrast(darkColors[key], darkColors.surface)).toBeGreaterThan(1.3);
    });
  });
});

describe('順位の色', () => {
  it.each([lightColors, darkColors])('1〜3位は金・銀・銅、それ以外は共通の色', colors => {
    expect(rankBadgeColor(colors, 1)).toBe('#FFD700');
    expect(rankBadgeColor(colors, 2)).toBe('#C0C0C0');
    expect(rankBadgeColor(colors, 3)).toBe('#CD7F32');
    expect(rankBadgeColor(colors, 4)).toBe('#95a5a6');
    expect(rankBadgeColor(colors, 0)).toBe('#95a5a6');
  });

  it('終了確認の左枠線は並び順で決まり、4番目以降は枠線の色', () => {
    expect(rankBorderColor(lightColors, 0)).toBe('#ffc107');
    expect(rankBorderColor(lightColors, 1)).toBe('#c0c0c0');
    expect(rankBorderColor(lightColors, 2)).toBe('#cd7f32');
    expect(rankBorderColor(lightColors, 3)).toBe('#dee2e6');
    expect(rankBorderColor(darkColors, 3)).toBe(darkColors.border);
  });
});
