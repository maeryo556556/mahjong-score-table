import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  Share,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ActivityIndicator,
  TextInput,
  Keyboard,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import {
  getPlayerNames,
  getScoreHistory,
  getChipHistory,
  getNextHanchan,
  recordScore,
  recordChip,
  deleteHanchan,
  deleteChip,
  getGameById,
  finishGame,
  deleteGame,
  buildShareData,
  importShareData,
  getLiveSession,
  setLiveSession,
  renamePlayers,
  saveJoinedSession,
  deleteJoinedSession,
  findImportedGameBySessionCode,
} from '../database';
import { shareDataToRecords, validatePlayerNamesChange, hasPlayerNamesChanged, MAX_PLAYER_NAME_LENGTH } from '../utils';
import type { ShareGameData } from '../utils';
import { buildSessionUrl, buildJoinedSession, describeLiveViewer } from '../liveSession';
import type { LiveViewerStatus } from '../liveSession';
import { getLiveSessionService } from '../firebase';
import { triggerHaptic } from '../haptics';
import DrumRollInput from '../components/DrumRollInput';
import HistoryTable from '../components/HistoryTable';
import SummaryCards from '../components/SummaryCards';
import FinishGameModal from '../components/FinishGameModal';
import { BroadcastIcon, CelebrateIcon, PencilIcon, SendIcon, TileIcon } from '../components/icons/HandDrawnIcons';
import { makeStyles, useThemeColors } from '../theme';

interface GameScreenProps {
  /** ローカルのゲームID。ライブ閲覧（liveSessionCode 指定）時は未使用 */
  gameId?: number;
  onFinish: () => void;
  onSuspend?: () => void;
  readOnly?: boolean;
  /** 指定するとリアルタイム共有セッションを購読して読み取り専用で表示する */
  liveSessionCode?: string;
  /** ライブ閲覧した対局を履歴に保存した後に呼ばれる */
  onSavedLiveGame?: (gameId: number) => void;
}

type LiveViewStatus = LiveViewerStatus;

// このセッションから取り込み済み（履歴に保存済み）の対局ID（Issue #72）
const findSavedGameId = (code: string): number | null => {
  try {
    return findImportedGameBySessionCode(code)?.gameId ?? null;
  } catch {
    return null;
  }
};

