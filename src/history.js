const STORAGE_KEY = 'hercare_report_history_v1';

function monthsAgoDateString(monthsAgo) {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth() - monthsAgo,
    now.getDate()
  );
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayDateString() {
  return monthsAgoDateString(0);
}

function normalizeText(value) {
  return String(value || '').trim();
}

export function getTargetProblemKey(reportData) {
  if (reportData?.status === 'sample') {
    if (reportData.sampleId === 'pcos') return 'pcos';
    if (reportData.sampleId === 'fibroid') return 'fibroid';
    if (reportData.sampleId === 'normal') return 'normal';
  }
  return 'fibroid';
}

export function buildSampleHistoryForProblem(problemKey) {
  const key = problemKey === 'pcos' ? 'pcos' : 'fibroid';

  if (key === 'pcos') {
    return [
      {
        id: 'sample-pcos-4m',
        date: monthsAgoDateString(4),
        title: 'PCOS / PCOD',
        findings:
          'Repeat pelvic scan: multiple small follicles seen in both ovaries.',
        advice: 'Bring your cycle calendar and lab results to your next visit.',
        medicines: 'Sample Supplement C (once daily after meal)',
        problemKey: 'pcos',
        isSample: true,
        source: 'sample',
      },
      {
        id: 'sample-pcos-8m',
        date: monthsAgoDateString(8),
        title: 'PCOS / PCOD',
        findings:
          'Follow-up visit for irregular cycles; similar follicle pattern noted.',
        advice: 'Continue daily walking and follow up with hormone tests.',
        medicines: 'Sample Cycle Support Capsule (as advised)',
        problemKey: 'pcos',
        isSample: true,
        source: 'sample',
      },
      {
        id: 'sample-pcos-12m',
        date: monthsAgoDateString(12),
        title: 'PCOS / PCOD',
        findings:
          'Both ovaries show multiple small follicles, polycystic ovarian morphology.',
        advice: 'Track period dates and maintain regular sleep and meals.',
        medicines: 'Sample Vitamin D Drop (once weekly)',
        problemKey: 'pcos',
        isSample: true,
        source: 'sample',
      },
    ];
  }

  // Fibroid set (also default when there is no matching report)
  return [
    {
      id: 'sample-fibroid-4m',
      date: monthsAgoDateString(4),
      title: 'Fibroid (रसौली)',
      findings: 'Intramural, anterior wall, 29 x 25 mm',
      sizeText: '29 x 25 mm',
      advice: 'Bring previous scans to your next gynecology visit.',
      medicines: 'Sample Comfort Tablet B (only if needed)',
      problemKey: 'fibroid',
      isSample: true,
      source: 'sample',
    },
    {
      id: 'sample-fibroid-8m',
      date: monthsAgoDateString(8),
      title: 'Fibroid (रसौली)',
      findings: 'Intramural, anterior wall, 26 x 22 mm',
      sizeText: '26 x 22 mm',
      advice: 'Continue tracking cycle days and follow up in 4 months.',
      medicines: 'Sample Supplement A (once daily)',
      problemKey: 'fibroid',
      isSample: true,
      source: 'sample',
    },
    {
      id: 'sample-fibroid-12m',
      date: monthsAgoDateString(12),
      title: 'Fibroid (रसौली)',
      findings: 'Intramural, anterior wall, 22 x 18 mm',
      sizeText: '22 x 18 mm',
      advice: 'Repeat ultrasound in 4 months to check size.',
      medicines: 'Sample Iron-Folic Capsule (once daily)',
      problemKey: 'fibroid',
      isSample: true,
      source: 'sample',
    },
  ];
}

function makeDedupeKey(item) {
  return [
    normalizeText(item.date),
    normalizeText(item.title).toLowerCase(),
    normalizeText(item.findings).toLowerCase(),
    Boolean(item.isSample),
  ].join('|');
}

