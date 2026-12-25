import React, { useMemo, useState } from 'react';
import { buildSameProblemSummary, sortReportsNewestFirst } from './history.js';
import { getSampleGuideInfo } from './reports.js';

const DEFAULT_DOCTOR_QUESTIONS = [
  'What could be causing my current symptoms?',
  'Do I need any blood tests, scan, or follow-up check?',
  'What warning signs mean I should come back sooner?',
];

export default function BriefingSheet({
  briefingData,
  reportData,
  bookingData,
  history,
  onOpenHistory,
  onBack,
}) {
  // Editable name field, intentionally NOT saved.
  const [patientName, setPatientName] = useState('');

  const latestFourReports = useMemo(
    () => sortReportsNewestFirst(history).slice(0, 4),
    [history]
  );

  const sameProblemSummary = useMemo(
    () => buildSameProblemSummary(history, reportData),
    [history, reportData]
  );

  const doctorQuestions = useMemo(() => {
    if (reportData?.status === 'sample' && reportData?.sampleId) {
      const guide = getSampleGuideInfo(reportData.sampleId, 'en');
      if (guide?.questions?.length === 3) {
        return guide.questions;
      }
    }
    return DEFAULT_DOCTOR_QUESTIONS;
  }, [reportData]);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <section className="step-section" aria-labelledby="briefing-title">
      <div className="screen-tag-row no-print">
        <span className="progress-text">Step 4: Briefing Sheet</span>
        <button
          type="button"
          className="btn btn-secondary btn-compact"
          onClick={onOpenHistory}
        >
          View History ({history.length})
        </button>
      </div>

      <div className="no-print briefing-actions-top">
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={() => window.print()}
        >
          Print / Save as PDF
        </button>
      </div>

      <div className="briefing-sheet-printable">
        <div className="sheet-header">
          <div>
            <h2 id="briefing-title" className="sheet-title">
              HERCARE AI — Doctor Visit Briefing Sheet
            </h2>
            <p className="sheet-date">Prepared on {todayFormatted}</p>
          </div>
          <div className="sheet-name-box">
            <label htmlFor="patient-name-input" className="sheet-name-label">
              Name (not saved)
            </label>
            <input
              id="patient-name-input"
              type="text"
              className="sheet-name-input"
              placeholder="Enter name (optional)"
              value={patientName}
              onChange={(event) => setPatientName(event.target.value)}
            />
          </div>
        </div>

        <div className="sheet-section">
          <h3 className="sheet-section-title">Today&apos;s problem &amp; answers</h3>
          <p className="sheet-problem">
            <strong>Problem:</strong> {briefingData.problemText}
          </p>
          <p className="sheet-suggestion">
            <strong>Suggested next step:</strong> {briefingData.result.title}
          </p>
          <div className="sheet-answers-grid">
            {briefingData.summaryItems.map((item) => (
              <div key={item.id} className="sheet-answer-item">
                <span className="sheet-answer-label">{item.label}:</span>{' '}
                <span>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sheet-section">
          <h3 className="sheet-section-title">
            Summary of last 4 reports ({sameProblemSummary.reports.length})
          </h3>

          {sameProblemSummary.reports.length === 0 ? (
            <p className="sheet-combined-summary">
              {sameProblemSummary.textSummary}
            </p>
          ) : sameProblemSummary.problemKey === 'fibroid' ? (
            <>
              <table className="fibroid-size-table sheet-fibroid-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Size</th>
                  </tr>
                </thead>
                <tbody>
                  {sameProblemSummary.fibroidRows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.date}</td>
                      <td>{row.sizeLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="sheet-combined-summary">
                <strong>{sameProblemSummary.fibroidChangeLine}</strong>
              </p>
            </>
          ) : (
            <p className="sheet-combined-summary">
              {sameProblemSummary.textSummary}
            </p>
          )}

          {latestFourReports.length > 0 && (
            <div className="sheet-reports-list">
              {latestFourReports.map((item) => (
                <div key={item.id} className="sheet-report-row">
                  <div className="sheet-report-head">
                    <strong>
                      {item.date} — {item.title}
                    </strong>
                    {item.isSample && (
                      <span className="sample-badge">Sample</span>
                    )}
                  </div>
                  {item.findings && (
                    <p className="sheet-report-line">
                      <strong>Findings:</strong> {item.findings}
                    </p>
                  )}
                  {item.advice && (
                    <p className="sheet-report-line">
                      <strong>Previous advice:</strong> {item.advice}
                    </p>
                  )}
                  {item.medicines && (
                    <p className="sheet-report-line">
                      <strong>Medicines:</strong> {item.medicines}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sheet-section">
          <h3 className="sheet-section-title">Appointment details</h3>
          {bookingData ? (
            <div className="sheet-appointment">
              <p className="sheet-report-line">
                <strong>Doctor:</strong> {bookingData.doctorName} (
                {bookingData.specialty})
              </p>
              <p className="sheet-report-line">
                <strong>Clinic:</strong> {bookingData.clinic} ({bookingData.area}
                )
              </p>
              <p className="sheet-report-line">
                <strong>Date &amp; Time:</strong> {bookingData.date} at{' '}
                {bookingData.timeLabel}
              </p>
              <p className="sheet-report-line">
                <strong>Fee:</strong> ₹{bookingData.fee} ·{' '}
                {bookingData.paymentNote} ·{' '}
                <em>Demo only. No real appointment was made.</em>
              </p>
            </div>
          ) : (
            <p className="sheet-report-line">No appointment booked yet.</p>
          )}
        </div>

        <div className="sheet-section">
          <h3 className="sheet-section-title">3 questions for your doctor</h3>
          <ol className="sheet-questions-list">
            {doctorQuestions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ol>
        </div>

        <p className="sheet-footer-note">
          Prepared from user-entered and sample data. Not a diagnosis.
        </p>
      </div>

      <div className="action-row no-print">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-grow"
          onClick={onOpenHistory}
        >
          View History
        </button>
      </div>
    </section>
  );
}
