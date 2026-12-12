/**
 * ダークモード（システムの外観設定への追従）の画面テスト（Issue #120）
 * 端末の外観設定（useColorScheme）を切り替え、各画面がその設定の色トークンで描かれることを確かめる。
 */
import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { LinearGradient } from 'expo-linear-gradient';
import SetupScreen from '../../screens/SetupScreen';
import GameScreen from '../../screens/GameScreen';
import PastGamesScreen from '../../screens/PastGamesScreen';
import { initDatabase, createGame, recordScore, finishGame } from '../../database';
import { darkColors, lightColors } from '../../theme/colors';
import type { ThemeColors } from '../../theme/colors';

const PLAYERS = ['東家', '南家', '西家', '北家'];

// 端末の外観設定。画面側は react-native の useColorScheme を参照する
// （`import * as` は CommonJS のコピーになるため、require で実体のモジュールを差し替える）
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ReactNative = require('react-native');
const mockSystemScheme = (getScheme: () => 'light' | 'dark' | null) => {
  jest.spyOn(ReactNative, 'useColorScheme', 'get').mockReturnValue(getScheme);
};

// 東家 +30 / 南家 +10 / 西家 -10 / 北家 -30 の第1半荘
const recordFirstHanchan = (gameId: number) =>
  recordScore(gameId, 1, PLAYERS.map((player, i) => ({ player, point: [30, 10, -10, -30][i], rank: i + 1 })));

const renderSetup = () =>
  render(
    <SetupScreen
      onStartGame={jest.fn()}
      onResumeGame={jest.fn()}
      onViewPastGames={jest.fn()}
      onJoinLiveSession={jest.fn()}
      onOpenImportedGame={jest.fn()}
    />
  );

const gradientColors = () => screen.UNSAFE_getByType(LinearGradient).props.colors;

describe.each<[string, 'light' | 'dark' | null, ThemeColors]>([
  ['ライト', 'light', lightColors],
  ['ダーク', 'dark', darkColors],
  ['未設定（ライトとして扱う）', null, lightColors],
])('外観設定: %s', (_label, scheme, colors) => {
  beforeEach(() => {
    initDatabase();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockSystemScheme(() => scheme);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('セットアップ画面: 背景・見出し・入力欄がその設定の色になる', () => {
    renderSetup();

    expect(gradientColors()).toEqual(colors.backgroundGradient);
    expect(screen.getByText('新規ゲーム')).toHaveStyle({ color: colors.textHeading });
    const input = screen.getAllByPlaceholderText('名前を入力')[0];
    expect(input).toHaveStyle({ color: colors.inputText, borderColor: colors.inputBorder });
    expect(input.props.placeholderTextColor).toBe(colors.inputPlaceholder);
  });

  it('セットアップ画面: 取り込みモーダルもその設定の色になる', () => {
    renderSetup();
    fireEvent.press(screen.getByText('ゲームを取り込む'));

    expect(screen.getByText('共有された6桁の数字のセッションコードを入力してください。', { exact: false }))
      .toHaveStyle({ color: colors.textSecondary });
    expect(screen.getByText('キャンセル')).toHaveStyle({ color: colors.textSecondary });
  });

  it('ゲーム画面: カード・点数の正負・終了確認モーダルがその設定の色になる', () => {
    const gameId = createGame(4, PLAYERS);
    recordFirstHanchan(gameId);
    render(<GameScreen gameId={gameId} onFinish={jest.fn()} onSuspend={jest.fn()} />);

    expect(gradientColors()).toEqual(colors.backgroundGradient);
    expect(screen.getByText('ポイント入力')).toHaveStyle({ color: colors.textHeading });
    // 総合スコア（SummaryCards、記録履歴より上に表示される）の正負
    expect(screen.getAllByText('+30')[0]).toHaveStyle({ color: colors.scorePositive });
    expect(screen.getAllByText('-30')[0]).toHaveStyle({ color: colors.scoreNegative });
    // 記録履歴の行
    expect(screen.getByText('第1半荘')).toHaveStyle({ color: colors.text });
    expect(screen.getByText('チップを記録')).toHaveStyle({ color: colors.onWarning });

    fireEvent.press(screen.getByText('ゲーム終了'));
    expect(screen.getByText('終了する')).toHaveStyle({ color: colors.onFilled });
    expect(screen.getByText('ゲームを終了して最初の画面に戻りますか？', { exact: false })).toHaveStyle({ color: colors.textLabel });
  });

  it('過去のゲーム一覧: 背景・カードの文字がその設定の色になる', () => {
    const gameId = createGame(4, PLAYERS);
    recordFirstHanchan(gameId);
    finishGame(gameId);
    render(
      <PastGamesScreen onSelectGame={jest.fn()} onBack={jest.fn()} onResumeLiveGame={jest.fn()} onJoinLiveSession={jest.fn()} />
    );

    expect(gradientColors()).toEqual(colors.backgroundGradient);
    expect(screen.getByText('過去のゲーム')).toHaveStyle({ color: colors.onBackground });
    expect(screen.getByText('1半荘')).toHaveStyle({ color: colors.textMuted });
  });
});

describe('外観設定の切り替えに追従する', () => {
  beforeEach(() => {
    initDatabase();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('表示中にライト → ダークへ切り替わると、再描画で色が切り替わる', () => {
    let scheme: 'light' | 'dark' = 'light';
    mockSystemScheme(() => scheme);
    renderSetup();
    expect(screen.getByText('新規ゲーム')).toHaveStyle({ color: lightColors.textHeading });

    scheme = 'dark';
    screen.rerender(
      <SetupScreen
        onStartGame={jest.fn()}
        onResumeGame={jest.fn()}
        onViewPastGames={jest.fn()}
        onJoinLiveSession={jest.fn()}
        onOpenImportedGame={jest.fn()}
      />
    );
    expect(screen.getByText('新規ゲーム')).toHaveStyle({ color: darkColors.textHeading });
    expect(gradientColors()).toEqual(darkColors.backgroundGradient);
  });
});
