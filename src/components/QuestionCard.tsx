import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QuestionQA } from '../services/api';

interface QuestionCardProps {
  qa: QuestionQA;
  isDarkMode?: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const QuestionCard = React.memo<QuestionCardProps>(({ qa, isDarkMode = true }) => {
  const { number, question, options, user_answer, feedback, status } = qa;
  const [showFeedback, setShowFeedback] = useState(true);

  const isCorrect = status === 'Correct';
  const isIncorrect = status === 'Incorrect';

  const cardBg = isDarkMode ? '#0b1120' : '#ffffff';
  const cardBorder = isDarkMode ? '#1e293b' : '#e2e8f0';
  const questionTextClr = isDarkMode ? '#f9fafb' : '#0f172a';

  const badgeBg = isCorrect
    ? isDarkMode ? '#064e3b' : '#dcfce7'
    : isIncorrect
    ? isDarkMode ? '#7f1d1d' : '#fee2e2'
    : isDarkMode ? '#78350f' : '#fef3c7';

  const badgeBorder = isCorrect
    ? isDarkMode ? '#059669' : '#86efac'
    : isIncorrect
    ? isDarkMode ? '#dc2626' : '#fca5a5'
    : isDarkMode ? '#d97706' : '#fde68a';

  const badgeTextClr = isCorrect
    ? isDarkMode ? '#34d399' : '#15803d'
    : isIncorrect
    ? isDarkMode ? '#f87171' : '#b91c1c'
    : isDarkMode ? '#fbbf24' : '#b45309';

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
      {/* Question Header */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.numberChip,
            {
              backgroundColor: isDarkMode ? '#d9770620' : '#fef3c7',
              borderColor: isDarkMode ? '#d9770640' : '#fde68a',
            },
          ]}
        >
          <Text style={[styles.numberText, { color: isDarkMode ? '#fbbf24' : '#b45309' }]}>Q{number}</Text>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
          <Text style={[styles.statusText, { color: badgeTextClr }]}>
            {isCorrect ? '✓ CORRECT' : isIncorrect ? '✗ INCORRECT' : '⚡ SKIPPED'}
          </Text>
        </View>
      </View>

      {/* Question Statement */}
      <Text style={[styles.questionStatement, { color: questionTextClr }]}>{question}</Text>

      {/* Option Cards */}
      <View style={styles.optionsGroup}>
        {options.map((opt, idx) => {
          const optIsCorrect = opt.is_correct;
          const optIsUserChosen = user_answer === opt.text;

          let bg = isDarkMode ? '#131b2e' : '#f8fafc';
          let border = isDarkMode ? '#1f2937' : '#e2e8f0';
          let letterBg = isDarkMode ? '#1f2937' : '#cbd5e1';
          let letterCharClr = isDarkMode ? '#ffffff' : '#334155';
          let textClr = isDarkMode ? '#d1d5db' : '#334155';
          let tagText = '';
          let tagColor = '#9ca3af';

          if (optIsCorrect && optIsUserChosen) {
            bg = isDarkMode ? '#064e3b70' : '#dcfce7';
            border = isDarkMode ? '#059669' : '#4ade80';
            letterBg = isDarkMode ? '#059669' : '#16a34a';
            letterCharClr = '#ffffff';
            textClr = isDarkMode ? '#ecfdf5' : '#14532d';
            tagText = '✓ Correct Answer (Your Pick)';
            tagColor = isDarkMode ? '#34d399' : '#15803d';
          } else if (optIsCorrect) {
            bg = isDarkMode ? '#064e3b40' : '#f0fdf4';
            border = isDarkMode ? '#05966980' : '#86efac';
            letterBg = isDarkMode ? '#05966950' : '#4ade80';
            letterCharClr = isDarkMode ? '#ffffff' : '#14532d';
            textClr = isDarkMode ? '#a7f3d0' : '#166534';
            tagText = '✓ Correct Answer';
            tagColor = isDarkMode ? '#34d399' : '#15803d';
          } else if (optIsUserChosen) {
            bg = isDarkMode ? '#7f1d1d50' : '#fef2f2';
            border = isDarkMode ? '#dc2626' : '#fca5a5';
            letterBg = isDarkMode ? '#dc2626' : '#dc2626';
            letterCharClr = '#ffffff';
            textClr = isDarkMode ? '#fef2f2' : '#7f1d1d';
            tagText = '✗ Your Answer (Incorrect)';
            tagColor = isDarkMode ? '#f87171' : '#b91c1c';
          }

          return (
            <View key={idx} style={[styles.optionCard, { backgroundColor: bg, borderColor: border }]}>
              <View style={[styles.letterBadge, { backgroundColor: letterBg }]}>
                <Text style={[styles.letterChar, { color: letterCharClr }]}>{LETTERS[idx] || `${idx + 1}`}</Text>
              </View>
              <View style={styles.optionTextContainer}>
                <Text style={[styles.optionBodyText, { color: textClr }]}>{opt.text}</Text>
                {tagText ? <Text style={[styles.optionTag, { color: tagColor }]}>{tagText}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>

      {/* Explanation Section */}
      {feedback ? (
        <View
          style={[
            styles.explanationSection,
            {
              backgroundColor: isDarkMode ? '#1e1b4b40' : '#eef2ff',
              borderColor: isDarkMode ? '#4338ca50' : '#c7d2fe',
            },
          ]}
        >
          <Pressable style={styles.explanationHeader} onPress={() => setShowFeedback((prev) => !prev)}>
            <Text style={[styles.explanationTitle, { color: isDarkMode ? '#a5b4fc' : '#4338ca' }]}>
              💡 Explanation & Notes
            </Text>
            <Text style={[styles.explanationToggle, { color: isDarkMode ? '#818cf8' : '#4f46e5' }]}>
              {showFeedback ? 'Hide ▲' : 'Show ▼'}
            </Text>
          </Pressable>
          {showFeedback ? (
            <Text style={[styles.explanationBody, { color: isDarkMode ? '#c7d2fe' : '#312e81' }]}>
              {feedback}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  numberChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  numberText: {
    fontSize: 13,
    fontWeight: '900',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  questionStatement: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: 14,
  },
  optionsGroup: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  letterBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  letterChar: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionBodyText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
  },
  optionTag: {
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 3,
  },
  explanationSection: {
    marginTop: 14,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  explanationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  explanationTitle: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  explanationToggle: {
    fontSize: 11,
    fontWeight: '600',
  },
  explanationBody: {
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 8,
  },
});
