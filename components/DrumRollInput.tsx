import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { makeStyles } from '../theme';

interface DrumRollInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export default function DrumRollInput({
  label,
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
          <TouchableOpacity
            style={styles.button}
            onPress={() => handleChange(10)}
          >
            <Text style={styles.buttonText}>+10</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            onPress={() => handleChange(1)}
          >
            <Text style={styles.buttonText}>+1</Text>
          </TouchableOpacity>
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
          <TouchableOpacity
            style={styles.button}
            onPress={() => handleChange(-10)}
          >
            <Text style={styles.buttonText}>-10</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            onPress={() => handleChange(-1)}
          >
            <Text style={styles.buttonText}>-1</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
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
  },
  positive: {
    color: c.scorePositive,
  },
  negative: {
    color: c.scoreNegative,
  },
}));
