import React, { useMemo, useState } from 'react';
import BriefingSheet from './BriefingSheet.jsx';
import DoctorScreen from './DoctorScreen.jsx';
import HistoryScreen from './HistoryScreen.jsx';
import ReportScreen from './ReportScreen.jsx';
import {
  addReportToHistory,
  buildTodayReportEntry,
  clearAllHistory,
  loadHistory,
  loadSampleHistoryForProblem,
} from './history.js';
import {
  QUESTION_IDS,
  detectKeywords,
  getActiveQuestions,
  getKeywordLabels,
} from './questions.js';
import { RESULT_LEVELS, evaluateRules } from './rules.js';

function cleanConditionalAnswers(answers, keywords) {
  const cleaned = { ...answers };
  if (cleaned[QUESTION_IDS.BLEEDING] !== 'Heavy or unusual') {
    delete cleaned[QUESTION_IDS.PAD_EVERY_HOUR];
    delete cleaned[QUESTION_IDS.LARGE_CLOTS];
  }
  if (!keywords?.bloating) {
    delete cleaned[QUESTION_IDS.BLOATING_PATTERN];
  }
  return cleaned;
}

function buildBriefingData({
  problemText,
  keywords,
  answers,
  result,
  stoppedEarlyForUrgency,
}) {
  const activeQuestions = getActiveQuestions(answers, keywords);
  const summaryItems = activeQuestions
    .filter((question) => {
      const value = answers[question.id];
      return typeof value === 'string' && value.trim().length > 0;
    })
    .map((question) => ({
      id: question.id,
      label: question.summaryLabel || question.prompt,
      value: answers[question.id].trim(),
    }));

  return {
    problemText: problemText.trim(),
    keywords,
    answers: { ...answers },
    result,
    summaryItems,
    stoppedEarlyForUrgency,
    savedAt: new Date().toISOString(),
  };
}

