import React from 'react';
import { Alert, type TextStyle } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import GameScreen from '../../screens/GameScreen';
import PastGamesScreen from '../../screens/PastGamesScreen';
import SetupScreen from '../../screens/SetupScreen';
import { initDatabase, createGame } from '../../database';

// 数字の等幅表示・読み上げラベルの点検（Issue #121）

const PLAYERS = ['東家', '南家', '西家', '北家'];
const TABULAR_NUMS: TextStyle = { fontVariant: ['tabular-nums'] };

const renderGame = () => {
  const gameId = createGame(4, PLAYERS);
  render(<GameScreen gameId={gameId} onFinish={jest.fn()} onSuspend={jest.fn()} />);
};

/** 東家 +30 / 北家 -30 を読み上げラベルのボタンで入力する */
const inputScoresByLabel = () => {
  for (let i = 0; i < 3; i++) {
    fireEvent.press(screen.getByLabelText('東家のポイントを10増やす'));
    fireEvent.press(screen.getByLabelText('北家のポイントを10減らす'));
  }
};

describe('アクセシビリティ: ゲーム画面（Issue #121）', () => {
  beforeEach(() => {
    initDatabase();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ポイント入力の増減ボタンは、プレイヤー名と増減量を読み上げるボタンとして操作できる', () => {
    renderGame();

    // ポイント入力とチップ移動のボタンは読み上げで区別できる
    fireEvent.press(screen.getByRole('button', { name: '南家のポイントを1増やす' }));
    fireEvent.press(screen.getByRole('button', { name: '南家のポイントを1増やす' }));
    fireEvent.press(screen.getByRole('button', { name: '西家のチップを1減らす' }));
    fireEvent.press(screen.getByRole('button', { name: '西家のチップを1減らす' }));

    expect(screen.getByText('+2')).toBeOnTheScreen();
    expect(screen.getByText('-2')).toBeOnTheScreen();
    expect(screen.getByText('合計: +2')).toBeOnTheScreen(); // ポイント入力
    expect(screen.getByText('合計: -2')).toBeOnTheScreen(); // チップ移動
  });

  it('2つの「リセット」は読み上げでどちらの入力欄か区別でき、押すとその入力欄だけ0に戻る', () => {
    renderGame();
    inputScoresByLabel();
    fireEvent.press(screen.getByLabelText('東家のチップを1増やす'));
    expect(screen.getByText('+30')).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'ポイント入力をリセット' }));
    expect(screen.queryByText('+30')).toBeNull();
    expect(screen.getByText('合計: +1')).toBeOnTheScreen(); // チップ移動は残る

    fireEvent.press(screen.getByRole('button', { name: 'チップ移動をリセット' }));
    expect(screen.getAllByText('合計: 0')).toHaveLength(2);
  });

  it('点数・順位・合計の数字は等幅（tabular-nums）で表示され、点数が変わっても桁幅が揺れない', () => {
    renderGame();
    inputScoresByLabel();

    // 入力中の値と合計
    expect(screen.getByText('+30')).toHaveStyle(TABULAR_NUMS);
    expect(screen.getAllByText('合計: 0')[0]).toHaveStyle(TABULAR_NUMS);

    fireEvent.press(screen.getByRole('button', { name: 'スコアを記録' }));

    // 総合スコア（SummaryCards）と記録履歴（HistoryTable）の点数・順位
    const totals = screen.getAllByText('+30');
    expect(totals).toHaveLength(2);
    totals.forEach(t => expect(t).toHaveStyle(TABULAR_NUMS));
    screen.getAllByText('-30').forEach(t => expect(t).toHaveStyle(TABULAR_NUMS));
    expect(screen.getByText('1位 × 1')).toHaveStyle(TABULAR_NUMS);
    expect(screen.getByText('1位')).toHaveStyle(TABULAR_NUMS);
    // ヘッダーの半荘番号
    expect(screen.getByText('第2半荘')).toHaveStyle(TABULAR_NUMS);

    // ゲーム終了モーダルの最終スコア・順位
    fireEvent.press(screen.getByRole('button', { name: 'ゲーム終了' }));
    expect(screen.getByRole('button', { name: '終了する' })).toBeOnTheScreen();
    expect(screen.getAllByText('+30').length).toBeGreaterThanOrEqual(3);
    screen.getAllByText('+30').forEach(t => expect(t).toHaveStyle(TABULAR_NUMS));
    expect(screen.getAllByText('1位×1')[0]).toHaveStyle(TABULAR_NUMS);
  });

  it('記号だけのボタン（↑）には読み上げラベルがある', () => {
    renderGame();
    expect(screen.getByLabelText('ページの先頭へ戻る')).toBeOnTheScreen();
  });
});

describe('アクセシビリティ: その他の画面（Issue #121）', () => {
  beforeEach(() => {
    initDatabase();
  });

  it('過去のゲーム一覧の「← 戻る」は「戻る」と読み上げるボタンとして押せる', () => {
    const onBack = jest.fn();
    render(
      <PastGamesScreen
        onSelectGame={jest.fn()}
        onBack={onBack}
        onResumeLiveGame={jest.fn()}
        onJoinLiveSession={jest.fn()}
      />,
    );
    fireEvent.press(screen.getByRole('button', { name: '戻る' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('セットアップ画面の「?」ボタンは「使い方」と読み上げ、押すと使い方ガイドが開く', () => {
    render(
      <SetupScreen
        onStartGame={jest.fn()}
        onResumeGame={jest.fn()}
        onViewPastGames={jest.fn()}
        onJoinLiveSession={jest.fn()}
        onOpenImportedGame={jest.fn()}
      />,
    );
    fireEvent.press(screen.getByRole('button', { name: '使い方' }));
    expect(screen.getByRole('button', { name: '使い方を閉じる' })).toBeOnTheScreen();
  });

  it('麻雀タイプの選択ボタンは選択中かどうかを読み上げられる', () => {
    render(
      <SetupScreen
        onStartGame={jest.fn()}
        onResumeGame={jest.fn()}
        onViewPastGames={jest.fn()}
        onJoinLiveSession={jest.fn()}
        onOpenImportedGame={jest.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '4人麻雀', selected: true })).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: '3人麻雀' }));
    expect(screen.getByRole('button', { name: '3人麻雀', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '4人麻雀', selected: false })).toBeOnTheScreen();
    expect(screen.getByLabelText('プレイヤー3の名前')).toBeOnTheScreen();
  });
});
