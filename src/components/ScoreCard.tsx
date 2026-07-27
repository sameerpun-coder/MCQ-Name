import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface ScoreCardProps {
  scoreInfo: {
    user_score?: number;
    total_score?: number;
    correct?: number;
    incorrect?: number;
    skipped?: number;
    rank?: number | string;
    total_students?: number | string;
    end_datetime?: string;
  };
  totalQuestions?: number;
  isDarkMode?: boolean;
}

export const ScoreCard = React.memo<ScoreCardProps>(({ scoreInfo, totalQuestions, isDarkMode = true }) => {
  const userScore = Math.max(0, scoreInfo?.user_score ?? 0);
  const totalScore = scoreInfo?.total_score ?? 200;
  const correct = scoreInfo?.correct ?? 0;
  const incorrect = scoreInfo?.incorrect ?? 0;
  const skipped = scoreInfo?.skipped ?? 0;
  const rank = scoreInfo?.rank;
  const totalStudents = scoreInfo?.total_students;
  const dateStr = scoreInfo?.end_datetime ? String(scoreInfo.end_datetime).slice(0, 10) : '';

  const pct = totalScore > 0 ? ((userScore / totalScore) * 100).toFixed(1) : '0.0';
  const pctNum = parseFloat(pct);

  const scoreColor =
    pctNum >= 75 ? '#16a34a' : pctNum >= 50 ? '#2563eb' : pctNum >= 35 ? '#d97706' : '#dc2626';

  const containerBg = isDarkMode ? '#111827' : '#ffffff';
  const containerBorder = isDarkMode ? '#1f2937' : '#e2e8f0';
  const textColor = isDarkMode ? '#ffffff' : '#0f172a';
  const subtextColor = isDarkMode ? '#6b7280' : '#64748b';

  return (
    <View style={[styles.cardContainer, { backgroundColor: containerBg, borderColor: containerBorder }]}>
      {/* Top Banner */}
      <View style={[styles.bannerRow, { borderBottomColor: containerBorder }]}>
        <View>
          <Text style={styles.bannerSubtitle}>COMPLETE PERFORMANCE REPORT</Text>
          {dateStr ? <Text style={[styles.dateText, { color: subtextColor }]}>Completed on {dateStr}</Text> : null}
        </View>
        {rank ? (
          <View
            style={[
              styles.rankContainer,
              {
                backgroundColor: isDarkMode ? '#1e1b4b' : '#eef2ff',
                borderColor: isDarkMode ? '#4338ca' : '#c7d2fe',
              },
            ]}
          >
            <Text style={styles.trophyIcon}>🏆</Text>
            <View>
              <Text style={[styles.rankLabel, { color: isDarkMode ? '#818cf8' : '#4f46e5' }]}>RANK</Text>
              <Text style={[styles.rankValue, { color: isDarkMode ? '#ffffff' : '#1e1b4b' }]}>
                #{rank}{' '}
                <Text style={[styles.totalStudentsText, { color: subtextColor }]}>
                  / {totalStudents || '?'}
                </Text>
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* Main Score Display */}
      <View style={styles.mainScoreRow}>
        <View style={styles.scoreTextGroup}>
          <Text style={[styles.scoreNumber, { color: textColor }]}>
            {Math.round(userScore)}{' '}
            <Text style={[styles.scoreDenominator, { color: subtextColor }]}>/ {Math.round(totalScore)}</Text>
          </Text>
          <Text style={[styles.pctBadgeText, { color: scoreColor }]}>{pct}% Achieved Score</Text>
        </View>

        {/* Progress Meter */}
        <View style={[styles.progressTrack, { backgroundColor: isDarkMode ? '#1f2937' : '#f1f5f9' }]}>
          <View
            style={[
              styles.progressBar,
              { width: `${Math.min(100, Math.max(0, pctNum))}%`, backgroundColor: scoreColor },
            ]}
          />
        </View>
      </View>

      {/* 3-Grid Detailed Breakdown */}
      <View style={styles.gridContainer}>
        <View
          style={[
            styles.gridBox,
            {
              backgroundColor: isDarkMode ? '#064e3b40' : '#f0fdf4',
              borderColor: isDarkMode ? '#05966960' : '#bbf7d0',
            },
          ]}
        >
          <Text style={[styles.gridVal, { color: isDarkMode ? '#34d399' : '#16a34a' }]}>{correct}</Text>
          <Text style={[styles.gridLbl, { color: isDarkMode ? '#9ca3af' : '#15803d' }]}>CORRECT</Text>
        </View>

        <View
          style={[
            styles.gridBox,
            {
              backgroundColor: isDarkMode ? '#7f1d1d40' : '#fef2f2',
              borderColor: isDarkMode ? '#dc262660' : '#fecaca',
            },
          ]}
        >
          <Text style={[styles.gridVal, { color: isDarkMode ? '#f87171' : '#dc2626' }]}>{incorrect}</Text>
          <Text style={[styles.gridLbl, { color: isDarkMode ? '#9ca3af' : '#b91c1c' }]}>WRONG</Text>
        </View>

        <View
          style={[
            styles.gridBox,
            {
              backgroundColor: isDarkMode ? '#78350f40' : '#fffbe5',
              borderColor: isDarkMode ? '#d9770660' : '#fef3c7',
            },
          ]}
        >
          <Text style={[styles.gridVal, { color: isDarkMode ? '#fbbf24' : '#d97706' }]}>{skipped}</Text>
          <Text style={[styles.gridLbl, { color: isDarkMode ? '#9ca3af' : '#b45309' }]}>SKIPPED</Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 20,
    padding: 20,
    marginVertical: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  bannerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  bannerSubtitle: {
    color: '#d97706',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  dateText: {
    fontSize: 11,
    marginTop: 2,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  trophyIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  rankLabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  rankValue: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  totalStudentsText: {
    fontSize: 10,
    fontWeight: 'normal',
  },
  mainScoreRow: {
    marginBottom: 18,
  },
  scoreTextGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  scoreNumber: {
    fontSize: 36,
    fontWeight: '900',
  },
  scoreDenominator: {
    fontSize: 22,
    fontWeight: '600',
  },
  pctBadgeText: {
    fontSize: 14,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  gridContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  gridBox: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  gridVal: {
    fontSize: 22,
    fontWeight: '900',
  },
  gridLbl: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 2,
  },
});