// 有効期限の表示（例: 2026/11/26 21:30）
const formatExpiresAt = (expiresAt: number) =>
  new Date(expiresAt).toLocaleString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function GameScreen({
  gameId: gameIdProp,
  onFinish,
  onSuspend,
  readOnly: readOnlyProp = false,
  liveSessionCode,
  onSavedLiveGame,
}: GameScreenProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const gameId = gameIdProp ?? 0;
  const isLiveViewer = !!liveSessionCode;
  const readOnly = readOnlyProp || isLiveViewer;
  const [players, setPlayers] = useState<string[]>([]);
  const [playerCount, setPlayerCount] = useState(4);
  const [currentHanchan, setCurrentHanchan] = useState(1);
  const [gameStartDate, setGameStartDate] = useState('');
  const [scoreValues, setScoreValues] = useState<number[]>([0, 0, 0, 0]);
  const [chipValues, setChipValues] = useState<number[]>([0, 0, 0, 0]);
  const [scoreHistory, setScoreHistory] = useState<any[]>([]);
  const [chipHistory, setChipHistory] = useState<any[]>([]);
  const [showFinishModal, setShowFinishModal] = useState(false);
  // 終了済みゲームのコード共有（ended: true のセッションとして発行）
  const [finishedShare, setFinishedShare] = useState<{ code: string; expiresAt: number } | null>(null);
  const [finishedSharePublishing, setFinishedSharePublishing] = useState(false);
  // 共有コード表示モーダル。閉じても finishedShare は残し、画面上に有効期限を表示し続ける（Issue #60）
  const [showFinishedShareModal, setShowFinishedShareModal] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollTopButtonOpacity = useRef(new Animated.Value(0)).current;
  const [showScrollTop, setShowScrollTop] = useState(false);

  // ホスト側: リアルタイム共有
  const [hostSession, setHostSession] = useState<{ code: string; expiresAt: number } | null>(null);
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [liveStarting, setLiveStarting] = useState(false);
  const [liveSyncError, setLiveSyncError] = useState(false);

  // 参加者側: ライブ閲覧
  const [liveStatus, setLiveStatus] = useState<LiveViewStatus>('connecting');
  const [liveGame, setLiveGame] = useState<ShareGameData | null>(null);
  const [liveExpiresAt, setLiveExpiresAt] = useState<number | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  // すでに取り込み済みのセッションを開いた場合は、最初から「保存済み」として扱い二重保存を防ぐ（Issue #72）
  const [savedLiveGameId, setSavedLiveGameId] = useState<number | null>(() =>
    liveSessionCode ? findSavedGameId(liveSessionCode) : null
  );

  // ホスト: ゲーム途中のプレイヤー名変更（Issue #58）
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameDraft, setRenameDraft] = useState<string[]>([]);

  useEffect(() => {
    if (isLiveViewer) return;
    loadGameData();
    if (!readOnly) {
      const session = getLiveSession(gameId);
      if (session && Date.now() < session.expiresAt) {
        setHostSession(session);
        // 再開時に最新状態を反映しておく
        pushLiveUpdate(session);
      } else if (session) {
        setLiveSession(gameId, null);
      }
    }
  }, [gameId]);

  // 参加者: セッションを購読して即時反映
  useEffect(() => {
    if (!liveSessionCode) return;
    let receivedData = false;
    // セッションを受信できなくても、取り込み済みの対局があればエラーにせずそちらを開く（Issue #72）
    const openSavedGameInstead = (): boolean => {
      const savedId = findSavedGameId(liveSessionCode);
      if (savedId === null) return false;
      Alert.alert('取り込み済み', 'この対局はすでに取り込み済みです。\n保存済みの対局を開きます', [
        { text: 'OK', onPress: () => onSavedLiveGame?.(savedId) },
      ]);
      return true;
    };
    // 有効期限切れ（Issue #108）: 内容は表示せず（閲覧中なら表示を消して）、期限切れを知らせて閲覧を終了する。
    // 履歴への保存もできない。すでに保存済みの対局（端末内のコピー）はそちらを開ける
    const handleExpired = () => {
      try {
        deleteJoinedSession(liveSessionCode);
      } catch {
        // 無視
      }
      const wasViewing = receivedData;
      setLiveStatus('expired');
      setLiveGame(null);
      setLiveError(null);
      setPlayers([]);
      setGameStartDate('');
      setScoreHistory([]);
      setChipHistory([]);
      const savedId = findSavedGameId(liveSessionCode);
      if (!wasViewing && savedId !== null) {
        // セッションを受信する前（コード入力・リンク）: 取り込み済みならエラーにせず保存済みの対局を開く（Issue #72）
        openSavedGameInstead();
        return;
      }
      const message = wasViewing
        ? 'セッションの有効期限が切れたため、閲覧を終了します'
        : `セッション「${liveSessionCode}」の有効期限が切れました。\n閲覧・保存はできません`;
      Alert.alert(
        '有効期限切れ',
        savedId !== null ? `${message}\n保存済みの対局は過去のゲームから閲覧できます` : message,
        savedId !== null
          ? [
              { text: '保存済みの対局を開く', onPress: () => onSavedLiveGame?.(savedId) },
              { text: 'OK', onPress: onFinish },
            ]
          : [{ text: 'OK', onPress: onFinish }],
        { cancelable: false }
      );
    };
    const unsubscribe = getLiveSessionService().join(liveSessionCode, (event) => {
      if (event.type === 'expired') {
        handleExpired();
      } else if (event.type === 'snapshot') {
        receivedData = true;
        const { snapshot } = event;
        const records = shareDataToRecords(snapshot.game);
        setLiveGame(snapshot.game);
        setLiveStatus(snapshot.status);
        setLiveExpiresAt(snapshot.expiresAt);
        setLiveError(null);
        setPlayers(records.players);
        setPlayerCount(records.playerCount);
        setGameStartDate(records.startDate);
        setScoreHistory(records.scores);
        setChipHistory(records.chips);
        // 参加したセッションを端末に記録し、戻った後も過去のゲーム一覧から再入室できるようにする（Issue #58）
        // 期限切れのセッションは expired イベントになるので、ここに来るのは有効期限内のものだけ（Issue #108）
        try {
          saveJoinedSession(buildJoinedSession(liveSessionCode, snapshot, Date.now()));
        } catch {
          // 記録に失敗しても閲覧は続ける
        }
      } else if (event.type === 'notFound') {
        try {
          deleteJoinedSession(liveSessionCode);
        } catch {
          // 無視
        }
        if (receivedData) {
          setLiveStatus('ended');
        } else if (!openSavedGameInstead()) {
          Alert.alert('参加エラー', `セッション「${liveSessionCode}」が見つかりません。\nコードを確認してください`, [
            { text: 'OK', onPress: onFinish },
          ]);
        }
      } else if (!receivedData) {
        if (!openSavedGameInstead()) {
          Alert.alert('参加エラー', 'セッションに接続できませんでした。通信環境を確認してください', [
            { text: 'OK', onPress: onFinish },
          ]);
        }
      } else {
        setLiveError('接続が切れました。表示は最後に受信した内容です');
      }
    });
    return unsubscribe;
  }, [liveSessionCode]);

  const pushLiveUpdate = (session: { code: string; expiresAt: number } | null = hostSession) => {
    if (!session) return;
    if (Date.now() >= session.expiresAt) {
      // 有効期限切れ: 以降は同期しない
      setLiveSession(gameId, null);
      setHostSession(null);
      return;
    }
    let data: ShareGameData;
    try {
      data = buildShareData(gameId);
    } catch {
      return;
    }
    getLiveSessionService()
      .push(session.code, data)
      .then(() => setLiveSyncError(false))
      .catch(() => setLiveSyncError(true));
  };

  const endHostSession = () => {
    if (!hostSession) return;
    getLiveSessionService().end(hostSession.code).catch(() => {
      // 期限切れ・通信断などで終了通知できなくても、ローカルの共有状態は解除する
    });
    setLiveSession(gameId, null);
    setHostSession(null);
    setLiveSyncError(false);
  };

  const handleStartLiveShare = async () => {
    if (liveStarting) return;
    setLiveStarting(true);
    try {
      const session = await getLiveSessionService().start(buildShareData(gameId));
      setLiveSession(gameId, session);
      setHostSession(session);
      setLiveSyncError(false);
      setShowLiveModal(true);
    } catch {
      Alert.alert('エラー', 'リアルタイム共有を開始できませんでした。\n通信環境を確認してください');
    } finally {
      setLiveStarting(false);
    }
  };

  // 閉じるボタンと Android の戻るボタン（onRequestClose）で共通の閉じ方
  const closeLiveModal = () => setShowLiveModal(false);
  const closeFinishedShareModal = () => setShowFinishedShareModal(false);

  const handleCopyLiveCode = async () => {
    if (!hostSession) return;
    await Clipboard.setStringAsync(hostSession.code);
    Alert.alert('コピー完了', 'セッションコードをクリップボードにコピーしました');
  };

  const handleSaveLiveGame = () => {
    if (!liveGame || savedLiveGameId !== null) return;
    // 有効期限切れのセッションは保存できない（Issue #108）。
    // 期限到来の通知より先に操作された場合（バックグラウンド復帰直後など）もここで止める
    if (liveStatus === 'expired' || (liveExpiresAt !== null && Date.now() >= liveExpiresAt)) {
      Alert.alert('有効期限切れ', 'セッションの有効期限が切れたため、履歴に保存できません');
      return;
    }
    // 別の画面などで既に保存していた場合は二重に保存しない（Issue #72）
    const alreadySavedId = liveSessionCode ? findSavedGameId(liveSessionCode) : null;
    if (alreadySavedId !== null) {
      setSavedLiveGameId(alreadySavedId);
      Alert.alert('取り込み済み', 'この対局はすでに履歴に保存されています', [
        { text: '閲覧する', onPress: () => onSavedLiveGame?.(alreadySavedId) },
        { text: 'OK' },
      ]);
      return;
    }
    try {
      // セッションがまだ進行中なら受信元を記録し、有効な間は過去のゲームからライブ閲覧へ入れるようにする
      const activeSession =
        liveSessionCode && liveStatus === 'live' && liveExpiresAt !== null && Date.now() < liveExpiresAt
          ? { code: liveSessionCode, expiresAt: liveExpiresAt }
          : null;
      const newGameId = importShareData(liveGame, activeSession, liveSessionCode ?? null);
      setSavedLiveGameId(newGameId);
      // 履歴に保存した対局は一覧の保存済み項目から開けるので、参加記録は消しておく
      if (liveSessionCode) {
        try {
          deleteJoinedSession(liveSessionCode);
        } catch {
          // 無視
        }
      }
      triggerHaptic('success');
      Alert.alert('完了', '対局を履歴に保存しました', [
        { text: '閲覧する', onPress: () => onSavedLiveGame?.(newGameId) },
        { text: 'OK' },
      ]);
    } catch (e: unknown) {
      triggerHaptic('error');
      Alert.alert('エラー', e instanceof Error ? e.message : '保存に失敗しました');
    }
  };

  const loadGameData = () => {
    const game = getGameById(gameId);
    if (game) {
      setGameStartDate(game.start_date);
      setPlayerCount(game.player_count);

      const playerNames = getPlayerNames(gameId);
      setPlayers(playerNames);
      setScoreValues(new Array(playerNames.length).fill(0));
      setChipValues(new Array(playerNames.length).fill(0));

      const nextHanchan = getNextHanchan(gameId);
      setCurrentHanchan(nextHanchan);

      refreshHistory();
    }
  };

  const refreshHistory = () => {
    const scores = getScoreHistory(gameId);
    const chips = getChipHistory(gameId);
    setScoreHistory(scores);
    setChipHistory(chips);
  };

  const handleScoreChange = (index: number, value: number) => {
    const newValues = [...scoreValues];
    newValues[index] = value;
    setScoreValues(newValues);
  };

  const handleChipChange = (index: number, value: number) => {
    const newValues = [...chipValues];
    newValues[index] = value;
    setChipValues(newValues);
  };

  const handleRecordScore = () => {
    // 全員0点チェック
    if (scoreValues.every(v => v === 0)) {
      triggerHaptic('warning');
      Alert.alert('入力エラー', '全員0点では記録できません。ポイントを設定してください');
      return;
    }

    // 合計0チェック
    const total = scoreValues.reduce((sum, v) => sum + v, 0);
    if (total !== 0) {
      triggerHaptic('warning');
      Alert.alert('入力エラー', `ポイントの合計が${total > 0 ? '+' : ''}${total}になっています。\n合計が±0になるように調整してください`);
      return;
    }

    // 順位判定
    const scores = players.map((player, index) => ({
      player,
      point: scoreValues[index],
      rank: 0,
    }));

    const sortedScores = [...scores].sort((a, b) => b.point - a.point);
    let currentRank = 1;
    for (let i = 0; i < sortedScores.length; i++) {
      if (i > 0 && sortedScores[i].point < sortedScores[i - 1].point) {
        currentRank = i + 1;
      }
      sortedScores[i].rank = currentRank;
    }

    scores.forEach(score => {
      const sorted = sortedScores.find(s => s.player === score.player);
      score.rank = sorted!.rank;
    });

    // 記録
    recordScore(gameId, currentHanchan, scores);
    setCurrentHanchan(currentHanchan + 1);
    setScoreValues(new Array(players.length).fill(0));
    refreshHistory();
    pushLiveUpdate();
    triggerHaptic('success');
    Alert.alert('完了', `第${currentHanchan}半荘のスコアを記録しました`);
  };

  const handleRecordChip = () => {
    // 全員0チェック
    if (chipValues.every(v => v === 0)) {
      triggerHaptic('warning');
      Alert.alert('入力エラー', 'チップ移動がありません。少なくとも1人のチップポイントを設定してください');
      return;
    }

    // 合計0チェック
    const total = chipValues.reduce((sum, v) => sum + v, 0);
    if (total !== 0) {
      triggerHaptic('warning');
      Alert.alert('入力エラー', `チップの合計が${total > 0 ? '+' : ''}${total}になっています。\nチップの合計は±0になるように調整してください`);
      return;
    }

    const chips = players.map((player, index) => ({
      player,
      chipPoint: chipValues[index],
    }));

    recordChip(gameId, currentHanchan - 1, chips);
    setChipValues(new Array(players.length).fill(0));
    refreshHistory();
    pushLiveUpdate();
    triggerHaptic('success');
    Alert.alert('完了', 'チップ移動を記録しました');
  };

  const handleDeleteScore = (hanchan: number) => {
    Alert.alert(
      '記録削除',
      `第${hanchan}半荘の記録を削除しますか？\nこの操作は取り消せません。`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除する',
          style: 'destructive',
          onPress: () => {
            deleteHanchan(gameId, hanchan);
            const nextHanchan = getNextHanchan(gameId);
            setCurrentHanchan(nextHanchan);
            refreshHistory();
            pushLiveUpdate();
            triggerHaptic('warning');
          },
        },
      ]
    );
  };

  const handleDeleteChip = (chipIds: number[]) => {
    Alert.alert(
      'チップ記録削除',
      'このチップ移動の記録を削除しますか？\nこの操作は取り消せません。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除する',
          style: 'destructive',
          onPress: () => {
            chipIds.forEach(id => deleteChip(id));
            refreshHistory();
            pushLiveUpdate();
            triggerHaptic('warning');
          },
        },
      ]
    );
  };

  const openRenameModal = () => {
    setRenameDraft([...players]);
    setShowRenameModal(true);
  };

  const closeRenameModal = () => setShowRenameModal(false);

  const handleConfirmRename = () => {
    const error = validatePlayerNamesChange(players, renameDraft);
    if (error) {
      Alert.alert('入力エラー', error);
      return;
    }
    const newNames = renameDraft.map(n => n.trim());
    if (!hasPlayerNamesChanged(players, newNames)) {
      setShowRenameModal(false);
      return;
    }
    try {
      renamePlayers(gameId, newNames);
    } catch (e: unknown) {
      Alert.alert('エラー', e instanceof Error ? e.message : '名前の変更に失敗しました');
      return;
    }
    setPlayers(getPlayerNames(gameId));
    refreshHistory();
    pushLiveUpdate();
    setShowRenameModal(false);
  };

  const handleSuspendGame = () => {
    Alert.alert(
      '確認',
      'ゲームを中断しますか？\nセットアップ画面から再開できます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        { text: '中断する', onPress: () => onSuspend?.() },
      ]
    );
  };

  const publishFinishedShare = async () => {
    if (finishedSharePublishing) return;
    setFinishedSharePublishing(true);
    try {
      // 共有するたびに新しいコードを発行する（有効期限は発行から48時間）
      const session = await getLiveSessionService().publishFinished(buildShareData(gameId));
      setFinishedShare(session);
      setShowFinishedShareModal(true);
    } catch {
      Alert.alert('エラー', '共有コードを発行できませんでした。\n通信環境を確認してください');
    } finally {
      setFinishedSharePublishing(false);
    }
  };

  const handleShareGame = () => {
    if (finishedSharePublishing) return;
    Alert.alert(
      'ゲームを共有',
      '6桁の数字のセッションコードを発行して共有します。\nコードの有効期限は発行から48時間です。',
      [
        { text: 'キャンセル', style: 'cancel' },
        { text: 'コードで共有', onPress: publishFinishedShare },
      ]
    );
  };

  const handleCopyFinishedShareCode = async () => {
    if (!finishedShare) return;
    await Clipboard.setStringAsync(finishedShare.code);
    Alert.alert('コピー完了', 'セッションコードをクリップボードにコピーしました');
  };

  const handleShareFinishedShareCode = async () => {
    if (!finishedShare) return;
    try {
      await Share.share({
        message: `麻雀スコアシートモバイル ゲーム共有\nセッションコード: ${finishedShare.code}\n${buildSessionUrl(finishedShare.code)}`,
        title: '麻雀スコアシートモバイル - ゲーム共有',
      });
    } catch {
      // ユーザーがキャンセルした場合など
    }
  };

  const handleFinishGame = () => {
    setShowFinishModal(true);
  };

  const showScrollTopRef = useRef(false);
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const shouldShow = offsetY > 200;
    if (shouldShow !== showScrollTopRef.current) {
      showScrollTopRef.current = shouldShow;
      setShowScrollTop(shouldShow);
      Animated.timing(scrollTopButtonOpacity, {
        toValue: shouldShow ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, []);

  const scrollToTop = useCallback(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  const confirmFinishGame = () => {
    // 記録がない場合はゲームデータ自体を削除
    // リアルタイム共有中ならセッションを終了する（参加者は履歴に保存可能になる）
    endHostSession();
    if (scoreHistory.length === 0 && chipHistory.length === 0) {
      deleteGame(gameId);
    } else {
      finishGame(gameId);
    }
    setShowFinishModal(false);
    triggerHaptic('success');
    onFinish();
  };

  // 閲覧モード（Issue #53, #58）: ゲストの閲覧中だけ背景を黄色基調にする。ホストの共有中は通常の配色
  // Issue #72: ホストが共有を終了した後も閲覧モード（黄色）のまま表示する
  // Issue #108: 有効期限切れの後は内容を表示しない（liveGame を消して閲覧を終了する）
  const liveViewer = describeLiveViewer(liveStatus, liveExpiresAt ? formatExpiresAt(liveExpiresAt) : null);
  const isLiveMode = isLiveViewer && liveViewer.liveMode;
  // ゲスト: 最初のデータを受け取るまでは総合スコア・記録履歴も表示しない（Issue #58）
  const isLiveConnecting = isLiveViewer && !liveGame;
  const gradientColors = isLiveMode ? colors.liveBackgroundGradient : colors.backgroundGradient;
  // 背景の上に置くアイコン・読み込み表示の色（閲覧モードは黄色基調の背景に合わせた色）
  const headerInk = isLiveMode ? colors.onLiveBackground : colors.onBackground;

  return (
    <LinearGradient colors={gradientColors} style={styles.gradient}>
      {isLiveMode && <StatusBar style={colors.liveStatusBar} />}
      <SafeAreaView style={styles.container}>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {/* ヘッダー */}
          <View style={styles.header}>
            {isLiveViewer ? (
              <>
                <TouchableOpacity style={[styles.backButton, isLiveMode && styles.backButtonLive]} onPress={onFinish} hitSlop={HEADER_BUTTON_HIT_SLOP} accessibilityRole="button" accessibilityLabel="戻る">
                  <Text style={[styles.backButtonText, isLiveMode && styles.liveModeText]}>← 戻る</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, isLiveMode && styles.liveModeText]}>{gameStartDate}</Text>
                <View style={[styles.liveBadge, !liveViewer.badgeActive && styles.liveBadgeInactive]}>
                  <Text style={styles.liveBadgeText}>{liveViewer.badge}</Text>
                </View>
              </>
            ) : readOnly ? (
              <>
                <TouchableOpacity style={styles.backButton} onPress={onFinish} hitSlop={HEADER_BUTTON_HIT_SLOP} accessibilityRole="button" accessibilityLabel="戻る">
                  <Text style={styles.backButtonText}>← 戻る</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{gameStartDate}</Text>
                <TouchableOpacity
                  style={styles.shareButton}
                  onPress={handleShareGame}
                  disabled={finishedSharePublishing}
                  hitSlop={HEADER_BUTTON_HIT_SLOP}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: finishedSharePublishing, busy: finishedSharePublishing }}
                >
                  <Text style={styles.shareButtonText}>{finishedSharePublishing ? '発行中…' : '共有'}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* 右側にボタンが3つ並ぶため、狭い画面では見出しを縮小して1行に収める（Issue #62） */}
                <Text style={[styles.headerTitle, styles.headerTitleShrink]} numberOfLines={1} adjustsFontSizeToFit>
                  第{currentHanchan}半荘
                </Text>
                <View style={styles.headerButtons}>
                  {/* プレイヤー名の変更（ゲーム途中でも可: Issue #58）。Issue #62 で「中断」の左隣へ移動 */}
                  <TouchableOpacity
                    style={[styles.headerActionButton, styles.renameButton]}
                    onPress={openRenameModal}
                    hitSlop={HEADER_ACTION_HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel="名前変更"
                  >
                    <PencilIcon size={13} />
                    <Text style={styles.headerActionButtonText}>名前変更</Text>
                  </TouchableOpacity>
                  {onSuspend && (
                    <TouchableOpacity
                      style={[styles.headerActionButton, styles.suspendButton]}
                      onPress={handleSuspendGame}
                      hitSlop={HEADER_ACTION_HIT_SLOP}
                      accessibilityRole="button"
                    >
                      <Text style={styles.headerActionButtonText}>中断</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.headerActionButton, styles.finishButton]}
                    onPress={handleFinishGame}
                    hitSlop={HEADER_ACTION_HIT_SLOP}
                    accessibilityRole="button"
                  >
                    <Text style={styles.headerActionButtonText}>ゲーム終了</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>

          {isLiveViewer && (
            <View style={[styles.liveBanner, isLiveMode && styles.liveBannerLive]}>
              {/* 閲覧モードでは共有コードは表示しない（Issue #58） */}
              <View style={styles.iconTitleRow}>
                <BroadcastIcon size={18} color={headerInk} />
                <Text style={[styles.liveBannerTitle, isLiveMode && styles.liveModeText]}>
                  {liveViewer.title}
                </Text>
              </View>
              {liveStatus === 'connecting' ? (
                <View style={[styles.loadingRow, styles.liveBannerLoadingRow]}>
                  <ActivityIndicator
                    size="small"
                    color={headerInk}
                    style={styles.loadingIndicator}
                    testID="live-join-loading"
                  />
                  <Text style={[styles.liveBannerText, styles.liveBannerLoadingText, isLiveMode && styles.liveModeSubText]}>
                    セッションに接続しています…
                  </Text>
                </View>
              ) : (
                <Text style={[styles.liveBannerText, isLiveMode && styles.liveModeSubText]}>
                  {liveViewer.message}
                </Text>
              )}
              {liveError && <Text style={[styles.liveBannerError, isLiveMode && styles.liveBannerErrorLive]}>{liveError}</Text>}
              {(liveViewer.stopped || liveError) && liveGame && (
                <TouchableOpacity
                  style={[styles.liveBannerButton, savedLiveGameId !== null && styles.liveBannerButtonDisabled]}
                  onPress={handleSaveLiveGame}
                  disabled={savedLiveGameId !== null}
                  hitSlop={LIVE_BANNER_BUTTON_HIT_SLOP}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: savedLiveGameId !== null }}
                >
                  <Text style={styles.liveBannerButtonText}>
                    {savedLiveGameId !== null ? '保存済み' : '対局を履歴に保存'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* 終了済みゲームの共有中: モーダルを閉じた後もコードと有効期限を表示（Issue #60） */}
          {readOnly && !isLiveViewer && finishedShare && (
            <TouchableOpacity
              style={styles.liveBanner}
              onPress={() => setShowFinishedShareModal(true)}
              accessibilityRole="button"
            >
              <View style={styles.iconTitleRow}>
                <SendIcon size={18} />
                <Text style={styles.liveBannerTitle}>共有中  コード: {finishedShare.code}</Text>
              </View>
              <Text style={styles.liveBannerText}>
                {Date.now() < finishedShare.expiresAt
                  ? `有効期限: ${formatExpiresAt(finishedShare.expiresAt)}`
                  : '有効期限が切れました。再度共有するには「共有」をタップ'}
              </Text>
              <Text style={styles.liveBannerText}>タップでコードを表示</Text>
            </TouchableOpacity>
          )}

          {!readOnly && hostSession && (
            <TouchableOpacity
              style={styles.liveBanner}
              onPress={() => setShowLiveModal(true)}
              accessibilityRole="button"
            >
              <View style={styles.iconTitleRow}>
                <BroadcastIcon size={18} />
                {/* コードはタイトルに出さず、タップで開くモーダルで表示する（Issue #64） */}
                <Text style={styles.liveBannerTitle}>リアルタイム共有中</Text>
              </View>
              <Text style={styles.liveBannerText}>
                有効期限: {formatExpiresAt(hostSession.expiresAt)}
              </Text>
              <Text style={styles.liveBannerText}>
                入力は自動で共有されます。タップでコードを表示
              </Text>
              {liveSyncError && (
                <Text style={styles.liveBannerError}>
                  同期に失敗しました。通信が戻ると次の記録時に再送されます
                </Text>
              )}
            </TouchableOpacity>
          )}

          {!readOnly && !hostSession && (
            <TouchableOpacity
              style={[styles.liveStartButton, liveStarting && styles.liveStartButtonDisabled]}
              onPress={handleStartLiveShare}
              disabled={liveStarting}
              activeOpacity={0.7}
              accessibilityRole="button"
            >
              <View style={styles.loadingRow}>
                {liveStarting ? (
                  <ActivityIndicator size="small" color={colors.onLiveStartButton} style={styles.loadingIndicator} testID="live-start-loading" />
                ) : (
                  <BroadcastIcon size={20} color={colors.onLiveStartButton} style={styles.loadingIndicator} />
                )}
                <Text style={styles.liveStartButtonText}>
                  {liveStarting ? '共有を開始しています…' : 'リアルタイム共有を開始'}
                </Text>
              </View>
              <Text style={styles.liveStartButtonSubText}>同じ卓のメンバーがコードでスコアを閲覧できます</Text>
            </TouchableOpacity>
          )}

          {!readOnly && (
            <>
              {/* ポイント入力 */}
              <View style={styles.card}>
                <View style={styles.sectionTitleRow}>
                  <View style={styles.iconTitleRow}>
                    <TileIcon size={20} />
                    <Text style={styles.sectionTitle}>ポイント入力</Text>
                  </View>
                  {(() => {
                    const total = scoreValues.reduce((sum, v) => sum + v, 0);
                    return (
                      <Text style={[styles.totalPreview, total !== 0 ? styles.totalPreviewError : null]}>
                        合計: {total > 0 ? '+' : ''}{total}
                      </Text>
                    );
                  })()}
                </View>
                <View style={styles.inputGrid}>
                  {players.map((player, index) => (
                    <DrumRollInput
                      key={index}
                      label={player}
                      valueName="ポイント"
                      value={scoreValues[index]}
                      onChange={(value) => handleScoreChange(index, value)}
                    />
                  ))}
                </View>
                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[styles.recordButton, styles.resetButton, { flex: 1 }]}
                    onPress={() => {
                      setScoreValues(new Array(players.length).fill(0));
                      triggerHaptic('light');
                    }}
                    hitSlop={RECORD_BUTTON_HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel="ポイント入力をリセット"
                  >
                    <Text style={styles.resetButtonText}>リセット</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.recordButton, styles.scoreButton, { flex: 2 }]}
                    onPress={handleRecordScore}
                    hitSlop={RECORD_BUTTON_HIT_SLOP}
                    accessibilityRole="button"
                  >
                    <Text style={styles.recordButtonText}>スコアを記録</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* チップ移動 */}
              <View style={[styles.card, styles.chipCard]}>
                <View style={styles.sectionTitleRow}>
                  <View style={styles.iconTitleRow}>
                    <CelebrateIcon size={20} />
                    <Text style={styles.sectionTitle}>チップ移動</Text>
                  </View>
                  {(() => {
                    const total = chipValues.reduce((sum, v) => sum + v, 0);
                    return (
                      <Text style={[styles.totalPreview, total !== 0 ? styles.totalPreviewError : null]}>
                        合計: {total > 0 ? '+' : ''}{total}
                      </Text>
                    );
                  })()}
                </View>
                <View style={styles.inputGrid}>
                  {players.map((player, index) => (
                    <DrumRollInput
                      key={index}
                      label={player}
                      valueName="チップ"
                      value={chipValues[index]}
                      onChange={(value) => handleChipChange(index, value)}
                    />
                  ))}
                </View>
                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[styles.recordButton, styles.resetButton, { flex: 1 }]}
                    onPress={() => {
                      setChipValues(new Array(players.length).fill(0));
                      triggerHaptic('light');
                    }}
                    hitSlop={RECORD_BUTTON_HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel="チップ移動をリセット"
                  >
                    <Text style={styles.resetButtonText}>リセット</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.recordButton, styles.chipButton, { flex: 2 }]}
                    onPress={handleRecordChip}
                    hitSlop={RECORD_BUTTON_HIT_SLOP}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.recordButtonText, styles.chipButtonText]}>チップを記録</Text>
                  </TouchableOpacity>
              </View>
              </View>
            </>
          )}

          {/* ゲスト: 最初のデータを受け取るまでローディング表示 */}
          {isLiveViewer && !liveGame && (
            <View style={styles.liveConnectingCard}>
              <ActivityIndicator size="large" color={headerInk} testID="live-connecting-indicator" />
              <Text style={[styles.liveConnectingText, isLiveMode && styles.liveModeText]}>接続中…</Text>
            </View>
          )}

          {!isLiveConnecting && (
            <>
              {/* 総合スコア */}
              <SummaryCards
                players={players}
                scoreHistory={scoreHistory}
                chipHistory={chipHistory}
                playerCount={playerCount}
              />

              {/* 記録履歴 */}
              <HistoryTable
                players={players}
                scoreHistory={scoreHistory}
                chipHistory={chipHistory}
                gameStartDate={gameStartDate}
                {...(!readOnly && {
                  onDeleteScore: handleDeleteScore,
                  onDeleteChip: handleDeleteChip,
                })}
              />
            </>
          )}
        </ScrollView>

        {!readOnly && (
          <FinishGameModal
            visible={showFinishModal}
            players={players}
            scoreHistory={scoreHistory}
            chipHistory={chipHistory}
            playerCount={playerCount}
            onConfirm={confirmFinishGame}
            onCancel={() => setShowFinishModal(false)}
          />
        )}
        {!readOnly && (
          <Modal visible={showRenameModal} transparent animationType="fade" onRequestClose={closeRenameModal}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <KeyboardAvoidingView
                style={styles.modalOverlay}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              >
                <View style={styles.shareModalContent}>
                  <Text style={styles.shareModalTitle}>プレイヤー名を変更</Text>
                  <Text style={styles.shareModalDescription}>
                    記録済みのスコア・チップの名前もあわせて変更されます。{'\n'}
                    ※ {MAX_PLAYER_NAME_LENGTH}文字以内で入力してください
                  </Text>
                  {renameDraft.map((name, index) => (
                    <View key={index} style={styles.renameInputRow}>
                      <Text style={styles.renameInputLabel}>プレイヤー{index + 1}</Text>
                      <TextInput
                        style={styles.renameInput}
                        value={name}
                        onChangeText={(text) => {
                          setRenameDraft(prev => prev.map((n, i) => (i === index ? text : n)));
                        }}
                        placeholder={players[index]}
                        placeholderTextColor={colors.inputPlaceholder}
                        accessibilityLabel={`プレイヤー${index + 1}の名前`}
                      />
                    </View>
                  ))}
                  <View style={[styles.shareModalButtons, styles.renameModalButtons]}>
                    <TouchableOpacity style={[styles.shareModalButton, styles.shareModalShareButton]} onPress={handleConfirmRename} accessibilityRole="button">
                      <Text style={styles.shareModalButtonText}>変更する</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.shareModalButton, styles.shareModalCloseButton]}
                      onPress={closeRenameModal}
                      accessibilityRole="button"
                    >
                      <Text style={styles.shareModalCloseText}>キャンセル</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
          </Modal>
        )}
        {!readOnly && (
          <Modal visible={showLiveModal && !!hostSession} transparent animationType="fade" onRequestClose={closeLiveModal}>
            <View style={styles.modalOverlay}>
              <View style={styles.shareModalContent}>
                <Text style={styles.shareModalTitle}>リアルタイム共有</Text>
                <Text style={styles.shareModalDescription}>
                  「ゲームを取り込む」にこのコードを入力すると閲覧できます
                </Text>
                <Text style={styles.liveCodeText} selectable>{hostSession?.code}</Text>
                {hostSession && (
                  <Text style={styles.liveExpiresText}>
                    有効期限: {formatExpiresAt(hostSession.expiresAt)}
                  </Text>
                )}
                <View style={styles.shareModalButtons}>
                  <TouchableOpacity
                    style={[styles.shareModalButton, styles.shareModalCopyButton]}
                    onPress={handleCopyLiveCode}
                    accessibilityRole="button"
                  >
                    <Text style={styles.shareModalButtonText}>コードをコピー</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.shareModalButton, styles.shareModalCloseButton]}
                    onPress={closeLiveModal}
                    accessibilityRole="button"
                  >
                    <Text style={styles.shareModalCloseText}>閉じる</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        )}
        {readOnly && !isLiveViewer && (
          <Modal visible={showFinishedShareModal && !!finishedShare} transparent animationType="fade" onRequestClose={closeFinishedShareModal}>
            <View style={styles.modalOverlay}>
              <View style={styles.shareModalContent}>
                <Text style={styles.shareModalTitle}>ゲームを共有</Text>
                <Text style={styles.shareModalDescription}>
                  「ゲームを取り込む」にこのコードを入力すると閲覧・保存できます
                </Text>
                <Text style={styles.liveCodeText} selectable>{finishedShare?.code}</Text>
                {finishedShare && (
                  <Text style={styles.liveExpiresText}>
                    有効期限: {formatExpiresAt(finishedShare.expiresAt)}
                  </Text>
                )}
                <View style={styles.shareModalButtons}>
                  <TouchableOpacity
                    style={[styles.shareModalButton, styles.shareModalShareButton]}
                    onPress={handleShareFinishedShareCode}
                    accessibilityRole="button"
                  >
                    <Text style={styles.shareModalButtonText}>送信する</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.shareModalButton, styles.shareModalCopyButton]}
                    onPress={handleCopyFinishedShareCode}
                    accessibilityRole="button"
                  >
                    <Text style={styles.shareModalButtonText}>コードをコピー</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.shareModalButton, styles.shareModalCloseButton]}
                    onPress={closeFinishedShareModal}
                    accessibilityRole="button"
                  >
                    <Text style={styles.shareModalCloseText}>閉じる</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        )}
        <Animated.View style={[styles.scrollTopButton, { opacity: scrollTopButtonOpacity }]} pointerEvents={showScrollTop ? 'auto' : 'none'}>
          <TouchableOpacity
            onPress={scrollToTop}
            style={styles.scrollTopTouchable}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="ページの先頭へ戻る"
          >
            <Text style={styles.scrollTopIcon}>↑</Text>
          </TouchableOpacity>
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}

