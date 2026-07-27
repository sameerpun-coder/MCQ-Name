import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { QuestionQA } from './api';

interface PDFExportParams {
  examName: string;
  userName: string;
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
  qaList: QuestionQA[];
  filterTitle: string;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export async function exportReportToPDF({
  examName,
  userName,
  scoreInfo,
  qaList,
  filterTitle,
}: PDFExportParams): Promise<void> {
  const userScore = Math.max(0, scoreInfo?.user_score ?? 0);
  const totalScore = scoreInfo?.total_score ?? 200;
  const correct = scoreInfo?.correct ?? 0;
  const incorrect = scoreInfo?.incorrect ?? 0;
  const skipped = scoreInfo?.skipped ?? 0;
  const rank = scoreInfo?.rank;
  const dateStr = scoreInfo?.end_datetime ? String(scoreInfo.end_datetime).slice(0, 10) : '';

  const pct = totalScore > 0 ? ((userScore / totalScore) * 100).toFixed(1) : '0.0';

  const questionsHTML = qaList
    .map((qa, index) => {
      const isCorrect = qa.status === 'Correct';
      const isIncorrect = qa.status === 'Incorrect';

      const statusBadgeClass = isCorrect ? 'badge-correct' : isIncorrect ? 'badge-incorrect' : 'badge-skipped';
      const statusLabel = isCorrect ? '✓ CORRECT' : isIncorrect ? '✗ INCORRECT' : '⚡ SKIPPED';

      const optionsHTML = qa.options
        .map((opt, optIdx) => {
          const isOptCorrect = opt.is_correct;
          const isUserChosen = qa.user_answer === opt.text;

          let optionClass = 'option-item';
          let tagHTML = '';

          if (isOptCorrect && isUserChosen) {
            optionClass += ' option-user-correct';
            tagHTML = '<span class="tag tag-correct">✓ Correct Answer (Your Pick)</span>';
          } else if (isOptCorrect) {
            optionClass += ' option-correct';
            tagHTML = '<span class="tag tag-correct">✓ Correct Answer</span>';
          } else if (isUserChosen) {
            optionClass += ' option-user-wrong';
            tagHTML = '<span class="tag tag-wrong">✗ Your Answer (Incorrect)</span>';
          }

          return `
            <div class="${optionClass}">
              <div class="letter-badge">${LETTERS[optIdx] || optIdx + 1}</div>
              <div class="option-content">
                <div>${opt.text}</div>
                ${tagHTML}
              </div>
            </div>
          `;
        })
        .join('');

      const feedbackHTML = qa.feedback
        ? `
          <div class="explanation-box">
            <div class="explanation-title">💡 Explanation & Notes:</div>
            <div>${qa.feedback}</div>
          </div>
        `
        : '';

      return `
        <div class="question-card">
          <div class="card-header">
            <span class="q-number">Q${qa.number}</span>
            <span class="status-badge ${statusBadgeClass}">${statusLabel}</span>
          </div>
          <div class="question-text">${qa.question}</div>
          <div class="options-container">
            ${optionsHTML}
          </div>
          ${feedbackHTML}
        </div>
      `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${examName} - Report</title>
        <style>
          @page {
            size: A4;
            margin: 12mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #ffffff;
            color: #0f172a;
            margin: 0;
            padding: 0;
            font-size: 13px;
            line-height: 1.5;
          }
          .header-banner {
            background-color: #0f172a;
            color: #ffffff;
            padding: 20px;
            border-radius: 12px;
            margin-bottom: 20px;
          }
          .brand-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid #334155;
            padding-bottom: 12px;
            margin-bottom: 12px;
          }
          .brand-title {
            color: #f59e0b;
            font-size: 20px;
            font-weight: 900;
            letter-spacing: 1px;
          }
          .filter-tag {
            background-color: #d97706;
            color: #ffffff;
            padding: 4px 10px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: bold;
          }
          .info-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
          }
          .exam-title {
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 4px;
          }
          .student-text {
            color: #94a3b8;
            font-size: 12px;
          }
          .score-summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 24px;
          }
          .score-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 12px;
            text-align: center;
          }
          .score-box-val {
            font-size: 20px;
            font-weight: 900;
          }
          .score-box-lbl {
            color: #64748b;
            font-size: 10px;
            font-weight: bold;
            letter-spacing: 0.5px;
            margin-top: 2px;
          }
          .val-green { color: #16a34a; }
          .val-red { color: #dc2626; }
          .val-amber { color: #d97706; }
          .val-blue { color: #2563eb; }

          .question-card {
            border: 1px solid #e2e8f0;
            background-color: #ffffff;
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 16px;
            page-break-inside: avoid;
          }
          .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
          }
          .q-number {
            background-color: #fef3c7;
            color: #b45309;
            padding: 3px 8px;
            border-radius: 6px;
            font-weight: 900;
            font-size: 12px;
          }
          .status-badge {
            padding: 3px 8px;
            border-radius: 6px;
            font-size: 10px;
            font-weight: 900;
          }
          .badge-correct { background-color: #dcfce7; color: #15803d; border: 1px solid #86efac; }
          .badge-incorrect { background-color: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; }
          .badge-skipped { background-color: #fef3c7; color: #b45309; border: 1px solid #fde68a; }

          .question-text {
            font-size: 14px;
            font-weight: 700;
            margin-bottom: 12px;
            line-height: 1.4;
          }
          .options-container {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }
          .option-item {
            display: flex;
            align-items: center;
            border: 1px solid #e2e8f0;
            background-color: #f8fafc;
            border-radius: 8px;
            padding: 8px 12px;
          }
          .option-user-correct {
            background-color: #dcfce7;
            border-color: #4ade80;
          }
          .option-correct {
            background-color: #f0fdf4;
            border-color: #86efac;
          }
          .option-user-wrong {
            background-color: #fef2f2;
            border-color: #fca5a5;
          }
          .letter-badge {
            width: 22px;
            height: 22px;
            background-color: #cbd5e1;
            color: #334155;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            font-size: 11px;
            margin-right: 10px;
            flex-shrink: 0;
          }
          .option-content {
            flex: 1;
            font-size: 12.5px;
          }
          .tag {
            font-size: 10px;
            font-weight: bold;
            margin-top: 2px;
            display: block;
          }
          .tag-correct { color: #15803d; }
          .tag-wrong { color: #b91c1c; }

          .explanation-box {
            margin-top: 12px;
            background-color: #eef2ff;
            border: 1px solid #c7d2fe;
            border-radius: 8px;
            padding: 10px;
            font-size: 12px;
            color: #312e81;
          }
          .explanation-title {
            font-weight: bold;
            margin-bottom: 4px;
            color: #4338ca;
          }
          .footer-text {
            text-align: center;
            color: #94a3b8;
            font-size: 11px;
            margin-top: 30px;
            padding-top: 10px;
            border-top: 1px solid #e2e8f0;
          }
        </style>
      </head>
      <body>
        <div class="header-banner">
          <div class="brand-row">
            <span class="brand-title">NAME EXAM BOT</span>
            <span class="filter-tag">${filterTitle.toUpperCase()}</span>
          </div>
          <div class="info-row">
            <div>
              <div class="exam-title">${examName}</div>
              <div class="student-text">Student: ${userName} • ${dateStr ? 'Completed on ' + dateStr : ''}</div>
            </div>
            ${rank ? `<div style="font-weight:bold; font-size:14px;">Rank #${rank}</div>` : ''}
          </div>
        </div>

        <div class="score-summary-grid">
          <div class="score-box">
            <div class="score-box-val val-blue">${Math.round(userScore)} / ${Math.round(totalScore)}</div>
            <div class="score-box-lbl">SCORE (${pct}%)</div>
          </div>
          <div class="score-box">
            <div class="score-box-val val-green">${correct}</div>
            <div class="score-box-lbl">CORRECT</div>
          </div>
          <div class="score-box">
            <div class="score-box-val val-red">${incorrect}</div>
            <div class="score-box-lbl">INCORRECT</div>
          </div>
          <div class="score-box">
            <div class="score-box-val val-amber">${skipped}</div>
            <div class="score-box-lbl">SKIPPED</div>
          </div>
        </div>

        <div>
          ${questionsHTML}
        </div>

        <div class="footer-text">
          Generated via NAME Self-Hosted Client • ${qaList.length} Questions Exported
        </div>
      </body>
    </html>
  `;

  // Generate PDF file
  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  // Open sharing dialog to allow saving or exporting PDF
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Export ${examName} (${filterTitle})`,
      UTI: 'com.adobe.pdf',
    });
  } else {
    await Print.printAsync({ uri });
  }
}
