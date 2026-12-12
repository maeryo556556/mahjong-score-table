import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { makeStyles } from '../theme';

interface DrumRollInputProps {
  label: string;
  /** 読み上げラベルで使う入力値の名前（例: ポイント、チップ） */
  valueName: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export default function DrumRollInput({
  label,
  valueName,
  value,
  onChange,
  min = -200,
  max = 200,
}: DrumRollInputProps) {
  const styles = useStyles();
  const handleChange = (delta: number) => {
    const newValue = Math.max(min, Math.min(max, value + delta));
    onChange(newValue);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.drumRoll}>
        <View style={styles.row}>
          <StepButton player={label} valueName={valueName} delta={10} onPress={handleChange} />
          <StepButton player={label} valueName={valueName} delta={1} onPress={handleChange} />
        </View>
        <View style={styles.display}>
          <Text style={[
            styles.displayText,
            value > 0 ? styles.positive : value < 0 ? styles.negative : null,
          ]}>
            {value > 0 ? '+' : ''}{value}
          </Text>
        </View>
        <View style={styles.row}>
          <StepButton player={label} valueName={valueName} delta={-10} onPress={handleChange} />
          <StepButton player={label} valueName={valueName} delta={-1} onPress={handleChange} />
        </View>
      </View>
    </View>
  );
}

// ボタンの見た目は高さ約28ptのまま、上下の hitSlop でタップ領域を44pt以上にする（Issue #121）。
// 左右は隣のボタンとの間隔が4ptしかないため広げない（幅は十分にある）
const STEP_BUTTON_HIT_SLOP = { top: 8, bottom: 8 };

function StepButton({ player, valueName, delta, onPress }: {
  player: string;
  valueName: string;
  delta: number;
  onPress: (delta: number) => void;
}) {
  const styles = useStyles();
  const text = `${delta > 0 ? '+' : ''}${delta}`;
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => onPress(delta)}
      hitSlop={STEP_BUTTON_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={`${player}の${valueName}を${Math.abs(delta)}${delta > 0 ? '増やす' : '減らす'}`}
    >
      <Text style={styles.buttonText}>{text}</Text>
    </TouchableOpacity>
  );
}

const useStyles = makeStyles(c => ({
  container: {
    width: '48%',
    marginBottom: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: c.text,
    marginBottom: 6,
  },
  drumRoll: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  button: {
    flex: 1,
    backgroundColor: c.surfaceControl,
    borderWidth: 1,
    borderColor: c.borderStrong,
    borderRadius: 4,
    paddingVertical: 6,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: c.controlText,
  },
  display: {
    borderWidth: 2,
    borderColor: c.accentLine,
    borderRadius: 6,
    backgroundColor: c.surface,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  displayText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: c.textHeading,
    fontVariant: ['tabular-nums'],
  },
  positive: {
    color: c.scorePositive,
  },
  negative: {
    color: c.scoreNegative,
  },
}));
