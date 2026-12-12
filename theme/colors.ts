// デザイントークン（色）（Issue #120）
// 画面・コンポーネントは 16 進数の色を直接書かず、ここで定義した意味ベースのトークンを参照する。
// ライトの値は Issue #120 以前に各画面へ直書きしていた色そのもの（見た目を変えないため）。
// ダークの値は、ライトと同じ役割を保ったまま暗い背景で十分なコントラストが出るように選んでいる
// （本文・見出し・補助テキストと背景のコントラストは __tests__/theme.test.ts で検証している）。
//
// 意図的に固定色のままにしているもの（トークン化しない）:
// - 手書き風アイコン・タイトルロゴ・アプリアイコンの絵柄（components/icons/）: イラストの配色そのもの
// - 使い方ガイド（SetupScreen の GUIDE_THEMES など）: 画像（assets/guide/、generate_assets.py で生成）と揃えた配色
// - app.json のスプラッシュ・アダプティブアイコンの背景色: ブランド色（ネイティブ側で固定）

export type ColorScheme = 'light' | 'dark';

export interface ThemeColors {
  /** ステータスバーの文字色（背景のグラデーションに合わせる） */
  statusBar: 'light' | 'dark';

  // ---- 画面の背景（グラデーション）と、その上に直接置く文字・ボタン ----
  /** 通常画面の背景グラデーション */
  backgroundGradient: [string, string];
  /** 背景の上の文字（見出し・戻るボタンなど） */
  onBackground: string;
  /** 背景の上の補助テキスト（件数・説明など） */
  onBackgroundMuted: string;
  /** 背景の上の半透明ボタン（戻る・選択・中断など） */
  onBackgroundButton: string;
  /** 背景の上の半透明カード・ボタン（共有中バナー・名前変更） */
  onBackgroundTint: string;
  /** 背景の上の半透明の枠線 */
  onBackgroundBorder: string;
  /** 背景の上の注意テキスト（同期エラーなど） */
  onBackgroundWarning: string;
  /** 画面下部の操作バー（複数選択モード） */
  bottomBar: string;

  // ---- 閲覧モード（ゲスト）の黄色基調の背景 ----
  liveStatusBar: 'light' | 'dark';
  liveBackgroundGradient: [string, string];
  /** 閲覧モード背景の上の文字 */
  onLiveBackground: string;
  /** 閲覧モード背景の上の補助テキスト */
  onLiveBackgroundMuted: string;
  /** 閲覧モード背景の上の半透明ボタン（戻る） */
  onLiveBackgroundButton: string;
  /** 閲覧モードのバナー */
  liveBanner: string;
  liveBannerBorder: string;
  /** 閲覧モードのバナー内のエラー */
  liveBannerError: string;

  // ---- サーフェス（カード・モーダル） ----
  /** カード・モーダルの背景 */
  surface: string;
  /** カード内の一段沈んだ区画（集計セル・履歴行・コード入力枠） */
  surfaceMuted: string;
  /** 押しボタン・無効状態の面（ドラムロールのボタン・無効なチェックボックス） */
  surfaceControl: string;
  /** モーダルの背面（暗幕） */
  overlay: string;
  /** 影の色 */
  shadow: string;

  // ---- テキスト ----
  /** 見出し・強調（カードのタイトル・日付・コード） */
  textHeading: string;
  /** 本文（プレイヤー名・点数など） */
  text: string;
  /** 入力欄・ラベルなど本文よりわずかに弱い文字 */
  textLabel: string;
  /** 説明文（モーダルの説明・キャンセルの文字） */
  textSecondary: string;
  /** 補助情報（日時・件数・ゼロ点・非選択の文字） */
  textMuted: string;
  /** 注釈（※ の注意書き） */
  textHint: string;
  /** カード上のリンク風の強調文字（タップして再開 →） */
  textAccent: string;
  /** 入力欄の文字 */
  inputText: string;
  /** 入力欄のプレースホルダー */
  inputPlaceholder: string;
  /** ドラムロールのボタンの文字 */
  controlText: string;

  // ---- 境界線 ----
  /** カード・区画の枠線 */
  border: string;
  /** 強めの枠線（チェックボックス・リセットボタン・ドラムロールのボタン） */
  borderStrong: string;
  /** 区切り線（カード見出しの下線） */
  divider: string;
  /** 入力欄の枠線 */
  inputBorder: string;
  /** 見出しのアクセント下線・ドラムロール表示の枠 */
  accentLine: string;

  // ---- 塗りつぶしボタン（文字は onFilled） ----
  /** 主要ボタン（ゲーム開始・記録・共有） */
  primary: string;
  /** 補助ボタン（過去のゲーム・キャンセル・無効なバッジ） */
  secondary: string;
  /** 取り込み関連（ゲームを取り込む） */
  info: string;
  /** 成功・確定（スコアを記録・コピー・履歴に保存） */
  success: string;
  /** 危険・破壊的操作（ゲーム終了・削除・ライブバッジ） */
  danger: string;
  /** 無効化した危険ボタン */
  dangerDisabled: string;
  /** 警告・チップ（チップを記録） */
  warning: string;
  /** 塗りつぶしボタン・バッジの上の文字 */
  onFilled: string;
  /** 警告色（warning）のボタンの上の文字 */
  onWarning: string;
  /** 淡い色のボタン（モーダルのキャンセル・閉じる） */
  neutralButton: string;
  /** 「上へ戻る」ボタン */
  floatingButton: string;
  /** お気に入りのため削除不可の帯 */
  emphasisBand: string;

