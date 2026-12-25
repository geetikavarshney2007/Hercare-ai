import React, { useMemo, useState } from 'react';
import {
  buildSameProblemSummary,
  getTargetProblemKey,
  sortReportsNewestFirst,
} from './history.js';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function LastFourSummaryCard({ summary }) {
  return (
    <div className="summary-card">
      <h3 className="summary-heading">Summary of last 4 reports</h3>
      {summary.reports.length === 0 ? (
        <p className="helper-text">{summary.textSummary}</p>
      ) : summary.problemKey === 'fibroid' ? (
        <>
          <table className="fibroid-size-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Size</th>
              </tr>
            </thead>
            <tbody>
              {summary.fibroidRows.map((row) => (
                <tr key={row.id}>
                  <td>{row.date}</td>
                  <td>{row.sizeLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fibroid-change-line">{summary.fibroidChangeLine}</p>
        </>
      ) : (
        <p className="simple-summary-text">{summary.textSummary}</p>
      )}
    </div>
  );
}

export default function HistoryScreen({
  history,
  reportData,
  onLoadSampleHistory,
  onAddManualReport,
  onDeleteHistory,
  onOpenBriefingSheet,
  onBack,
}) {
  const [viewMode, setViewMode] = useState('manage'); // 'manage' | 'list'
  const [date, setDate] = useState(getTodayDateString());
  const [findings, setFindings] = useState('');
  const [advice, setAdvice] = useState('');
  const [medicines, setMedicines] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const sortedHistory = useMemo(
    () => sortReportsNewestFirst(history),
    [history]
  );

  const sameProblemSummary = useMemo(
    () => buildSameProblemSummary(history, reportData),
    [history, reportData]
  );

  function handleAddSubmit(event) {
    event.preventDefault();
    if (!date.trim() || !findings.trim()) {
      setFormError('Please enter both a date and findings.');
      return;
    }

    onAddManualReport({
      date: date.trim(),
      title: 'Past report',
      findings: findings.trim(),
      advice: advice.trim(),
      medicines: medicines.trim(),
      problemKey: getTargetProblemKey(reportData),
      isSample: false,
      source: 'manual',
    });

    setFindings('');
    setAdvice('');
    setMedicines('');
    setFormError('');
  }

  if (viewMode === 'list') {
    return (
      <section className="step-section" aria-labelledby="view-history-title">
        <div className="screen-tag-row">
          <span className="progress-text">Step 4: View History</span>
        </div>
        <h2 id="view-history-title" className="question-label">
          Saved report history ({sortedHistory.length})
        </h2>

        <LastFourSummaryCard summary={sameProblemSummary} />

        <div className="history-list-section">
          {sortedHistory.length === 0 ? (
            <p className="helper-text">
              No saved reports yet. Go back to load sample history or add one.
            </p>
          ) : (
            <div className="history-list">
              {sortedHistory.map((item) => (
                <article key={item.id} className="history-item">
                  <div className="history-item-top">
                    <span className="history-date">{item.date}</span>
                    {item.isSample && (
                      <span className="sample-badge">Sample</span>
                    )}
                  </div>
                  <p className="history-title">{item.title}</p>
                  {item.findings && (
                    <p className="history-detail">
                      <strong>Findings:</strong> {item.findings}
                    </p>
                  )}
                  {item.advice && (
                    <p className="history-detail">
                      <strong>Doctor&apos;s advice:</strong> {item.advice}
                    </p>
                  )}
                  {item.medicines && (
                    <p className="history-detail">
                      <strong>Medicines:</strong> {item.medicines}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="action-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setViewMode('manage')}
          >
            Back
          </button>
          <button
            type="button"
            className="btn btn-primary btn-grow"
            onClick={onOpenBriefingSheet}
          >
            View Briefing Sheet
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="step-section" aria-labelledby="history-screen-title">
      <div className="screen-tag-row">
        <span className="progress-text">Step 4: Report history</span>
      </div>
      <h2 id="history-screen-title" className="question-label">
        Past reports &amp; history
      </h2>
      <p className="helper-text">
        Saved in this browser as text only (no files).
      </p>

      <div className="history-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-compact"
          onClick={onLoadSampleHistory}
        >
          Load sample history
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-compact"
          onClick={() => setViewMode('list')}
        >
          View History ({sortedHistory.length})
        </button>

        {sortedHistory.length > 0 && !confirmingDelete && (
          <button
            type="button"
            className="btn btn-danger-outline btn-compact"
            onClick={() => setConfirmingDelete(true)}
          >
            Delete history
          </button>
        )}
      </div>

      {confirmingDelete && (
        <div className="confirm-delete-box" role="alert">
          <p className="confirm-delete-text">
            Delete all saved report history from this browser?
          </p>
          <div className="action-row">
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              onClick={() => setConfirmingDelete(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger-solid btn-compact"
              onClick={() => {
                onDeleteHistory();
                setConfirmingDelete(false);
              }}
            >
              Confirm delete
            </button>
          </div>
        </div>
      )}

      <LastFourSummaryCard summary={sameProblemSummary} />

      <form onSubmit={handleAddSubmit} className="manual-history-form" noValidate>
        <h3 className="summary-heading">Add a past report manually</h3>

        <div className="form-field">
          <label htmlFor="manual-date" className="size-edit-label">
            Date
          </label>
          <input
            id="manual-date"
            type="date"
            className="text-input"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              if (formError) setFormError('');
            }}
          />
        </div>

        <div className="form-field">
          <label htmlFor="manual-findings" className="size-edit-label">
            Findings
          </label>
          <textarea
            id="manual-findings"
            className="text-input"
            rows={2}
            placeholder="e.g., Ultrasound normal, or 24 x 20 mm fibroid"
            value={findings}
            onChange={(event) => {
              setFindings(event.target.value);
              if (formError) setFormError('');
            }}
          />
        </div>

        <div className="form-field">
          <label htmlFor="manual-advice" className="size-edit-label">
            Doctor&apos;s advice (optional)
          </label>
          <input
            id="manual-advice"
            type="text"
            className="text-input"
            placeholder="e.g., Repeat test in 3 months"
            value={advice}
            onChange={(event) => setAdvice(event.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="manual-medicines" className="size-edit-label">
            Medicines (optional)
          </label>
          <input
            id="manual-medicines"
            type="text"
            className="text-input"
            placeholder="e.g., Supplement once daily"
            value={medicines}
            onChange={(event) => setMedicines(event.target.value)}
          />
        </div>

        {formError && (
          <p className="error-message" role="alert">
            {formError}
          </p>
        )}

        <button type="submit" className="btn btn-secondary btn-full">
          Add report to history
        </button>
      </form>

      <div className="action-row">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary btn-grow"
          onClick={onOpenBriefingSheet}
        >
          View Briefing Sheet
        </button>
      </div>
    </section>
  );
}
