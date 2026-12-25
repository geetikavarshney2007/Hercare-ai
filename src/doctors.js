export const SAMPLE_AREAS = ['Indiranagar', 'Koramangala', 'Jayanagar'];

export const SPECIALTIES = {
  GYNECOLOGIST: 'Gynecologist',
  GENERAL_PHYSICIAN: 'General Physician',
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const SCHEDULES = [
  {
    openDaysLabel: 'Mon–Sat',
    openDays: [1, 2, 3, 4, 5, 6],
    openFrom: '10:00',
    openTo: '14:00',
  },
  {
    openDaysLabel: 'Mon–Fri',
    openDays: [1, 2, 3, 4, 5],
    openFrom: '16:00',
    openTo: '20:00',
  },
  {
    openDaysLabel: 'Tue–Sun',
    openDays: [0, 2, 3, 4, 5, 6],
    openFrom: '09:30',
    openTo: '13:30',
  },
  {
    openDaysLabel: 'Mon–Sat',
    openDays: [1, 2, 3, 4, 5, 6],
    openFrom: '17:00',
    openTo: '20:30',
  },
  {
    openDaysLabel: 'Mon, Wed, Fri, Sat',
    openDays: [1, 3, 5, 6],
    openFrom: '11:00',
    openTo: '15:00',
  },
];

const ROSTER_TEMPLATES = {
  [SPECIALTIES.GYNECOLOGIST]: [
    {
      name: 'Dr. Meera Nair',
      gender: 'Female',
      clinicSuffix: 'Women Care Clinic',
      experience: '14 yrs exp',
      fee: 700,
    },
    {
      name: 'Dr. Ananya Sharma',
      gender: 'Female',
      clinicSuffix: 'Bloom Maternity & Gyn Centre',
      experience: '11 yrs exp',
      fee: 650,
    },
    {
      name: 'Dr. Kavita Deshmukh',
      gender: 'Female',
      clinicSuffix: 'Sakhi Health Clinic',
      experience: '9 yrs exp',
      fee: 600,
    },
    {
      name: 'Dr. Rajesh Kulkarni',
      gender: 'Male',
      clinicSuffix: 'CareWell Gynecology Clinic',
      experience: '16 yrs exp',
      fee: 750,
    },
    {
      name: 'Dr. Vikram Verma',
      gender: 'Male',
      clinicSuffix: 'Aarogya Women Clinic',
      experience: '10 yrs exp',
      fee: 600,
    },
  ],
  [SPECIALTIES.GENERAL_PHYSICIAN]: [
    {
      name: 'Dr. Priya Iyer',
      gender: 'Female',
      clinicSuffix: 'Family Health Centre',
      experience: '12 yrs exp',
      fee: 500,
    },
    {
      name: 'Dr. Neha Gupta',
      gender: 'Female',
      clinicSuffix: 'City Care Clinic',
      experience: '8 yrs exp',
      fee: 450,
    },
    {
      name: 'Dr. Sunita Rao',
      gender: 'Female',
      clinicSuffix: 'Swasthya Polyclinic',
      experience: '15 yrs exp',
      fee: 550,
    },
    {
      name: 'Dr. Arjun Menon',
      gender: 'Male',
      clinicSuffix: 'Neighborhood Clinic',
      experience: '13 yrs exp',
      fee: 500,
    },
    {
      name: 'Dr. Rohan Joshi',
      gender: 'Male',
      clinicSuffix: 'Pulse Medical Centre',
      experience: '9 yrs exp',
      fee: 450,
    },
  ],
};

export const DOCTORS = SAMPLE_AREAS.flatMap((area, areaIdx) =>
  Object.entries(ROSTER_TEMPLATES).flatMap(([specialty, templates]) =>
    templates.map((doc, docIdx) => {
      const schedule = SCHEDULES[(docIdx + areaIdx) % SCHEDULES.length];
      return {
        id: `${area.toLowerCase()}-${specialty
          .toLowerCase()
          .replace(/\s+/g, '-')}-${docIdx + 1}`,
        name: doc.name,
        gender: doc.gender,
        specialty,
        clinic: `${area} ${doc.clinicSuffix}`,
        area,
        experience: doc.experience,
        fee: doc.fee,
        openDaysLabel: schedule.openDaysLabel,
        openDays: schedule.openDays,
        openFrom: schedule.openFrom,
        openTo: schedule.openTo,
      };
    })
  )
);

export function resolveRecommendedSpecialty(briefingData, reportData) {
  if (reportData?.specialist?.primary === SPECIALTIES.GYNECOLOGIST) {
    return SPECIALTIES.GYNECOLOGIST;
  }
  if (briefingData?.result?.title === 'See a Gynecologist') {
    return SPECIALTIES.GYNECOLOGIST;
  }
  return SPECIALTIES.GENERAL_PHYSICIAN;
}

export function formatTime12h(hhmm) {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getTodayDateInputValue(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isDoctorOpenOnDate(doctor, dateStr) {
  if (!doctor || !dateStr) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  const dateObj = new Date(y, m - 1, d);
  return doctor.openDays.includes(dateObj.getDay());
}

export function getDayNameForDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return DAY_NAMES[dateObj.getDay()] || '';
}

/**
 * Generates 30-minute time slots strictly within [openFrom, openTo),
 * excluding any slot whose start time is already in the past for today.
 */
export function getAvailableTimeSlots(doctor, dateStr, now = new Date()) {
  if (!doctor || !dateStr || !isDoctorOpenOnDate(doctor, dateStr)) {
    return [];
  }

  const [startH, startM] = doctor.openFrom.split(':').map(Number);
  const [endH, endM] = doctor.openTo.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  const todayStr = getTodayDateInputValue(now);
  const isToday = dateStr === todayStr;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const slots = [];
  for (let mins = startMinutes; mins + 30 <= endMinutes; mins += 30) {
    if (isToday && mins <= currentMinutes) {
      continue;
    }
    const h = String(Math.floor(mins / 60)).padStart(2, '0');
    const m = String(mins % 60).padStart(2, '0');
    const value = `${h}:${m}`;
    slots.push({
      value,
      label: formatTime12h(value),
    });
  }

  return slots;
}