export function sortReportsNewestFirst(items = []) {
  return [...items].sort((a, b) => {
    const dateCompare = normalizeText(b.date).localeCompare(
      normalizeText(a.date)
    );
    if (dateCompare !== 0) return dateCompare;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

export function loadHistory() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortReportsNewestFirst(parsed);
  } catch {
    return [];
  }
}

export function saveHistory(items) {
  try {
    const sorted = sortReportsNewestFirst(items);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    return sorted;
  } catch {
    return sortReportsNewestFirst(items);
  }
}

export function addReportToHistory(existingItems, newItem) {
  const cleanItem = {
    id:
      newItem.id ||
      `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: normalizeText(newItem.date) || getTodayDateString(),
    title: normalizeText(newItem.title) || 'Report',
    findings: normalizeText(newItem.findings),
    sizeText: normalizeText(newItem.sizeText),
    advice: normalizeText(newItem.advice),
    medicines: normalizeText(newItem.medicines),
    problemKey: newItem.problemKey || '',
    isSample: Boolean(newItem.isSample),
    source: newItem.source || 'manual',
    createdAt: newItem.createdAt || Date.now(),
  };

  const newKey = makeDedupeKey(cleanItem);
  const alreadyExists = existingItems.some(
    (item) => makeDedupeKey(item) === newKey
  );

  if (alreadyExists) {
    return sortReportsNewestFirst(existingItems);
  }

  return saveHistory([cleanItem, ...existingItems]);
}

/**
 * Loads 3 older sample reports for the same problem as today's report
 * (or the fibroid set if no matching report), replacing earlier sample
 * history entries while keeping user-added reports and today's report.
 */
export function loadSampleHistoryForProblem(existingItems, reportData) {
  const targetKey =
    reportData?.status === 'sample' && reportData.sampleId === 'pcos'
      ? 'pcos'
      : 'fibroid';

  const keptItems = existingItems.filter(
    (item) => !(item.isSample && item.source === 'sample')
  );

  const newSamples = buildSampleHistoryForProblem(targetKey);
  const seenKeys = new Set(keptItems.map(makeDedupeKey));
  const merged = [...keptItems];

  for (const sample of newSamples) {
    const key = makeDedupeKey(sample);
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      merged.push({ ...sample, createdAt: Date.now() });
    }
  }

  return saveHistory(merged);
}

export function clearAllHistory() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

/**
 * Converts a confirmed Screen 2 report (sample or uploaded with consent) into
 * a text-only history entry (no files) for localStorage.
 */
export function buildTodayReportEntry(reportData) {
  if (!reportData) return null;

  if (reportData.status === 'sample' && reportData.findingsConfirmed) {
    const findingsParts = [reportData.findingsText];
    if (reportData.editedSize) {
      findingsParts.push(reportData.editedSize);
    }
    return {
      date: getTodayDateString(),
      title: reportData.sampleLabel || 'Sample report',
      findings: findingsParts.filter(Boolean).join(', '),
      sizeText: reportData.editedSize || '',
      advice: '',
      medicines: '',
      problemKey: reportData.sampleId || '',
      isSample: true,
      source: 'today-sample',
    };
  }

  if (reportData.status === 'uploaded' && reportData.consentGiven) {
    return {
      date: getTodayDateString(),
      title: 'Uploaded report',
      findings: `File name: ${reportData.fileName} (report reading coming soon)`,
      sizeText: '',
      advice: '',
      medicines: '',
      problemKey: 'uploaded',
      isSample: false,
      source: 'today-upload',
    };
  }

  return null;
}

function extractSizeInfo(item) {
  const sourceText = `${item.sizeText || ''} ${item.findings || ''}`;
  const twoDimMatch = sourceText.match(
    /(\d+(?:\.\d+)?)\s*(?:x|×)\s*(\d+(?:\.\d+)?)\s*mm/i
  );
  if (twoDimMatch) {
    const a = Number(twoDimMatch[1]);
    const b = Number(twoDimMatch[2]);
    return {
      sizeLabel: `${twoDimMatch[1]} x ${twoDimMatch[2]} mm`,
      largestMm: Math.max(a, b),
    };
  }

  const singleMatch = sourceText.match(/(\d+(?:\.\d+)?)\s*mm/i);
  if (singleMatch) {
    return {
      sizeLabel: `${singleMatch[1]} mm`,
      largestMm: Number(singleMatch[1]),
    };
  }

  return null;
}

function computeMonthSpan(olderDateStr, newerDateStr) {
  const [y1, m1] = olderDateStr.split('-').map(Number);
  const [y2, m2] = newerDateStr.split('-').map(Number);
  if (!y1 || !m1 || !y2 || !m2) return 0;
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1));
}

export function getSameProblemReports(history = [], reportData) {
  const targetKey = getTargetProblemKey(reportData);
  const hasMatchingTyped = history.some(
    (item) => item.problemKey === targetKey
  );
  const activeKey = hasMatchingTyped ? targetKey : 'fibroid';

  const matched = history.filter(
    (item) =>
      item.problemKey === activeKey ||
      (!item.problemKey && item.source === 'manual')
  );

  return {
    problemKey: activeKey,
    reports: sortReportsNewestFirst(matched).slice(0, 4),
  };
}

/**
 * Builds the "Summary of last 4 reports" for the same problem.
 * For fibroids, includes a date & size table and calculates largest side
 * change from saved sizes without judging better/worse or diagnosing.
 */
export function buildSameProblemSummary(history = [], reportData) {
  const { problemKey, reports } = getSameProblemReports(history, reportData);

  if (reports.length === 0) {
    return {
      problemKey,
      reports: [],
      fibroidRows: [],
      fibroidChangeLine: '',
      textSummary: 'No reports saved for this problem yet.',
    };
  }

  if (problemKey === 'fibroid') {
    const fibroidRows = reports.map((item) => {
      const parsed = extractSizeInfo(item);
      return {
        id: item.id,
        date: item.date,
        sizeLabel: parsed ? parsed.sizeLabel : 'Not listed',
        largestMm: parsed ? parsed.largestMm : null,
      };
    });

    const withSizesChronological = [...fibroidRows]
      .filter((row) => row.largestMm !== null)
      .sort((a, b) => a.date.localeCompare(b.date));

    let fibroidChangeLine = 'Discuss these measurements with your doctor.';
    if (withSizesChronological.length >= 2) {
      const first = withSizesChronological[0];
      const last = withSizesChronological[withSizesChronological.length - 1];
      const months = computeMonthSpan(first.date, last.date);
      const spanText =
        months > 0 ? `over ${months} months` : 'across saved dates';
      fibroidChangeLine = `Largest side: ${first.largestMm} mm → ${last.largestMm} mm ${spanText}. Discuss this change with your doctor.`;
    }

    return {
      problemKey,
      reports,
      fibroidRows,
      fibroidChangeLine,
      textSummary: fibroidChangeLine,
    };
  }

  const snippets = reports.map(
    (item) => `${item.date}: ${item.findings || item.title}`
  );
  return {
    problemKey,
    reports,
    fibroidRows: [],
    fibroidChangeLine: '',
    textSummary: `${snippets.join(' | ')}. Discuss this change with your doctor.`,
  };
}
