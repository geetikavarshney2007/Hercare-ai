import React, { useEffect, useRef, useState } from 'react';
import PrivacyMask from './PrivacyMask.jsx';
import {
  SAMPLE_REPORTS,
  getReportSummary,
  getSampleGuideInfo,
  getSampleReportById,
  getSpecialistSuggestion,
} from './reports.js';

export default function ReportScreen({
  screen1Suggestion,
  initialReportData,
  onSaveReportData,
  onFindDoctors,
  onBack,
}) {
  const [mode, setMode] = useState(() => {
    if (initialReportData?.status === 'sample') return 'sample';
    if (initialReportData?.status === 'uploaded') return 'upload';
    if (initialReportData?.status === 'skipped') return 'skipped';
    return 'choose';
  });

  // Upload state
  const [uploadedFile, setUploadedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [maskBoxes, setMaskBoxes] = useState([]);
  const [consentChecked, setConsentChecked] = useState(false);
  const [uploadSaved, setUploadSaved] = useState(false);
  const fileInputRef = useRef(null);

  // Sample state
  const [selectedSampleId, setSelectedSampleId] = useState(
    initialReportData?.status === 'sample' ? initialReportData.sampleId : ''
  );
  const [editedSize, setEditedSize] = useState(
    initialReportData?.status === 'sample' ? initialReportData.editedSize || '' : ''
  );
  const [findingsConfirmed, setFindingsConfirmed] = useState(
    initialReportData?.status === 'sample'
      ? Boolean(initialReportData.findingsConfirmed)
      : false
  );
  const [language, setLanguage] = useState(
    initialReportData?.language || 'en'
  );

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function clearUploadedFile() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setUploadedFile(null);
    setPreviewUrl('');
    setMaskBoxes([]);
    setConsentChecked(false);
    setUploadSaved(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onSaveReportData(null);
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const isImage = file.type.startsWith('image/');
    const nextUrl = isImage ? URL.createObjectURL(file) : '';

    setUploadedFile(file);
    setPreviewUrl(nextUrl);
    setMaskBoxes([]);
    setConsentChecked(false);
    setUploadSaved(false);
    onSaveReportData(null);
  }

  function handleSaveUpload() {
    if (!uploadedFile || !consentChecked) return;

    const isPdf =
      uploadedFile.type === 'application/pdf' ||
      uploadedFile.name.toLowerCase().endsWith('.pdf');

    onSaveReportData({
      status: 'uploaded',
      fileName: uploadedFile.name,
      fileKind: isPdf ? 'pdf' : 'image',
      maskBoxesCount: maskBoxes.length,
      consentGiven: true,
      specialist: {
        primary: screen1Suggestion,
        keptScreen1Suggestion: screen1Suggestion,
      },
      savedAt: new Date().toISOString(),
    });
    setUploadSaved(true);
  }

  function persistSampleData(sampleId, nextSize, confirmed, nextLang) {
    const sample = getSampleReportById(sampleId);
    if (!sample) return;

    const summary = getReportSummary(sampleId, nextSize, nextLang);
    const specialist = getSpecialistSuggestion(sampleId, screen1Suggestion);

    onSaveReportData({
      status: 'sample',
      isSampleData: true,
      sampleId: sample.id,
      sampleLabel: sample.label,
      findingsText: sample.findingsText,
      editedSize: sample.hasEditableSize ? nextSize : '',
      findingsConfirmed: confirmed,
      language: nextLang,
      summary,
      specialist,
      savedAt: new Date().toISOString(),
    });
  }

  function handleSelectSample(sample) {
    setSelectedSampleId(sample.id);
    const initialSize = sample.defaultSize || '';
    setEditedSize(initialSize);
    setFindingsConfirmed(false);
    persistSampleData(sample.id, initialSize, false, language);
  }

  function handleSizeChange(value) {
    setEditedSize(value);
    setFindingsConfirmed(false);
    if (selectedSampleId) {
      persistSampleData(selectedSampleId, value, false, language);
    }
  }

  function handleConfirmFindings() {
    if (!selectedSampleId) return;
    setFindingsConfirmed(true);
    persistSampleData(selectedSampleId, editedSize, true, language);
  }

  function handleLanguageChange(nextLang) {
    setLanguage(nextLang);
    if (selectedSampleId) {
      persistSampleData(selectedSampleId, editedSize, findingsConfirmed, nextLang);
    }
  }

  function handleSkip() {
    onSaveReportData({
      status: 'skipped',
      specialist: {
        primary: screen1Suggestion,
        keptScreen1Suggestion: screen1Suggestion,
      },
      savedAt: new Date().toISOString(),
    });
    setMode('skipped');
  }

  const activeSample = getSampleReportById(selectedSampleId);
  const sampleSummary = activeSample
    ? getReportSummary(activeSample.id, editedSize, language)
    : '';
  const sampleGuide = activeSample
    ? getSampleGuideInfo(activeSample.id, language)
    : null;
  const sampleSpecialist = activeSample
    ? getSpecialistSuggestion(activeSample.id, screen1Suggestion)
    : null;

  const isUploadedPdf =
    uploadedFile &&
    (uploadedFile.type === 'application/pdf' ||
      uploadedFile.name.toLowerCase().endsWith('.pdf'));

  const isUploadedImage =
    uploadedFile && uploadedFile.type.startsWith('image/');

  return (
    <section className="step-section" aria-labelledby="report-screen-title">
      <div className="screen-tag-row">
        <span className="progress-text">Step 2: Report (optional)</span>
      </div>
      <h2 id="report-screen-title" className="question-label">
        Add a medical report (optional)
      </h2>

      {mode === 'choose' && (
        <>
          <p className="helper-text">
            If you have an ultrasound or lab report, you can upload it, try a
            sample report, or skip this step.
          </p>

          <div className="choice-list">
            <button
              type="button"
              className="choice-btn"
              onClick={() => setMode('upload')}
            >
              <span>Upload report</span>
              <span className="choice-arrow" aria-hidden="true">
                ›
              </span>
            </button>

            <button
              type="button"
              className="choice-btn"
              onClick={() => setMode('sample')}
            >
              <span>Use sample report</span>
              <span className="choice-arrow" aria-hidden="true">
                ›
              </span>
            </button>

            <button
              type="button"
              className="choice-btn"
              onClick={handleSkip}
            >
              <span>Skip</span>
              <span className="choice-arrow" aria-hidden="true">
                ›
              </span>
            </button>
          </div>

          <div className="action-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onBack}
            >
              Back
            </button>
          </div>
        </>
      )}

      {mode === 'upload' && (
        <div className="report-panel">
          <div className="privacy-warning" role="alert">
            <strong>Privacy reminder:</strong> Hide your name, phone, address
            and ID numbers
          </div>

          <p className="browser-only-note">Your file stays in this browser</p>

          {!uploadedFile ? (
            <div className="upload-box">
              <label htmlFor="report-file-input" className="upload-label">
                Choose an image or PDF report
              </label>
              <p className="helper-text">
                For PDFs, please upload an already hidden copy with personal
                details removed.
              </p>
              <input
                ref={fileInputRef}
                id="report-file-input"
                type="file"
                accept="image/*,.pdf,application/pdf"
                className="file-input"
                onChange={handleFileChange}
              />
            </div>
          ) : (
            <div className="uploaded-card">
              <div className="uploaded-file-header">
                <div>
                  <span className="summary-label-small">Selected file</span>
                  <p className="uploaded-filename">{uploadedFile.name}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-compact"
                  onClick={clearUploadedFile}
                >
                  Delete report
                </button>
              </div>

              <div className="coming-soon-box" role="status">
                Report reading is coming soon
              </div>

              {isUploadedImage && previewUrl && (
                <PrivacyMask
                  imageUrl={previewUrl}
                  boxes={maskBoxes}
                  onBoxesChange={(nextBoxes) => {
                    setMaskBoxes(nextBoxes);
                    setUploadSaved(false);
                  }}
                />
              )}

              {isUploadedPdf && (
                <div className="pdf-notice">
                  PDF selected. Please make sure you uploaded an already hidden
                  copy (with your name, phone, address, and ID numbers covered).
                </div>
              )}

              <label className="consent-row">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(event) => {
                    setConsentChecked(event.target.checked);
                    setUploadSaved(false);
                  }}
                />
                <span>
                  I confirm my personal details are hidden and I agree to keep
                  this file in this browser only.
                </span>
              </label>

              <button
                type="button"
                className="btn btn-primary btn-full"
                disabled={!consentChecked}
                onClick={handleSaveUpload}
              >
                {uploadSaved ? 'Report saved ✓' : 'Save uploaded report'}
              </button>
            </div>
          )}

          <div className="action-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setMode('choose')}
            >
              Back
            </button>
            {uploadSaved && onFindDoctors && (
              <button
                type="button"
                className="btn btn-primary btn-grow"
                onClick={onFindDoctors}
              >
                Find doctors
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'sample' && (
        <div className="report-panel">
          <div className="sample-banner">
            <span className="sample-badge">Sample data</span>
            <span className="sample-banner-text">
              Practice with example ultrasound findings
            </span>
          </div>

          <div className="choice-list">
            {SAMPLE_REPORTS.map((sample) => {
              const isSelected = selectedSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  className={`choice-btn ${
                    isSelected ? 'choice-btn-selected' : ''
                  }`}
                  onClick={() => handleSelectSample(sample)}
                  aria-pressed={isSelected}
                >
                  <div>
                    <div className="sample-option-title">{sample.label}</div>
                    <div className="sample-option-sub">
                      {sample.hasEditableSize
                        ? `${sample.findingsText}, ${sample.defaultSize}`
                        : sample.findingsText}
                    </div>
                  </div>
                  <span className="choice-arrow" aria-hidden="true">
                    ›
                  </span>
                </button>
              );
            })}
          </div>

          {activeSample && (
            <div className="findings-card">
              <div className="findings-header">
                <h3 className="summary-heading">Findings</h3>
                <span className="sample-badge">Sample data</span>
              </div>

              <p className="findings-text">
                <strong>{activeSample.label}:</strong>{' '}
                {activeSample.findingsText}
                {activeSample.hasEditableSize && editedSize
                  ? `, ${editedSize}`
                  : ''}
              </p>

              {activeSample.hasEditableSize && (
                <div className="size-edit-group">
                  <label
                    htmlFor="sample-size-input"
                    className="size-edit-label"
                  >
                    {activeSample.sizeLabel} (edit if needed)
                  </label>
                  <div className="size-edit-row">
                    <input
                      id="sample-size-input"
                      type="text"
                      className="text-input"
                      value={editedSize}
                      onChange={(event) => handleSizeChange(event.target.value)}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                className={`btn ${
                  findingsConfirmed ? 'btn-secondary' : 'btn-primary'
                } btn-full`}
                onClick={handleConfirmFindings}
              >
                {findingsConfirmed ? 'Findings confirmed ✓' : 'Confirm findings'}
              </button>

              <div className="summary-block">
                <div className="lang-toggle-row">
                  <span className="summary-heading">Simple summary</span>
                  <div className="lang-toggle" role="group" aria-label="Summary language">
                    <button
                      type="button"
                      className={`lang-btn ${
                        language === 'en' ? 'lang-btn-active' : ''
                      }`}
                      onClick={() => handleLanguageChange('en')}
                      aria-pressed={language === 'en'}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      className={`lang-btn ${
                        language === 'hi' ? 'lang-btn-active' : ''
                      }`}
                      onClick={() => handleLanguageChange('hi')}
                      aria-pressed={language === 'hi'}
                    >
                      हिंदी
                    </button>
                  </div>
                </div>
                <p className="simple-summary-text">{sampleSummary}</p>
              </div>

              {sampleGuide && (
                <div className="guide-card">
                  <div className="guide-section">
                    <h4 className="guide-heading">
                      {language === 'hi' ? 'यह क्या है' : 'What is it?'}
                    </h4>
                    <p className="guide-text">{sampleGuide.whatIsIt}</p>
                  </div>

                  {sampleGuide.causes && (
                    <div className="guide-section">
                      <h4 className="guide-heading">
                        {language === 'hi' ? 'कारण' : 'Possible causes'}
                      </h4>
                      <p className="guide-text">{sampleGuide.causes}</p>
                    </div>
                  )}

                  <div className="guide-section">
                    <h4 className="guide-heading">
                      {language === 'hi' ? 'परेशानियाँ' : 'Possible problems'}
                    </h4>
                    <p className="guide-text">{sampleGuide.problems}</p>
                  </div>

                  <div className="guide-section">
                    <h4 className="guide-heading">
                      {language === 'hi' ? 'डॉक्टर से पूछें' : 'Ask your doctor'}
                    </h4>
                    <ul className="guide-questions">
                      {sampleGuide.questions.map((question) => (
                        <li key={question}>{question}</li>
                      ))}
                    </ul>
                  </div>

                  <p className="guide-note">{sampleGuide.note}</p>
                </div>
              )}

              {sampleSpecialist && (
                <div className="specialist-box">
                  <span className="summary-label-small">
                    Suggested specialist
                  </span>
                  <p className="specialist-primary">
                    {sampleSpecialist.primary}
                  </p>
                  {activeSample.id === 'normal' && (
                    <p className="specialist-note">
                      Kept from your Screen 1 suggestion.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="action-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setMode('choose')}
            >
              Back
            </button>
            {findingsConfirmed && onFindDoctors && (
              <button
                type="button"
                className="btn btn-primary btn-grow"
                onClick={onFindDoctors}
              >
                Find doctors
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'skipped' && (
        <div className="summary-card">
          <h3 className="summary-heading">Report skipped</h3>
          <p className="helper-text">
            No report added. Your Screen 1 suggestion ({screen1Suggestion}) is
            kept.
          </p>

          <div className="action-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setMode('choose')}
            >
              Back
            </button>
            {onFindDoctors && (
              <button
                type="button"
                className="btn btn-primary btn-grow"
                onClick={onFindDoctors}
              >
                Find doctors
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