export default function App() {
  const [screen, setScreen] = useState('screen1');
  const [step, setStep] = useState('A');
  const [problemText, setProblemText] = useState('');
  const [stepAError, setStepAError] = useState('');
  const [keywords, setKeywords] = useState(() => detectKeywords(''));
  const [answers, setAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionError, setQuestionError] = useState('');
  const [lastAnsweredIndex, setLastAnsweredIndex] = useState(0);

  // Saved in React app state for later screens.
  const [briefingData, setBriefingData] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [bookingData, setBookingData] = useState(null);
  const [history, setHistory] = useState(() => loadHistory());
  const [screen4Tab, setScreen4Tab] = useState('briefing');

  const activeQuestions = useMemo(
    () => getActiveQuestions(answers, keywords),
    [answers, keywords]
  );

  const currentQuestion = activeQuestions[currentQuestionIndex] || null;
  const keywordLabels = useMemo(() => getKeywordLabels(keywords), [keywords]);

  function finishWithResult(nextAnswers, nextKeywords, stoppedEarly, lastIndex) {
    const result = evaluateRules(nextAnswers, nextKeywords);
    const saved = buildBriefingData({
      problemText,
      keywords: nextKeywords,
      answers: nextAnswers,
      result,
      stoppedEarlyForUrgency: stoppedEarly,
    });
    setAnswers(nextAnswers);
    setBriefingData(saved);
    setLastAnsweredIndex(lastIndex);
    setQuestionError('');
    setStep('C');
  }

  function handleStepANext(event) {
    event.preventDefault();
    const trimmed = problemText.trim();
    if (!trimmed) {
      setStepAError('Please tell us your problem');
      return;
    }

    const detected = detectKeywords(trimmed);
    const cleanedAnswers = cleanConditionalAnswers(answers, detected);

    setStepAError('');
    setQuestionError('');
    setKeywords(detected);
    setAnswers(cleanedAnswers);
    setCurrentQuestionIndex(0);
    setStep('B');
  }

  function handleTextAnswerChange(value) {
    if (!currentQuestion) return;
    setQuestionError('');
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  }

  function advanceFromTextQuestion(event) {
    event.preventDefault();
    if (!currentQuestion) return;

    const value = (answers[currentQuestion.id] || '').trim();
    if (currentQuestion.required && !value) {
      setQuestionError(
        currentQuestion.validationMessage || 'Please answer this question.'
      );
      return;
    }

    const nextAnswers = cleanConditionalAnswers(
      { ...answers, [currentQuestion.id]: value },
      keywords
    );
    const nextActiveQuestions = getActiveQuestions(nextAnswers, keywords);
    const evaluation = evaluateRules(nextAnswers, keywords);

    if (evaluation.isUrgent) {
      finishWithResult(nextAnswers, keywords, true, currentQuestionIndex);
      return;
    }

    const nextIndex = currentQuestionIndex + 1;
    if (nextIndex < nextActiveQuestions.length) {
      setAnswers(nextAnswers);
      setQuestionError('');
      setCurrentQuestionIndex(nextIndex);
    } else {
      finishWithResult(nextAnswers, keywords, false, currentQuestionIndex);
    }
  }

  function handleChoiceSelect(option) {
    if (!currentQuestion) return;

    const nextAnswers = cleanConditionalAnswers(
      { ...answers, [currentQuestion.id]: option },
      keywords
    );
    const nextActiveQuestions = getActiveQuestions(nextAnswers, keywords);
    const evaluation = evaluateRules(nextAnswers, keywords);

    // Rule 1: Show urgent result as soon as such an answer is given.
    if (evaluation.isUrgent) {
      const hasRemaining = currentQuestionIndex + 1 < nextActiveQuestions.length;
      finishWithResult(
        nextAnswers,
        keywords,
        hasRemaining,
        currentQuestionIndex
      );
      return;
    }

    const nextIndex = currentQuestionIndex + 1;
    if (nextIndex < nextActiveQuestions.length) {
      setAnswers(nextAnswers);
      setQuestionError('');
      setCurrentQuestionIndex(nextIndex);
    } else {
      finishWithResult(nextAnswers, keywords, false, currentQuestionIndex);
    }
  }

  function handleStepBBack() {
    setQuestionError('');
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    } else {
      setStep('A');
    }
  }

  function handleStepCBack() {
    const safeIndex = Math.min(
      Math.max(0, lastAnsweredIndex),
      Math.max(0, activeQuestions.length - 1)
    );
    setCurrentQuestionIndex(safeIndex);
    setQuestionError('');
    setStep('B');
  }

  function handleOpenScreen4() {
    const todayEntry = buildTodayReportEntry(reportData);
    if (todayEntry) {
      setHistory((prev) => addReportToHistory(prev, todayEntry));
    }
    setScreen4Tab('briefing');
    setScreen('screen4');
  }

  function handleStartOver() {
    setScreen('screen1');
    setStep('A');
    setProblemText('');
    setStepAError('');
    setKeywords(detectKeywords(''));
    setAnswers({});
    setCurrentQuestionIndex(0);
    setLastAnsweredIndex(0);
    setQuestionError('');
    setBriefingData(null);
    setReportData(null);
    setBookingData(null);
  }

  const progressPercent =
    activeQuestions.length > 0
      ? Math.round(((currentQuestionIndex + 1) / activeQuestions.length) * 100)
      : 0;

  return (
    <div className="app-shell">
      <main className="card">
        <header className="app-header no-print">
          <div className="brand-row">
            <span className="brand-badge" aria-hidden="true">
              +
            </span>
            <div>
              <h1 className="brand-title">HERCARE AI</h1>
              <p className="brand-subtitle">
                Doctor visit helper for women&apos;s health
              </p>
            </div>
          </div>

          <p className="disclaimer" role="note">
            HERCARE AI does not diagnose. It helps you prepare for a doctor
            visit.
          </p>
        </header>

        {screen === 'screen1' && step === 'A' && (
          <section className="step-section" aria-labelledby="step-a-label">
            <form onSubmit={handleStepANext} noValidate>
              <label id="step-a-label" htmlFor="problem-input" className="question-label">
                Describe your problem in your own words
              </label>
              <p className="helper-text">
                You can write in English, Hindi, or Hinglish (for example:
                &ldquo;heavy periods with bloating&rdquo;, &ldquo;pet phoolna aur
                dard&rdquo;, &ldquo;chakkar aa rahe hain&rdquo;).
              </p>

              <textarea
                id="problem-input"
                className={`text-input problem-textarea ${
                  stepAError ? 'input-error' : ''
                }`}
                rows={5}
                value={problemText}
                onChange={(event) => {
                  setProblemText(event.target.value);
                  if (stepAError && event.target.value.trim()) {
                    setStepAError('');
                  }
                }}
                placeholder="Type what you are feeling..."
                aria-invalid={Boolean(stepAError)}
                aria-describedby={stepAError ? 'step-a-error' : undefined}
              />

              {stepAError && (
                <p id="step-a-error" className="error-message" role="alert">
                  {stepAError}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-full">
                Next
              </button>
            </form>
          </section>
        )}

        {screen === 'screen1' && step === 'B' && currentQuestion && (
          <section className="step-section" aria-live="polite">
            <div className="progress-header">
              <span className="progress-text">
                Question {currentQuestionIndex + 1} of {activeQuestions.length}
              </span>
              <span className="progress-step-tag">Follow-up</span>
            </div>

            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={currentQuestionIndex + 1}
              aria-valuemin={1}
              aria-valuemax={activeQuestions.length}
              aria-label={`Question ${currentQuestionIndex + 1} of ${activeQuestions.length}`}
            >
              <div
                className="progress-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {keywordLabels.length > 0 && (
              <div className="keyword-row" aria-label="Detected topics">
                <span className="keyword-prefix">Noted:</span>
                {keywordLabels.map((label) => (
                  <span key={label} className="keyword-chip">
                    {label}
                  </span>
                ))}
              </div>
            )}

            <div className="question-body">
              <h2 className="question-label">{currentQuestion.prompt}</h2>
              {currentQuestion.helperText && (
                <p className="helper-text">{currentQuestion.helperText}</p>
              )}

              {currentQuestion.type === 'text' ? (
                <form onSubmit={advanceFromTextQuestion} noValidate>
                  <input
                    id={`question-${currentQuestion.id}`}
                    type="text"
                    className={`text-input ${
                      questionError ? 'input-error' : ''
                    }`}
                    value={answers[currentQuestion.id] || ''}
                    onChange={(event) =>
                      handleTextAnswerChange(event.target.value)
                    }
                    placeholder={currentQuestion.placeholder}
                    aria-invalid={Boolean(questionError)}
                    aria-describedby={
                      questionError ? 'question-error' : undefined
                    }
                    autoFocus
                  />
                  {questionError && (
                    <p
                      id="question-error"
                      className="error-message"
                      role="alert"
                    >
                      {questionError}
                    </p>
                  )}

                  <div className="action-row">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleStepBBack}
                    >
                      Back
                    </button>
                    <button type="submit" className="btn btn-primary btn-grow">
                      Next
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="choice-list" role="group" aria-label={currentQuestion.prompt}>
                    {currentQuestion.options.map((option) => {
                      const isSelected = answers[currentQuestion.id] === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          className={`choice-btn ${
                            isSelected ? 'choice-btn-selected' : ''
                          }`}
                          onClick={() => handleChoiceSelect(option)}
                          aria-pressed={isSelected}
                        >
                          <span>{option}</span>
                          <span className="choice-arrow" aria-hidden="true">
                            ›
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="action-row">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleStepBBack}
                    >
                      Back
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {screen === 'screen1' && step === 'C' && briefingData && (
          <section className="step-section" aria-live="assertive">
            <div
              className={`result-box result-${briefingData.result.level}`}
              role={
                briefingData.result.level === RESULT_LEVELS.URGENT
                  ? 'alert'
                  : 'status'
              }
            >
              <span className="result-kicker">
                {briefingData.result.level === RESULT_LEVELS.URGENT
                  ? 'Urgent action'
                  : 'Suggested next step'}
              </span>
              <h2 className="result-title">{briefingData.result.title}</h2>
              <p className="result-reason">{briefingData.result.reason}</p>
            </div>

            {briefingData.stoppedEarlyForUrgency && (
              <p className="early-stop-note">
                Remaining follow-up questions were skipped so you can see this
                urgent alert right away.
              </p>
            )}

            <div className="summary-card">
              <h3 className="summary-heading">Summary of your answers</h3>

              <dl className="summary-list">
                <div className="summary-item">
                  <dt>Your problem</dt>
                  <dd>{briefingData.problemText}</dd>
                </div>

                {keywordLabels.length > 0 && (
                  <div className="summary-item">
                    <dt>Keywords noticed</dt>
                    <dd>{keywordLabels.join(', ')}</dd>
                  </div>
                )}

                {briefingData.summaryItems.map((item) => (
                  <div key={item.id} className="summary-item">
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="action-row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleStepCBack}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleStartOver}
              >
                Start Over
              </button>
              {briefingData.result.level !== RESULT_LEVELS.URGENT && (
                <button
                  type="button"
                  className="btn btn-primary btn-grow"
                  onClick={() => setScreen('screen2')}
                >
                  Continue
                </button>
              )}
            </div>
          </section>
        )}

        {screen === 'screen2' && briefingData && (
          <ReportScreen
            screen1Suggestion={briefingData.result.title}
            initialReportData={reportData}
            onSaveReportData={setReportData}
            onFindDoctors={
              briefingData.result.level !== RESULT_LEVELS.URGENT
                ? () => setScreen('screen3')
                : undefined
            }
            onBack={() => setScreen('screen1')}
          />
        )}

        {screen === 'screen3' && briefingData && (
          <DoctorScreen
            briefingData={briefingData}
            reportData={reportData}
            initialBooking={bookingData}
            onSaveBooking={setBookingData}
            onPrepareBriefing={handleOpenScreen4}
            onBack={() => setScreen('screen2')}
          />
        )}

        {screen === 'screen4' && briefingData && screen4Tab === 'briefing' && (
          <BriefingSheet
            briefingData={briefingData}
            reportData={reportData}
            bookingData={bookingData}
            history={history}
            onOpenHistory={() => setScreen4Tab('history')}
            onBack={() => setScreen('screen3')}
          />
        )}

        {screen === 'screen4' && briefingData && screen4Tab === 'history' && (
          <HistoryScreen
            history={history}
            reportData={reportData}
            onLoadSampleHistory={() =>
              setHistory((prev) => loadSampleHistoryForProblem(prev, reportData))
            }
            onAddManualReport={(entry) =>
              setHistory((prev) => addReportToHistory(prev, entry))
            }
            onDeleteHistory={() => setHistory(clearAllHistory())}
            onOpenBriefingSheet={() => setScreen4Tab('briefing')}
            onBack={() => setScreen4Tab('briefing')}
          />
        )}
      </main>
    </div>
  );
}