// タップ領域を44pt以上にするための hitSlop（Issue #121）。見た目の大きさは変えない。
// 左右に並ぶボタンは間隔が狭く重なってしまうため、上下だけ広げる
const HEADER_BUTTON_HIT_SLOP = { top: 8, bottom: 8 }; // 「← 戻る」「共有」: 高さ約29pt
const HEADER_ACTION_HIT_SLOP = { top: 5, bottom: 5 }; // 名前変更・中断・ゲーム終了: 高さ34pt
const RECORD_BUTTON_HIT_SLOP = { top: 4, bottom: 4 }; // リセット・記録: 高さ約41pt
const LIVE_BANNER_BUTTON_HIT_SLOP = { top: 4, bottom: 4 }; // 対局を履歴に保存: 高さ約37pt

const useStyles = makeStyles(c => ({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: c.onBackground,
    fontVariant: ['tabular-nums'],
  },
  headerTitleShrink: {
    flexShrink: 1,
    marginRight: 8,
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: c.onBackgroundButton,
    borderRadius: 6,
  },
  backButtonText: {
    color: c.onBackground,
    fontWeight: 'bold',
    fontSize: 14,
  },
  headerSpacer: {
    width: 70,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // ヘッダー右側の3ボタン（名前変更・中断・ゲーム終了）は高さ・文字位置を揃える（Issue #64）
  headerActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 34,
    paddingHorizontal: 10,
    paddingVertical: 0,
    borderRadius: 6,
    borderWidth: 1,
  },
  headerActionButtonText: {
    color: c.onBackground,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 'bold',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  suspendButton: {
    backgroundColor: c.onBackgroundButton,
    borderColor: c.onBackgroundBorder,
  },
  finishButton: {
    backgroundColor: c.danger,
    borderColor: c.danger,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: c.accentLine,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: c.textHeading,
  },
  inputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  totalPreview: {
    fontSize: 12,
    color: c.scorePositive,
    fontVariant: ['tabular-nums'],
  },
  totalPreviewError: {
    color: c.scoreNegative,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  recordButton: {
    backgroundColor: c.primary,
    borderRadius: 6,
    padding: 12,
    alignItems: 'center',
  },
  resetButton: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  resetButtonText: {
    color: c.textMuted,
    fontSize: 14,
    fontWeight: 'bold',
  },
  scoreButton: {
    backgroundColor: c.success,
  },
  chipButton: {
    backgroundColor: c.warning,
  },
  recordButtonText: {
    color: c.onFilled,
    fontSize: 14,
    fontWeight: 'bold',
  },
  chipButtonText: {
    color: c.onWarning,
  },
  shareButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: c.primary,
    borderRadius: 6,
  },
  shareButtonText: {
    color: c.onFilled,
    fontWeight: 'bold',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  shareModalContent: {
    backgroundColor: c.surface,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxHeight: '80%',
  },
  shareModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: c.textHeading,
    textAlign: 'center',
    marginBottom: 12,
  },
  shareModalDescription: {
    fontSize: 13,
    color: c.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  shareModalButtons: {
    gap: 8,
  },
  shareModalButton: {
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  shareModalShareButton: {
    backgroundColor: c.primary,
  },
  shareModalCopyButton: {
    backgroundColor: c.success,
  },
  shareModalButtonText: {
    color: c.onFilled,
    fontSize: 16,
    fontWeight: 'bold',
  },
  // ---- アイコン付きの見出し（Issue #62） ----
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  // ---- プレイヤー名の変更 ----
  renameButton: {
    gap: 4,
    backgroundColor: c.onBackgroundTint,
    borderColor: c.onBackgroundBorder,
  },
  renameInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  renameInputLabel: {
    width: 84,
    fontSize: 13,
    color: c.textLabel,
  },
  renameInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: c.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: c.inputText,
  },
  renameModalButtons: {
    marginTop: 8,
  },
  shareModalCloseButton: {
    backgroundColor: c.neutralButton,
  },
  shareModalCloseText: {
    color: c.textSecondary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  liveBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: c.danger,
    borderRadius: 6,
  },
  liveBadgeInactive: {
    backgroundColor: c.secondary,
  },
  liveBadgeText: {
    color: c.onFilled,
    fontWeight: 'bold',
    fontSize: 14,
  },
  liveBanner: {
    backgroundColor: c.onBackgroundTint,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.onBackgroundBorder,
    padding: 12,
    marginBottom: 16,
  },
  liveBannerTitle: {
    color: c.onBackground,
    fontSize: 15,
    fontWeight: 'bold',
  },
  liveBannerText: {
    color: c.onBackgroundMuted,
    fontSize: 12,
    marginTop: 4,
  },
  liveBannerError: {
    color: c.onBackgroundWarning,
    fontSize: 12,
    marginTop: 4,
  },
  liveBannerButton: {
    backgroundColor: c.success,
    borderRadius: 6,
    padding: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  liveBannerButtonDisabled: {
    backgroundColor: c.secondary,
  },
  liveBannerButtonText: {
    color: c.onFilled,
    fontWeight: 'bold',
    fontSize: 14,
  },
  liveCodeText: {
    fontSize: 36,
    fontWeight: 'bold',
    letterSpacing: 6,
    color: c.textHeading,
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
  },
  liveExpiresText: {
    fontSize: 12,
    color: c.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  // ---- 共有モード（黄色背景）用 ----
  liveModeText: {
    color: c.onLiveBackground,
  },
  liveModeSubText: {
    color: c.onLiveBackgroundMuted,
  },
  backButtonLive: {
    backgroundColor: c.onLiveBackgroundButton,
  },
  liveBannerLive: {
    backgroundColor: c.liveBanner,
    borderColor: c.liveBannerBorder,
    borderWidth: 2,
  },
  liveBannerErrorLive: {
    color: c.liveBannerError,
  },
  // ---- リアルタイム共有の開始ボタン ----
  liveStartButton: {
    backgroundColor: c.liveStartButton,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  chipCard: {
    // チップ移動エリアはクリーム色で他の入力エリアと区別する（Issue #60: 少し濃くした）
    backgroundColor: c.chipSurface,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingIndicator: {
    marginRight: 8,
  },
  liveBannerLoadingRow: {
    justifyContent: 'flex-start',
    marginTop: 4,
  },
  liveBannerLoadingText: {
    marginTop: 0,
  },
  liveConnectingCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  liveConnectingText: {
    color: c.onBackground,
    fontSize: 14,
    marginTop: 12,
  },
  liveStartButtonDisabled: {
    opacity: 0.6,
  },
  liveStartButtonText: {
    color: c.onLiveStartButton,
    fontSize: 16,
    fontWeight: 'bold',
  },
  liveStartButtonSubText: {
    color: c.onLiveStartButtonMuted,
    fontSize: 12,
    marginTop: 4,
  },
  scrollTopButton: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    zIndex: 10,
  },
  scrollTopTouchable: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: c.floatingButton,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  scrollTopIcon: {
    color: c.onFilled,
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: -2,
  },
}));
