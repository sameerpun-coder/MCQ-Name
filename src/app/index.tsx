import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuestionCard } from '../components/QuestionCard';
import { ScoreCard } from '../components/ScoreCard';
import { Attempt, Exam, QuestionQA } from '../services/api';
import { exportReportToPDF } from '../services/pdfExporter';
import { TabType, useAppStore } from '../store/useAppStore';

export default function HomeScreen() {
  const {
    isDarkMode,
    toggleTheme,
    activeTab,
    setActiveTab,
    userName,
    isLoggedIn,
    isAuthenticating,
    authError,
    loginUser,
    exams,
    examSearchQuery,
    setExamSearchQuery,
    isLoadingExams,
    selectedExam,
    selectExam,
    attempts,
    isLoadingAttempts,
    selectedAttempt,
    selectAttempt,
    qaList,
    scoreInfo,
    isLoadingQA,
    filter,
    setFilter,
    questionSearchQuery,
    setQuestionSearchQuery,
    logout,
  } = useAppStore();

  const [usernameInput, setUsernameInput] = useState('9743900114');
  const [passwordInput, setPasswordInput] = useState('SameerPun123');
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  // Practice mode state for Home tab
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [userPracticeAnswer, setUserPracticeAnswer] = useState<string | null>(null);

  // Dynamic theme colors
  const bgClr = isDarkMode ? '#070b14' : '#f8fafc';
  const cardBg = isDarkMode ? '#0f172a' : '#ffffff';
  const cardBorder = isDarkMode ? '#1e293b' : '#e2e8f0';
  const textClr = isDarkMode ? '#ffffff' : '#0f172a';
  const subtextClr = isDarkMode ? '#6b7280' : '#64748b';
  const inputBg = isDarkMode ? '#1e293b' : '#f1f5f9';
  const inputBorder = isDarkMode ? '#334155' : '#cbd5e1';
  const brandClr = isDarkMode ? '#f59e0b' : '#d97706';

  // Auto authenticate on mount
  useEffect(() => {
    if (!isLoggedIn) {
      loginUser(usernameInput, passwordInput);
    }
  }, []);

  // Filtered exams list
  const filteredExams = useMemo(() => {
    if (!examSearchQuery.trim()) return exams;
    const q = examSearchQuery.toLowerCase();
    return exams.filter((e) => (e.name || '').toLowerCase().includes(q));
  }, [exams, examSearchQuery]);

  // Incorrect questions for Home practice mode
  const incorrectQuestions = useMemo(() => {
    return qaList.filter((q) => q.status === 'Incorrect');
  }, [qaList]);

  // Filtered & searched QA list for Results view
  const { filteredQA, counts } = useMemo(() => {
    let all = qaList;
    const totalCount = all.length;
    const correctCount = all.filter((q) => q.status === 'Correct').length;
    const wrongCount = all.filter((q) => q.status === 'Incorrect').length;
    const skippedCount = all.filter((q) => q.status === 'Skipped').length;

    let result = all;
    if (filter === 'CORRECT') result = result.filter((q) => q.status === 'Correct');
    if (filter === 'INCORRECT') result = result.filter((q) => q.status === 'Incorrect');
    if (filter === 'SKIPPED') result = result.filter((q) => q.status === 'Skipped');

    if (questionSearchQuery.trim()) {
      const sq = questionSearchQuery.toLowerCase();
      result = result.filter((q) => q.question.toLowerCase().includes(sq));
    }

    return {
      filteredQA: result,
      counts: {
        all: totalCount,
        correct: correctCount,
        wrong: wrongCount,
        skipped: skippedCount,
      },
    };
  }, [qaList, filter, questionSearchQuery]);

  // PDF Export Trigger Handler
  const handleExportPDF = async (exportType: 'CURRENT' | 'ALL' | 'CORRECT' | 'INCORRECT' | 'SKIPPED') => {
    setIsExportingPDF(true);
    try {
      let listToExport = qaList;
      let title = 'ALL QUESTIONS REPORT';

      if (exportType === 'CURRENT') {
        listToExport = filteredQA;
        title =
          filter === 'CORRECT'
            ? 'CORRECT QUESTIONS REPORT'
            : filter === 'INCORRECT'
            ? 'INCORRECT QUESTIONS REPORT'
            : filter === 'SKIPPED'
            ? 'SKIPPED QUESTIONS REPORT'
            : 'FULL TEST REPORT';
      } else if (exportType === 'CORRECT') {
        listToExport = qaList.filter((q) => q.status === 'Correct');
        title = 'CORRECT QUESTIONS REPORT';
      } else if (exportType === 'INCORRECT') {
        listToExport = qaList.filter((q) => q.status === 'Incorrect');
        title = 'INCORRECT QUESTIONS REPORT';
      } else if (exportType === 'SKIPPED') {
        listToExport = qaList.filter((q) => q.status === 'Skipped');
        title = 'SKIPPED QUESTIONS REPORT';
      }

      await exportReportToPDF({
        examName: selectedExam?.name || 'NAME Exam Report',
        userName: userName || 'Student',
        scoreInfo: scoreInfo || {},
        qaList: listToExport,
        filterTitle: title,
      });
    } catch (err: any) {
      console.error('[PDF Export Error]', err);
    } finally {
      setIsExportingPDF(false);
      setShowExportModal(false);
    }
  };

  const renderQuestionItem = useCallback(
    ({ item }: { item: QuestionQA }) => <QuestionCard qa={item} isDarkMode={isDarkMode} />,
    [isDarkMode]
  );

  const keyExtractor = useCallback((item: QuestionQA, index: number) => `qa-${item.number}-${index}`, []);

  // Bottom Navigation Bar Component
  const renderBottomTabBar = () => (
    <View style={[styles.bottomTabBar, { backgroundColor: cardBg, borderTopColor: cardBorder }]}>
      <Pressable
        style={[styles.tabItem, activeTab === 'HOME' && styles.tabItemActive]}
        onPress={() => setActiveTab('HOME')}
      >
        <Text style={styles.tabIcon}>🏠</Text>
        <Text
          style={[
            styles.tabLabel,
            { color: subtextClr },
            activeTab === 'HOME' && { color: brandClr, fontWeight: 'bold' },
          ]}
        >
          Home / Test
        </Text>
      </Pressable>

      <Pressable
        style={[styles.tabItem, activeTab === 'RESULTS' && styles.tabItemActive]}
        onPress={() => setActiveTab('RESULTS')}
      >
        <Text style={styles.tabIcon}>📊</Text>
        <Text
          style={[
            styles.tabLabel,
            { color: subtextClr },
            activeTab === 'RESULTS' && { color: brandClr, fontWeight: 'bold' },
          ]}
        >
          Results
        </Text>
      </Pressable>

      <Pressable
        style={[styles.tabItem, activeTab === 'SETTINGS' && styles.tabItemActive]}
        onPress={() => setActiveTab('SETTINGS')}
      >
        <Text style={styles.tabIcon}>⚙️</Text>
        <Text
          style={[
            styles.tabLabel,
            { color: subtextClr },
            activeTab === 'SETTINGS' && { color: brandClr, fontWeight: 'bold' },
          ]}
        >
          Settings
        </Text>
      </Pressable>
    </View>
  );

  // PDF Export Selection Modal Component
  const renderExportModal = () => (
    <Modal
      visible={showExportModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowExportModal(false)}
    >
      <Pressable style={styles.modalOverlay} onPress={() => setShowExportModal(false)}>
        <Pressable
          style={[styles.modalContent, { backgroundColor: cardBg, borderColor: cardBorder }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: textClr }]}>📄 Export PDF Report</Text>
            <Pressable onPress={() => setShowExportModal(false)} style={styles.modalCloseBtn}>
              <Text style={[styles.modalCloseText, { color: subtextClr }]}>✕</Text>
            </Pressable>
          </View>

          <Text style={[styles.modalDesc, { color: subtextClr }]}>
            Select which section of the test report you want to export as a formatted PDF:
          </Text>

          {isExportingPDF ? (
            <View style={styles.exportingContainer}>
              <ActivityIndicator size="large" color={brandClr} />
              <Text style={[styles.exportingText, { color: textClr }]}>Generating PDF Document...</Text>
            </View>
          ) : (
            <View style={styles.exportOptionsList}>
              <Pressable
                style={[styles.exportOptionCard, { backgroundColor: inputBg, borderColor: inputBorder }]}
                onPress={() => handleExportPDF('ALL')}
              >
                <Text style={styles.exportOptionIcon}>📚</Text>
                <View style={styles.exportOptionTextGroup}>
                  <Text style={[styles.exportOptionTitle, { color: textClr }]}>All Questions ({counts.all})</Text>
                  <Text style={[styles.exportOptionSub, { color: subtextClr }]}>Export full exam report with all questions</Text>
                </View>
              </Pressable>

              <Pressable
                style={[styles.exportOptionCard, { backgroundColor: isDarkMode ? '#7f1d1d30' : '#fef2f2', borderColor: isDarkMode ? '#dc262660' : '#fca5a5' }]}
                onPress={() => handleExportPDF('INCORRECT')}
              >
                <Text style={styles.exportOptionIcon}>✗</Text>
                <View style={styles.exportOptionTextGroup}>
                  <Text style={[styles.exportOptionTitle, { color: isDarkMode ? '#f87171' : '#dc2626' }]}>
                    Incorrect Questions ({counts.wrong})
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: subtextClr }]}>Export wrong answers for revision</Text>
                </View>
              </Pressable>

              <Pressable
                style={[styles.exportOptionCard, { backgroundColor: isDarkMode ? '#064e3b30' : '#f0fdf4', borderColor: isDarkMode ? '#05966960' : '#bbf7d0' }]}
                onPress={() => handleExportPDF('CORRECT')}
              >
                <Text style={styles.exportOptionIcon}>✓</Text>
                <View style={styles.exportOptionTextGroup}>
                  <Text style={[styles.exportOptionTitle, { color: isDarkMode ? '#34d399' : '#16a34a' }]}>
                    Correct Questions ({counts.correct})
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: subtextClr }]}>Export correct answers report</Text>
                </View>
              </Pressable>

              <Pressable
                style={[styles.exportOptionCard, { backgroundColor: isDarkMode ? '#78350f30' : '#fffbe5', borderColor: isDarkMode ? '#d9770660' : '#fef3c7' }]}
                onPress={() => handleExportPDF('SKIPPED')}
              >
                <Text style={styles.exportOptionIcon}>⚡</Text>
                <View style={styles.exportOptionTextGroup}>
                  <Text style={[styles.exportOptionTitle, { color: isDarkMode ? '#fbbf24' : '#d97706' }]}>
                    Skipped Questions ({counts.skipped})
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: subtextClr }]}>Export unattempted questions report</Text>
                </View>
              </Pressable>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );

  // AUTH SCREEN
  if (!isLoggedIn) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bgClr }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={styles.centerContainer}>
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor: isDarkMode ? '#1e1b4b' : '#eef2ff',
                borderColor: isDarkMode ? '#4338ca' : '#c7d2fe',
              },
            ]}
          >
            <Text style={[styles.badgePillText, { color: isDarkMode ? '#818cf8' : '#4f46e5' }]}>
              🔒 SELF-HOSTED CLIENT • DIRECT API
            </Text>
          </View>
          <Text style={[styles.brandTitle, { color: brandClr }]}>NAME EXAM BOT</Text>
          <Text style={[styles.brandSubtitle, { color: subtextClr }]}>
            Direct connection to name.smarten.com.np
          </Text>

          <View style={[styles.loginForm, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Text style={[styles.inputLabel, { color: subtextClr }]}>USERNAME / MOBILE</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, borderColor: inputBorder, color: textClr }]}
              value={usernameInput}
              onChangeText={setUsernameInput}
              placeholder="Username"
              placeholderTextColor={subtextClr}
              autoCapitalize="none"
            />

            <Text style={[styles.inputLabel, { color: subtextClr }]}>PASSWORD</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, borderColor: inputBorder, color: textClr }]}
              value={passwordInput}
              onChangeText={setPasswordInput}
              placeholder="Password"
              placeholderTextColor={subtextClr}
              secureTextEntry
            />

            {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

            <Pressable
              style={styles.primaryButton}
              disabled={isAuthenticating}
              onPress={() => loginUser(usernameInput, passwordInput)}
            >
              {isAuthenticating ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryButtonText}>Authenticate Client →</Text>
              )}
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // 1. HOME / TEST TAB: INCORRECT QUESTION PRACTICE MODE
  if (activeTab === 'HOME') {
    const curQ = incorrectQuestions[practiceIdx] || null;

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bgClr }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={[styles.topHeader, { borderBottomColor: cardBorder }]}>
          <View>
            <Text style={[styles.headerBrand, { color: brandClr }]}>PRACTICE HUB</Text>
            <Text style={[styles.userBadgeText, { color: subtextClr }]}>Master Incorrect Answers</Text>
          </View>

          <Pressable style={[styles.iconHeaderBtn, { backgroundColor: inputBg }]} onPress={toggleTheme}>
            <Text style={styles.iconBtnText}>{isDarkMode ? '🌙' : '☀️'}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.listContent}>
          {/* Header Banner */}
          <View
            style={[
              styles.practiceBanner,
              {
                backgroundColor: isDarkMode ? '#7f1d1d30' : '#fef2f2',
                borderColor: isDarkMode ? '#dc262660' : '#fca5a5',
              },
            ]}
          >
            <Text style={[styles.practiceBannerTitle, { color: isDarkMode ? '#f87171' : '#dc2626' }]}>
              🎯 Incorrect Answer Practice
            </Text>
            <Text style={[styles.practiceBannerSub, { color: subtextClr }]}>
              Review and retry all questions you answered incorrectly in your previous exam reports.
            </Text>
          </View>

          {incorrectQuestions.length === 0 ? (
            <View style={styles.emptyPracticeBox}>
              <Text style={styles.emptyPracticeIcon}>🎉</Text>
              <Text style={[styles.emptyPracticeTitle, { color: textClr }]}>No Incorrect Questions Loaded</Text>
              <Text style={[styles.noDataText, { color: subtextClr }]}>
                Select an exam attempt under the <Text style={{ fontWeight: 'bold' }}>Results tab</Text> first to load questions into practice mode!
              </Text>
              <Pressable style={styles.goToResultsBtn} onPress={() => setActiveTab('RESULTS')}>
                <Text style={styles.goToResultsText}>Go to Results Tab →</Text>
              </Pressable>
            </View>
          ) : (
            <View>
              {/* Practice Quiz Progress Bar */}
              <View style={styles.practiceProgressRow}>
                <Text style={[styles.practiceProgressText, { color: textClr }]}>
                  Question {practiceIdx + 1} of {incorrectQuestions.length}
                </Text>
                <Text style={[styles.practiceTag, { color: brandClr }]}>PRACTICE MODE</Text>
              </View>

              {curQ ? (
                <View style={[styles.practiceCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                  <Text style={[styles.questionStatement, { color: textClr }]}>{curQ.question}</Text>

                  <View style={styles.optionsGroup}>
                    {curQ.options.map((opt, idx) => {
                      const isChosen = userPracticeAnswer === opt.text;
                      const isCorrect = opt.is_correct;

                      let bg = isDarkMode ? '#131b2e' : '#f8fafc';
                      let border = isDarkMode ? '#1f2937' : '#e2e8f0';

                      if (userPracticeAnswer !== null) {
                        if (isCorrect) {
                          bg = isDarkMode ? '#064e3b70' : '#dcfce7';
                          border = isDarkMode ? '#059669' : '#4ade80';
                        } else if (isChosen) {
                          bg = isDarkMode ? '#7f1d1d50' : '#fef2f2';
                          border = isDarkMode ? '#dc2626' : '#fca5a5';
                        }
                      }

                      return (
                        <Pressable
                          key={idx}
                          style={[styles.optionCard, { backgroundColor: bg, borderColor: border }]}
                          onPress={() => setUserPracticeAnswer(opt.text)}
                        >
                          <Text style={[styles.optionBodyText, { color: textClr }]}>{opt.text}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {userPracticeAnswer !== null ? (
                    <View style={styles.practiceFeedbackBox}>
                      <Text style={styles.practiceFeedbackTitle}>
                        {userPracticeAnswer === curQ.correct_answer ? '✓ Excellent! Correct!' : '✗ Not quite correct'}
                      </Text>
                      {curQ.feedback ? <Text style={styles.practiceFeedbackText}>{curQ.feedback}</Text> : null}
                    </View>
                  ) : null}

                  {/* Navigation Next/Prev */}
                  <View style={styles.practiceNavRow}>
                    <Pressable
                      style={[styles.practiceNavBtn, practiceIdx === 0 && styles.btnDisabled]}
                      disabled={practiceIdx === 0}
                      onPress={() => {
                        setPracticeIdx((p) => Math.max(0, p - 1));
                        setUserPracticeAnswer(null);
                      }}
                    >
                      <Text style={styles.practiceNavText}>← Previous</Text>
                    </Pressable>

                    <Pressable
                      style={[styles.practiceNavBtn, practiceIdx === incorrectQuestions.length - 1 && styles.btnDisabled]}
                      disabled={practiceIdx === incorrectQuestions.length - 1}
                      onPress={() => {
                        setPracticeIdx((p) => Math.min(incorrectQuestions.length - 1, p + 1));
                        setUserPracticeAnswer(null);
                      }}
                    >
                      <Text style={styles.practiceNavText}>Next →</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>
        {renderBottomTabBar()}
      </SafeAreaView>
    );
  }

  // 2. SETTINGS TAB
  if (activeTab === 'SETTINGS') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bgClr }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={[styles.topHeader, { borderBottomColor: cardBorder }]}>
          <View>
            <Text style={[styles.headerBrand, { color: brandClr }]}>SETTINGS</Text>
            <Text style={[styles.userBadgeText, { color: subtextClr }]}>Preferences & Account</Text>
          </View>

          <Pressable style={[styles.iconHeaderBtn, { backgroundColor: inputBg }]} onPress={toggleTheme}>
            <Text style={styles.iconBtnText}>{isDarkMode ? '🌙' : '☀️'}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.listContent}>
          {/* Settings Section */}
          <View style={[styles.settingsContainer, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {/* Theme Toggle */}
            <View style={[styles.settingRow, { borderBottomColor: cardBorder }]}>
              <View style={styles.settingTextGroup}>
                <Text style={[styles.settingLabel, { color: textClr }]}>
                  {isDarkMode ? '🌙 Dark Mode' : '☀️ Light Mode'}
                </Text>
                <Text style={[styles.settingDesc, { color: subtextClr }]}>
                  Switch between white and black screen design
                </Text>
              </View>
              <Switch
                value={isDarkMode}
                onValueChange={toggleTheme}
                trackColor={{ false: '#cbd5e1', true: '#d97706' }}
                thumbColor={isDarkMode ? '#fbbf24' : '#ffffff'}
              />
            </View>

            {/* Supabase Database Sync Status (Upcoming) */}
            <View style={[styles.settingRow, { borderBottomColor: cardBorder }]}>
              <View style={styles.settingTextGroup}>
                <Text style={[styles.settingLabel, { color: textClr }]}>⚡ Supabase Cloud Sync</Text>
                <Text style={[styles.settingDesc, { color: subtextClr }]}>
                  Database results syncing (Pending Integration)
                </Text>
              </View>
              <View style={styles.pendingTag}>
                <Text style={styles.pendingTagText}>SOON</Text>
              </View>
            </View>

            {/* Account Info */}
            <View style={[styles.settingRow, { borderBottomColor: cardBorder }]}>
              <View style={styles.settingTextGroup}>
                <Text style={[styles.settingLabel, { color: textClr }]}>👤 Authenticated User</Text>
                <Text style={[styles.settingDesc, { color: subtextClr }]}>{userName || '9743900114'}</Text>
              </View>
              <View style={styles.activeTag}>
                <Text style={styles.activeTagText}>ACTIVE</Text>
              </View>
            </View>

            {/* Architecture Info */}
            <View style={styles.settingRowNoBorder}>
              <View style={styles.settingTextGroup}>
                <Text style={[styles.settingLabel, { color: textClr }]}>🔒 Architecture</Text>
                <Text style={[styles.settingDesc, { color: subtextClr }]}>
                  Self-Client Hosted • Direct Smarten API
                </Text>
              </View>
            </View>
          </View>

          <Pressable style={styles.fullLogoutBtn} onPress={logout}>
            <Text style={styles.modalLogoutText}>Sign Out Account</Text>
          </Pressable>
        </ScrollView>
        {renderBottomTabBar()}
      </SafeAreaView>
    );
  }

  // 3. RESULTS TAB (MAIN EXAM & TEST REPORT BROWSER)
  if (!selectedExam) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bgClr }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={[styles.topHeader, { borderBottomColor: cardBorder }]}>
          <View>
            <Text style={[styles.headerBrand, { color: brandClr }]}>NAME EXAMS</Text>
            <Text style={[styles.userBadgeText, { color: subtextClr }]}>Logged in as: {userName}</Text>
          </View>

          <Pressable style={[styles.iconHeaderBtn, { backgroundColor: inputBg }]} onPress={toggleTheme}>
            <Text style={styles.iconBtnText}>{isDarkMode ? '🌙' : '☀️'}</Text>
          </Pressable>
        </View>

        {/* Exam Search Bar */}
        <View style={styles.searchBarContainer}>
          <TextInput
            style={[styles.searchInput, { backgroundColor: cardBg, borderColor: cardBorder, color: textClr }]}
            value={examSearchQuery}
            onChangeText={setExamSearchQuery}
            placeholder="🔍 Search exam by title..."
            placeholderTextColor={subtextClr}
          />
        </View>

        {isLoadingExams ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={brandClr} />
            <Text style={[styles.loadingText, { color: subtextClr }]}>Fetching available exams...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredExams}
            keyExtractor={(item, index) => `exam-${item.id}-${index}`}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }: { item: Exam }) => (
              <Pressable
                style={[styles.examCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
                onPress={() => selectExam(item)}
              >
                <View style={styles.examCardHeader}>
                  <Text style={[styles.examTitle, { color: textClr }]}>{item.name}</Text>
                  {item.questions ? (
                    <View
                      style={[
                        styles.qCountTag,
                        {
                          backgroundColor: isDarkMode ? '#d9770620' : '#fef3c7',
                        },
                      ]}
                    >
                      <Text style={[styles.qCountText, { color: brandClr }]}>{item.questions} Qs</Text>
                    </View>
                  ) : null}
                </View>
                <View style={[styles.examCardFooter, { borderTopColor: cardBorder }]}>
                  <Text style={[styles.examIdTag, { color: subtextClr }]}>Survey ID #{item.id}</Text>
                  <Text style={styles.viewAttemptsText}>View History →</Text>
                </View>
              </Pressable>
            )}
          />
        )}
        {renderBottomTabBar()}
      </SafeAreaView>
    );
  }

  // ATTEMPT SELECTION LIST
  if (!selectedAttempt) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bgClr }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={[styles.topHeader, { borderBottomColor: cardBorder }]}>
          <Pressable style={[styles.backBtn, { backgroundColor: inputBg }]} onPress={() => useAppStore.setState({ selectedExam: null })}>
            <Text style={[styles.backBtnText, { color: brandClr }]}>← All Exams</Text>
          </Pressable>

          <Pressable style={[styles.iconHeaderBtn, { backgroundColor: inputBg }]} onPress={toggleTheme}>
            <Text style={styles.iconBtnText}>{isDarkMode ? '🌙' : '☀️'}</Text>
          </Pressable>
        </View>

        <View style={styles.sectionTitleBlock}>
          <Text style={[styles.sectionExamTitle, { color: textClr }]}>{selectedExam.name}</Text>
          <Text style={[styles.sectionSubtitle, { color: subtextClr }]}>
            Select a test attempt below to view full report
          </Text>
        </View>

        {isLoadingAttempts ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={brandClr} />
            <Text style={[styles.loadingText, { color: subtextClr }]}>Loading attempt history...</Text>
          </View>
        ) : attempts.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.noDataText, { color: subtextClr }]}>No attempt history found for this exam.</Text>
          </View>
        ) : (
          <FlatList
            data={attempts}
            keyExtractor={(item, index) => `att-${item.id}-${index}`}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }: { item: Attempt }) => {
              const u = item.user_score ?? 0;
              const t = item.total_score ?? 200;
              const dt = (item.end_datetime || '').slice(0, 10);
              const pct = t > 0 ? Math.round((u / t) * 100) : 0;
              return (
                <Pressable
                  style={[styles.attemptCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
                  onPress={() => selectAttempt(item)}
                >
                  <View style={styles.attemptTopRow}>
                    <View>
                      <Text style={[styles.attemptScoreText, { color: textClr }]}>
                        {Math.round(u)} / {Math.round(t)}{' '}
                        <Text style={[styles.attemptPct, { color: isDarkMode ? '#34d399' : '#16a34a' }]}>
                          ({pct}%)
                        </Text>
                      </Text>
                      {dt ? <Text style={[styles.attemptDateText, { color: subtextClr }]}>Attempted on {dt}</Text> : null}
                    </View>
                    {item.rank ? (
                      <View
                        style={[
                          styles.attemptRankBadge,
                          {
                            backgroundColor: isDarkMode ? '#1e1b4b' : '#eef2ff',
                            borderColor: isDarkMode ? '#4338ca' : '#c7d2fe',
                          },
                        ]}
                      >
                        <Text style={[styles.attemptRankText, { color: isDarkMode ? '#818cf8' : '#4f46e5' }]}>
                          Rank #{item.rank}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={[styles.attemptStatsRow, { borderTopColor: cardBorder }]}>
                    <Text style={[styles.statGreenText, { color: isDarkMode ? '#34d399' : '#16a34a' }]}>
                      ✓ Correct: {item.correct ?? 0}
                    </Text>
                    <Text style={[styles.statRedText, { color: isDarkMode ? '#f87171' : '#dc2626' }]}>
                      ✗ Wrong: {item.incorrect ?? 0}
                    </Text>
                    <Text style={[styles.statYellowText, { color: isDarkMode ? '#fbbf24' : '#d97706' }]}>
                      ⚡ Skipped: {item.skipped ?? 0}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
        {renderBottomTabBar()}
      </SafeAreaView>
    );
  }

  // FULL QA TEST REPORT VIEW
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgClr }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      {renderExportModal()}
      <View style={[styles.topHeader, { borderBottomColor: cardBorder }]}>
        <Pressable
          style={[styles.backBtn, { backgroundColor: inputBg }]}
          onPress={() => useAppStore.setState({ selectedAttempt: null })}
        >
          <Text style={[styles.backBtnText, { color: brandClr }]}>← Attempts</Text>
        </Pressable>

        <Text style={[styles.headerExamName, { color: textClr }]} numberOfLines={1}>
          {selectedExam.name}
        </Text>

        <View style={styles.headerRightRow}>
          {/* PDF Export Trigger Button */}
          <Pressable
            style={[styles.pdfExportHeaderBtn, { backgroundColor: '#d97706' }]}
            onPress={() => setShowExportModal(true)}
          >
            <Text style={styles.pdfExportBtnText}>📄 PDF</Text>
          </Pressable>

          <Pressable style={[styles.iconHeaderBtn, { backgroundColor: inputBg }]} onPress={toggleTheme}>
            <Text style={styles.iconBtnText}>{isDarkMode ? '🌙' : '☀️'}</Text>
          </Pressable>
        </View>
      </View>

      {isLoadingQA ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={brandClr} />
          <Text style={[styles.loadingText, { color: subtextClr }]}>
            Generating full test report & questions...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredQA}
          keyExtractor={keyExtractor}
          renderItem={renderQuestionItem}
          initialNumToRender={5}
          maxToRenderPerBatch={5}
          windowSize={5}
          removeClippedSubviews
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              {/* Score Performance Dashboard */}
              {scoreInfo ? (
                <ScoreCard scoreInfo={scoreInfo} totalQuestions={qaList.length} isDarkMode={isDarkMode} />
              ) : null}

              {/* Question Keyword Search */}
              <View style={styles.questionSearchContainer}>
                <TextInput
                  style={[styles.questionSearchInput, { backgroundColor: cardBg, borderColor: cardBorder, color: textClr }]}
                  value={questionSearchQuery}
                  onChangeText={setQuestionSearchQuery}
                  placeholder="🔍 Search questions by keyword..."
                  placeholderTextColor={subtextClr}
                />
              </View>

              {/* Interactive Filter Pills */}
              <View style={styles.filterBarRow}>
                <View style={styles.filterPillsRow}>
                  <Pressable
                    style={[
                      styles.filterPill,
                      { backgroundColor: cardBg, borderColor: cardBorder },
                      filter === 'ALL' && styles.filterPillActive,
                    ]}
                    onPress={() => setFilter('ALL')}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: subtextClr },
                        filter === 'ALL' && styles.filterPillTextActive,
                      ]}
                    >
                      ALL ({counts.all})
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.filterPill,
                      { backgroundColor: cardBg, borderColor: cardBorder },
                      filter === 'CORRECT' && styles.filterPillActiveGreen,
                    ]}
                    onPress={() => setFilter('CORRECT')}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: subtextClr },
                        filter === 'CORRECT' && styles.filterPillTextActive,
                      ]}
                    >
                      ✓ CORRECT ({counts.correct})
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.filterPill,
                      { backgroundColor: cardBg, borderColor: cardBorder },
                      filter === 'INCORRECT' && styles.filterPillActiveRed,
                    ]}
                    onPress={() => setFilter('INCORRECT')}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: subtextClr },
                        filter === 'INCORRECT' && styles.filterPillTextActive,
                      ]}
                    >
                      ✗ WRONG ({counts.wrong})
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.filterPill,
                      { backgroundColor: cardBg, borderColor: cardBorder },
                      filter === 'SKIPPED' && styles.filterPillActiveYellow,
                    ]}
                    onPress={() => setFilter('SKIPPED')}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: subtextClr },
                        filter === 'SKIPPED' && styles.filterPillTextActive,
                      ]}
                    >
                      ⚡ SKIPPED ({counts.skipped})
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyQAContainer}>
              <Text style={[styles.noDataText, { color: subtextClr }]}>
                No questions match the current filter/search.
              </Text>
            </View>
          }
        />
      )}
      {renderBottomTabBar()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  brandSubtitle: {
    fontSize: 13,
    marginBottom: 32,
  },
  loginForm: {
    width: '100%',
    maxWidth: 360,
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 16,
    borderWidth: 1,
  },
  primaryButton: {
    backgroundColor: '#d97706',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    marginBottom: 12,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerBrand: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },
  userBadgeText: {
    fontSize: 11,
    marginTop: 2,
  },
  headerExamName: {
    fontSize: 13,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  headerRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pdfExportHeaderBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pdfExportBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
  },
  iconHeaderBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    fontSize: 15,
  },
  backBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  searchBarContainer: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 4,
  },
  searchInput: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    borderWidth: 1,
  },
  sectionTitleBlock: {
    paddingHorizontal: 18,
    marginTop: 16,
    marginBottom: 10,
  },
  sectionExamTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  sectionSubtitle: {
    fontSize: 12,
    marginTop: 4,
  },
  loadingText: {
    fontSize: 13,
    marginTop: 12,
  },
  noDataText: {
    fontSize: 13,
    textAlign: 'center',
  },
  listContent: {
    padding: 18,
  },
  examCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  examCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  examTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 10,
  },
  qCountTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  qCountText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  examCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  examIdTag: {
    fontSize: 11,
  },
  viewAttemptsText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '700',
  },
  attemptCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  attemptTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  attemptScoreText: {
    fontSize: 18,
    fontWeight: '900',
  },
  attemptPct: {
    fontSize: 14,
    fontWeight: '700',
  },
  attemptDateText: {
    fontSize: 11,
    marginTop: 2,
  },
  attemptRankBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  attemptRankText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  attemptStatsRow: {
    flexDirection: 'row',
    gap: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  statGreenText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statRedText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statYellowText: {
    fontSize: 12,
    fontWeight: '700',
  },
  questionSearchContainer: {
    marginBottom: 12,
  },
  questionSearchInput: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    borderWidth: 1,
  },
  filterBarRow: {
    marginBottom: 16,
  },
  filterPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterPillActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#60a5fa',
  },
  filterPillActiveGreen: {
    backgroundColor: '#059669',
    borderColor: '#34d399',
  },
  filterPillActiveRed: {
    backgroundColor: '#dc2626',
    borderColor: '#f87171',
  },
  filterPillActiveYellow: {
    backgroundColor: '#d97706',
    borderColor: '#fbbf24',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  emptyQAContainer: {
    paddingVertical: 30,
  },

  // Bottom Tab Bar Styles
  bottomTabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabItem: {
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  tabItemActive: {
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
  },
  tabIcon: {
    fontSize: 18,
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 2,
  },

  // Home Practice Styles
  practiceBanner: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  practiceBannerTitle: {
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 4,
  },
  practiceBannerSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  emptyPracticeBox: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyPracticeIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyPracticeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  goToResultsBtn: {
    backgroundColor: '#d97706',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 16,
  },
  goToResultsText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  practiceProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  practiceProgressText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  practiceTag: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  practiceCard: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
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
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
  },
  optionBodyText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
  },
  practiceFeedbackBox: {
    marginTop: 14,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    borderRadius: 12,
    padding: 12,
  },
  practiceFeedbackTitle: {
    color: '#3b82f6',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  practiceFeedbackText: {
    color: '#93c5fd',
    fontSize: 12,
  },
  practiceNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  practiceNavBtn: {
    backgroundColor: '#d97706',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  practiceNavText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  btnDisabled: {
    opacity: 0.4,
  },

  // Settings Screen Styles
  settingsContainer: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  settingRowNoBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  settingTextGroup: {
    flex: 1,
    marginRight: 10,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  settingDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  activeTag: {
    backgroundColor: '#05966920',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#05966950',
  },
  activeTagText: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '900',
  },
  pendingTag: {
    backgroundColor: '#d9770620',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d9770650',
  },
  pendingTagText: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: '900',
  },
  fullLogoutBtn: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },

  // Modal Common Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  modalDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 16,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalCloseText: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  // Export Modal Styles
  exportingContainer: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  exportingText: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 12,
  },
  exportOptionsList: {
    gap: 10,
  },
  exportOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  exportOptionIcon: {
    fontSize: 20,
    marginRight: 12,
    width: 24,
    textAlign: 'center',
  },
  exportOptionTextGroup: {
    flex: 1,
  },
  exportOptionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  exportOptionSub: {
    fontSize: 11,
    marginTop: 2,
  },
  modalLogoutText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
