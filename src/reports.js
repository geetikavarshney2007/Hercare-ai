export const SAMPLE_REPORTS = [
  {
    id: 'normal',
    label: 'Normal pelvic ultrasound',
    findingsText: 'No significant abnormality seen.',
    hasEditableSize: false,
    defaultSize: '',
  },
  {
    id: 'fibroid',
    label: 'Fibroid (रसौली)',
    findingsText: 'Intramural, anterior wall',
    hasEditableSize: true,
    defaultSize: '32 x 28 mm',
    sizeLabel: 'Fibroid size',
  },
  {
    id: 'pcos',
    label: 'PCOS / PCOD',
    findingsText:
      'Both ovaries show multiple small follicles, polycystic ovarian morphology.',
    hasEditableSize: false,
    defaultSize: '',
  },
];

export function getSampleReportById(id) {
  return SAMPLE_REPORTS.find((item) => item.id === id) || null;
}

export function getReportSummary(reportId, sizeText, lang = 'en') {
  const cleanSize = (sizeText || '').trim();

  if (reportId === 'normal') {
    return lang === 'hi'
      ? 'इस रिपोर्ट में कोई बड़ी समस्या नहीं दिखी है। अगर लक्षण बने रहें, तो भी डॉक्टर को ज़रूर दिखाएं।'
      : 'No major problem seen in this report. If symptoms continue, still see a doctor.';
  }

  if (reportId === 'fibroid') {
    const displaySize = cleanSize || '32 x 28 mm';
    return lang === 'hi'
      ? `रसौली का आकार: ${displaySize}। रसौली आमतौर पर कैंसर नहीं होती। इलाज की ज़रूरत है या नहीं, यह डॉक्टर तय करेंगे।`
      : `Fibroid size: ${displaySize}. Fibroids are usually not cancer. The doctor decides if treatment is needed.`;
  }

  if (reportId === 'pcos') {
    return lang === 'hi'
      ? 'दोनों ओवरी में कई छोटे फॉलिकल दिखे हैं। केवल अल्ट्रासाउंड से PCOS की पुष्टि नहीं होती; डॉक्टर आपके लक्षण और जांच देखकर बताएंगे।'
      : 'Multiple small follicles are seen in both ovaries. An ultrasound alone does not confirm PCOS; a doctor will check your symptoms and tests.';
  }

  return '';
}

const SAMPLE_GUIDE_INFO = {
  normal: {
    en: {
      whatIsIt: 'No major abnormality seen in this scan.',
      causes: null,
      problems:
        'A normal scan does not rule out every problem; if symptoms continue, see a doctor.',
      questions: [
        'What else could be causing my symptoms?',
        'Do I need any blood or hormone tests?',
        'When should I follow up if symptoms continue?',
      ],
      note: 'General information, not a diagnosis.',
    },
    hi: {
      whatIsIt: 'इस स्कैन में कोई बड़ी गड़बड़ी नहीं दिखी है।',
      causes: null,
      problems:
        'सामान्य स्कैन का मतलब यह नहीं है कि कोई समस्या नहीं हो सकती; अगर लक्षण बने रहें, तो डॉक्टर को दिखाएं।',
      questions: [
        'मेरे लक्षणों का और क्या कारण हो सकता है?',
        'क्या मुझे खून या हार्मोन की कोई जांच करानी चाहिए?',
        'अगर लक्षण बने रहें, तो मुझे दोबारा कब दिखाना चाहिए?',
      ],
      note: 'सामान्य जानकारी, यह निदान (diagnosis) नहीं है।',
    },
  },
  fibroid: {
    en: {
      whatIsIt:
        'A growth of muscle tissue in or on the uterus, usually not cancer.',
      causes:
        'Exact cause is unknown; hormones and family history are linked.',
      problems:
        'Heavy periods, pelvic pressure, frequent urination; some have no symptoms.',
      questions: [
        'Does this fibroid need treatment now or only regular watching?',
        'Could this be causing my bleeding or pain?',
        'What are my options if symptoms worsen?',
      ],
      note: 'General information, not a diagnosis.',
    },
    hi: {
      whatIsIt:
        'गर्भाशय (बच्चेदानी) में या उसके ऊपर मांसपेशी की गांठ, जो आमतौर पर कैंसर नहीं होती।',
      causes:
        'सटीक कारण ज्ञात नहीं है; हार्मोन और परिवार में इतिहास से इसका संबंध है।',
      problems:
        'ज़्यादा ब्लीडिंग, पेट के निचले हिस्से में दबाव, बार-बार पेशाब आना; कुछ लोगों में कोई लक्षण नहीं होते।',
      questions: [
        'क्या इस रसौली का अभी इलाज ज़रूरी है या सिर्फ निगरानी काफी है?',
        'क्या मेरी ब्लीडिंग या दर्द की वजह यही रसौली है?',
        'अगर लक्षण बढ़ें, तो मेरे पास क्या विकल्प हैं?',
      ],
      note: 'सामान्य जानकारी, यह निदान (diagnosis) नहीं है।',
    },
  },
  pcos: {
    en: {
      whatIsIt:
        'A hormone condition; "PCOD" is often used for it in India. An ultrasound alone does not confirm PCOS.',
      causes:
        'Exact cause is unknown; insulin resistance, higher androgen hormones, and family history are linked.',
      problems:
        'Irregular periods, acne, extra hair, weight gain, difficulty getting pregnant.',
      questions: [
        'Do my symptoms and blood tests match PCOS?',
        'Which hormone or sugar tests should I get?',
        'What lifestyle steps or treatment should I start?',
      ],
      note: 'General information, not a diagnosis.',
    },
    hi: {
      whatIsIt:
        'यह एक हार्मोन से जुड़ी स्थिति है; भारत में इसके लिए अक्सर "PCOD" शब्द इस्तेमाल होता है। केवल अल्ट्रासाउंड से PCOS की पुष्टि नहीं होती।',
      causes:
        'सटीक कारण ज्ञात नहीं है; इंसुलिन रेजिस्टेंस, एंड्रोजन हार्मोन का बढ़ना और परिवार में इतिहास से इसका संबंध है।',
      problems:
        'अनियमित पीरियड्स, मुंहासे, चेहरे या शरीर पर ज़्यादा बाल, वजन बढ़ना, गर्भधारण में कठिनाई।',
      questions: [
        'क्या मेरे लक्षण और खून की जांच PCOS से मेल खाते हैं?',
        'मुझे कौन-सी हार्मोन या शुगर की जांच करानी चाहिए?',
        'मुझे जीवनशैली में क्या बदलाव या इलाज शुरू करना चाहिए?',
      ],
      note: 'सामान्य जानकारी, यह निदान (diagnosis) नहीं है।',
    },
  },
};

export function getSampleGuideInfo(reportId, lang = 'en') {
  const entry = SAMPLE_GUIDE_INFO[reportId];
  if (!entry) return null;
  return entry[lang === 'hi' ? 'hi' : 'en'];
}

export function getSpecialistSuggestion(reportId, screen1Suggestion) {
  if (reportId === 'fibroid' || reportId === 'pcos') {
    return {
      primary: 'Gynecologist',
      keptScreen1Suggestion: null,
    };
  }

  return {
    primary: screen1Suggestion || 'General Physician or Gynecologist',
    keptScreen1Suggestion: screen1Suggestion || null,
  };
}