  // ---- 点数の正負 ----
  scorePositive: string;
  scoreNegative: string;
  /** ゼロ点（総合スコア・最終スコア） */
  scoreNeutral: string;
  /** ゼロ点（記録履歴のチップ） */
  scoreNeutralSubtle: string;

  // ---- 状態を表す淡い面 ----
  /** 中断中のゲームのカード */
  infoSurface: string;
  infoSurfaceBorder: string;
  /** 「共有」バッジ */
  infoBadgeBorder: string;
  infoBadgeText: string;
  /** チップ移動の入力カード */
  chipSurface: string;
  /** 記録履歴のチップ行 */
  chipRowSurface: string;
  chipRowBorder: string;
  /** チップ行の文字・アイコン */
  chipText: string;
  /** 共有中（進行中）のゲームのカード */
  liveSurface: string;
  /** 共有中のカード枠線・バッジ */
  liveAccent: string;
  /** 共有中バッジの文字 */
  onLiveAccent: string;
  /** 「リアルタイム共有を開始」ボタン */
  liveStartButton: string;
  onLiveStartButton: string;
  onLiveStartButtonMuted: string;
  /** 削除対象に選んだカード */
  selectedSurface: string;
  /** 終了確認での1位の行 */
  firstPlaceSurface: string;

  // ---- 順位 ----
  /** 順位バッジ（1〜3位、4位） */
  rankBadge: [string, string, string, string];
  /** 終了確認の順位ごとの左枠線（1〜3位、4位） */
  rankBorder: [string, string, string, string];

  /** 白黒の手書きアイコン（ゴールの旗）を本文色に合わせて描く色 */
  iconInk: string;
}

export const lightColors: ThemeColors = {
  statusBar: 'light',

  backgroundGradient: ['#1e3c72', '#2a5298'],
  onBackground: '#fff',
  onBackgroundMuted: 'rgba(255,255,255,0.85)',
  onBackgroundButton: 'rgba(255,255,255,0.2)',
  onBackgroundTint: 'rgba(255,255,255,0.15)',
  onBackgroundBorder: 'rgba(255,255,255,0.4)',
  onBackgroundWarning: '#ffc107',
  bottomBar: 'rgba(0,0,0,0.25)',

  liveStatusBar: 'dark',
  liveBackgroundGradient: ['#f9a825', '#fdd835'],
  onLiveBackground: '#3e2723',
  onLiveBackgroundMuted: 'rgba(62,39,35,0.85)',
  onLiveBackgroundButton: 'rgba(62,39,35,0.12)',
  liveBanner: 'rgba(255,255,255,0.6)',
  liveBannerBorder: '#f57f17',
  liveBannerError: '#c62828',

  surface: '#fff',
  surfaceMuted: '#f8f9fa',
  surfaceControl: '#e9ecef',
  overlay: 'rgba(0,0,0,0.5)',
  shadow: '#000',

  textHeading: '#1e3c72',
  text: '#333',
  textLabel: '#555',
  textSecondary: '#666',
  textMuted: '#6c757d',
  textHint: '#999',
  textAccent: '#2a5298',
  inputText: '#212529',
  inputPlaceholder: '#c7c7cd',
  controlText: '#495057',

  border: '#dee2e6',
  borderStrong: '#adb5bd',
  divider: '#eee',
  inputBorder: '#ddd',
  accentLine: '#2a5298',

  primary: '#2a5298',
  secondary: '#6c757d',
  info: '#17a2b8',
  success: '#28a745',
  danger: '#dc3545',
  dangerDisabled: 'rgba(220,53,69,0.45)',
  warning: '#ffc107',
  onFilled: '#fff',
  onWarning: '#fff',
  neutralButton: '#f0f0f0',
  floatingButton: 'rgba(30, 60, 114, 0.85)',
  emphasisBand: '#1e3c72',

  scorePositive: '#28a745',
  scoreNegative: '#dc3545',
  scoreNeutral: '#6c757d',
  scoreNeutralSubtle: '#999',

  infoSurface: '#e8f4fd',
  infoSurfaceBorder: '#b3d9f2',
  infoBadgeBorder: '#90caf9',
  infoBadgeText: '#1565c0',
  chipSurface: '#ffecb3',
  chipRowSurface: '#fff3cd',
  chipRowBorder: '#ffc107',
  chipText: '#856404',
  liveSurface: '#fff8e1',
  liveAccent: '#f9a825',
  onLiveAccent: '#3e2723',
  liveStartButton: '#fdd835',
  onLiveStartButton: '#3e2723',
  onLiveStartButtonMuted: 'rgba(62,39,35,0.8)',
  selectedSurface: '#fff5f5',
  firstPlaceSurface: '#fffbea',

  rankBadge: ['#FFD700', '#C0C0C0', '#CD7F32', '#95a5a6'],
  rankBorder: ['#ffc107', '#c0c0c0', '#cd7f32', '#dee2e6'],

  iconInk: '#37474f',
};

