import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  formatProgressPercent,
  getStageIndex,
  getStageProgressPercent,
  MANUFACTURING_STAGES,
  STAGE_ICONS,
} from '../constants/tracking';
import { Colors, Radii } from '../theme/colors';

export function StageStepper({ currentStage }: { currentStage?: string | null }) {
  const activeIdx = getStageIndex(currentStage);
  const progressPct = getStageProgressPercent(currentStage);

  return (
    <View style={styles.wrap}>
      <View style={styles.progressHeader}>
        <Text style={styles.progressTitle}>
          {STAGE_ICONS[MANUFACTURING_STAGES[activeIdx]]} {MANUFACTURING_STAGES[activeIdx]}
        </Text>
        <Text style={styles.progressPct}>{formatProgressPercent(currentStage)}</Text>
      </View>

      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${progressPct}%` }]} />
      </View>

      <View style={styles.stepsList}>
        {MANUFACTURING_STAGES.map((stage, idx) => {
          const isCompleted = idx < activeIdx || (activeIdx === MANUFACTURING_STAGES.length - 1 && idx === activeIdx);
          const isCurrent = idx === activeIdx && !isCompleted;

          return (
            <View key={stage} style={styles.stepRow}>
              <View style={styles.stepIndicatorCol}>
                <View
                  style={[
                    styles.dot,
                    isCompleted && styles.dotCompleted,
                    isCurrent && styles.dotCurrent,
                  ]}
                >
                  <Text style={styles.dotText}>
                    {isCompleted ? '✓' : String(idx + 1)}
                  </Text>
                </View>
                {idx < MANUFACTURING_STAGES.length - 1 ? (
                  <View
                    style={[
                      styles.line,
                      idx < activeIdx && styles.lineCompleted,
                    ]}
                  />
                ) : null}
              </View>
              <View style={styles.stepContent}>
                <Text
                  style={[
                    styles.stepLabel,
                    (isCompleted || isCurrent) && styles.stepLabelActive,
                  ]}
                >
                  {STAGE_ICONS[stage]} {stage}
                </Text>
                <Text style={styles.stepStatus}>
                  {isCompleted ? 'Completed' : isCurrent ? 'In Progress' : 'Pending'}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.navy,
  },
  progressPct: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.primary,
  },
  barTrack: {
    height: 8,
    backgroundColor: Colors.slate200,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radii.full,
  },
  stepsList: {
    marginTop: 6,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepIndicatorCol: {
    alignItems: 'center',
    width: 24,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.slate200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: {
    backgroundColor: Colors.success,
  },
  dotCurrent: {
    backgroundColor: Colors.primary,
  },
  dotText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  line: {
    width: 2,
    height: 20,
    backgroundColor: Colors.slate200,
  },
  lineCompleted: {
    backgroundColor: Colors.success,
  },
  stepContent: {
    flex: 1,
    paddingBottom: 12,
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.slate500,
  },
  stepLabelActive: {
    color: Colors.navy,
    fontWeight: '700',
  },
  stepStatus: {
    fontSize: 11,
    color: Colors.slate400,
  },
});