export const darkColors: ThemeColors = {
  statusBar: 'light',

  backgroundGradient: ['#0b1630', '#14284f'],
  onBackground: '#fff',
  onBackgroundMuted: 'rgba(255,255,255,0.8)',
  onBackgroundButton: 'rgba(255,255,255,0.16)',
  onBackgroundTint: 'rgba(255,255,255,0.1)',
  onBackgroundBorder: 'rgba(255,255,255,0.3)',
  onBackgroundWarning: '#ffd54f',
  bottomBar: 'rgba(0,0,0,0.4)',

  // 閲覧モードは黄色の印象を残しつつ、画面全体が明るく光らないよう暗い琥珀色にする
  liveStatusBar: 'light',
  liveBackgroundGradient: ['#4a3500', '#5c4500'],
  onLiveBackground: '#ffe9a8',
  onLiveBackgroundMuted: 'rgba(255,233,168,0.85)',
  onLiveBackgroundButton: 'rgba(255,233,168,0.16)',
  liveBanner: 'rgba(0,0,0,0.25)',
  liveBannerBorder: '#f9a825',
  liveBannerError: '#ff8a80',

  surface: '#1c2230',
  surfaceMuted: '#252c3b',
  surfaceControl: '#2f3747',
  overlay: 'rgba(0,0,0,0.65)',
  shadow: '#000',

  textHeading: '#a9c4f5',
  text: '#e8eaed',
  textLabel: '#cdd2d9',
  textSecondary: '#b9bfc8',
  textMuted: '#a0a8b3',
  textHint: '#8c95a1',
  textAccent: '#8fb3f0',
  inputText: '#f1f3f5',
  inputPlaceholder: '#6b7483',
  controlText: '#d3d8de',

  border: '#3a4355',
  borderStrong: '#5b657a',
  divider: '#323a4a',
  inputBorder: '#4a5468',
  accentLine: '#4f7bd0',

  primary: '#3462b5',
  secondary: '#5a6573',
  info: '#127c8c',
  success: '#23863b',
  danger: '#c8323f',
  dangerDisabled: 'rgba(200,50,63,0.45)',
  warning: '#d9a106',
  onFilled: '#fff',
  // 暗い背景に合わせて黄色を少し落とし、白文字では読みにくいため濃い茶色の文字にする
  onWarning: '#2b1d00',
  neutralButton: '#2f3747',
  floatingButton: 'rgba(52, 98, 181, 0.9)',
  emphasisBand: '#2a5298',

  scorePositive: '#5cd17e',
  scoreNegative: '#ff7b84',
  scoreNeutral: '#a0a8b3',
  scoreNeutralSubtle: '#8c95a1',

  infoSurface: '#1a3150',
  infoSurfaceBorder: '#2e5584',
  infoBadgeBorder: '#3d72b0',
  infoBadgeText: '#9ccbff',
  chipSurface: '#3b3219',
  chipRowSurface: '#352d17',
  chipRowBorder: '#a37f12',
  chipText: '#ffd666',
  liveSurface: '#3a3016',
  liveAccent: '#f9a825',
  onLiveAccent: '#3e2723',
  liveStartButton: '#fdd835',
  onLiveStartButton: '#3e2723',
  onLiveStartButtonMuted: 'rgba(62,39,35,0.8)',
  selectedSurface: '#3d1e25',
  firstPlaceSurface: '#3a3418',

  // メダルの色（金・銀・銅）は意味を持つ色なので両モード共通
  rankBadge: ['#FFD700', '#C0C0C0', '#CD7F32', '#95a5a6'],
  rankBorder: ['#ffc107', '#c0c0c0', '#cd7f32', '#3a4355'],

  iconInk: '#cfd8dc',
};

const palettes: Record<ColorScheme, ThemeColors> = { light: lightColors, dark: darkColors };

/** システムの外観設定（useColorScheme の値）を light / dark に解決する。未設定・不明はライト */
export function resolveColorScheme(scheme: string | null | undefined): ColorScheme {
  return scheme === 'dark' ? 'dark' : 'light';
}

export function getThemeColors(scheme: ColorScheme): ThemeColors {
  return palettes[scheme];
}

/** 順位（1〜3位）のバッジ色。それ以外（4位）は共通の色 */
export function rankBadgeColor(colors: ThemeColors, rank: number): string {
  return rank >= 1 && rank <= 3 ? colors.rankBadge[rank - 1] : colors.rankBadge[3];
}

/** 終了確認の並び順（0始まり）ごとの左枠線の色。4番目以降は共通の色 */
export function rankBorderColor(colors: ThemeColors, index: number): string {
  return index >= 0 && index <= 2 ? colors.rankBorder[index] : colors.rankBorder[3];
}
