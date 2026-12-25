import React, { useMemo, useState } from 'react';
import {
  DOCTORS,
  SAMPLE_AREAS,
  formatTime12h,
  getAvailableTimeSlots,
  getDayNameForDate,
  getTodayDateInputValue,
  isDoctorOpenOnDate,
  resolveRecommendedSpecialty,
} from './doctors.js';

export default function DoctorScreen({
  briefingData,
  reportData,
  initialBooking,
  onSaveBooking,
  onPrepareBriefing,
  onBack,
}) {
  const recommendedSpecialty = useMemo(
    () => resolveRecommendedSpecialty(briefingData, reportData),
    [briefingData, reportData]
  );

  const [selectedArea, setSelectedArea] = useState(
    initialBooking?.area || SAMPLE_AREAS[0]
  );
  const [genderFilter, setGenderFilter] = useState('All');
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(
    initialBooking || null
  );

  const filteredDoctors = useMemo(() => {
    return DOCTORS.filter((doc) => {
      if (doc.area !== selectedArea) return false;
      if (doc.specialty !== recommendedSpecialty) return false;
      if (genderFilter !== 'All' && doc.gender !== genderFilter) return false;
      return true;
    });
  }, [selectedArea, recommendedSpecialty, genderFilter]);

  const todayStr = getTodayDateInputValue();

  const isDateOpen = useMemo(() => {
    if (!bookingDoctor || !selectedDate) return false;
    return isDoctorOpenOnDate(bookingDoctor, selectedDate);
  }, [bookingDoctor, selectedDate]);

  const availableSlots = useMemo(() => {
    if (!bookingDoctor || !selectedDate) return [];
    return getAvailableTimeSlots(bookingDoctor, selectedDate);
  }, [bookingDoctor, selectedDate]);

  function openBookingFor(doctor) {
    setBookingDoctor(doctor);
    setSelectedDate(todayStr);
    setSelectedTime('');
  }

  function handleDateChange(nextDate) {
    setSelectedDate(nextDate);
    setSelectedTime('');
  }

  function handleConfirmBooking(event) {
    event.preventDefault();
    if (!bookingDoctor || !selectedDate || !selectedTime || !isDateOpen) {
      return;
    }

    const booking = {
      isDemo: true,
      doctorId: bookingDoctor.id,
      doctorName: bookingDoctor.name,
      gender: bookingDoctor.gender,
      specialty: bookingDoctor.specialty,
      clinic: bookingDoctor.clinic,
      area: bookingDoctor.area,
      date: selectedDate,
      time: selectedTime,
      timeLabel: formatTime12h(selectedTime),
      fee: bookingDoctor.fee,
      paymentNote: 'Pay at clinic',
      savedAt: new Date().toISOString(),
    };

    onSaveBooking(booking);
    setConfirmedBooking(booking);
    setBookingDoctor(null);
  }

  if (confirmedBooking) {
    return (
      <section className="step-section" aria-labelledby="booking-confirmed-title">
        <div className="screen-tag-row">
          <span className="progress-text">Step 3: Find doctors</span>
          <span className="sample-badge">Sample data for demo</span>
        </div>

        <div className="result-box result-general" role="status">
          <span className="result-kicker">Booking confirmed (demo)</span>
          <h2 id="booking-confirmed-title" className="result-title">
            {confirmedBooking.doctorName}
          </h2>
          <p className="result-reason">
            Demo only. No real appointment was made.
          </p>
        </div>

        <div className="summary-card">
          <h3 className="summary-heading">Appointment details</h3>
          <dl className="summary-list">
            <div className="summary-item">
              <dt>Doctor</dt>
              <dd>{confirmedBooking.doctorName}</dd>
            </div>
            <div className="summary-item">
              <dt>Clinic</dt>
              <dd>
                {confirmedBooking.clinic} ({confirmedBooking.area})
              </dd>
            </div>
            <div className="summary-item">
              <dt>Date</dt>
              <dd>{confirmedBooking.date}</dd>
            </div>
            <div className="summary-item">
              <dt>Time</dt>
              <dd>{confirmedBooking.timeLabel}</dd>
            </div>
            <div className="summary-item">
              <dt>Consultation fee</dt>
              <dd>
                ₹{confirmedBooking.fee} · {confirmedBooking.paymentNote}
              </dd>
            </div>
          </dl>
        </div>

        <div className="action-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setConfirmedBooking(null)}
          >
            Back
          </button>
          {onPrepareBriefing && (
            <button
              type="button"
              className="btn btn-primary btn-grow"
              onClick={onPrepareBriefing}
            >
              Prepare Briefing Sheet
            </button>
          )}
        </div>
      </section>
    );
  }

  if (bookingDoctor) {
    const canConfirm = Boolean(
      selectedDate && isDateOpen && selectedTime && selectedDate >= todayStr
    );

    return (
      <section className="step-section" aria-labelledby="book-slot-title">
        <div className="screen-tag-row">
          <span className="progress-text">Step 3: Book slot</span>
          <span className="sample-badge">Sample data for demo</span>
        </div>

        <h2 id="book-slot-title" className="question-label">
          {bookingDoctor.name}
        </h2>
        <p className="helper-text">
          {bookingDoctor.clinic} · ₹{bookingDoctor.fee} (Pay at clinic)
          <br />
          Open: {bookingDoctor.openDaysLabel},{' '}
          {formatTime12h(bookingDoctor.openFrom)}–
          {formatTime12h(bookingDoctor.openTo)}
        </p>

        <form onSubmit={handleConfirmBooking} className="booking-form">
          <div className="form-field">
            <label htmlFor="booking-date" className="size-edit-label">
              Choose date
            </label>
            <input
              id="booking-date"
              type="date"
              className="text-input"
              min={todayStr}
              value={selectedDate}
              onChange={(event) => handleDateChange(event.target.value)}
            />
          </div>

          {selectedDate && !isDateOpen && (
            <p className="error-message" role="alert">
              Clinic is closed on {getDayNameForDate(selectedDate)}. Open{' '}
              {bookingDoctor.openDaysLabel}.
            </p>
          )}

          {selectedDate && isDateOpen && (
            <div className="form-field">
              <span className="size-edit-label">Choose time slot</span>
              {availableSlots.length === 0 ? (
                <p className="helper-text">
                  No time slots left today. Please choose another open date.
                </p>
              ) : (
                <div className="slot-grid" role="group" aria-label="Time slots">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedTime === slot.value;
                    return (
                      <button
                        key={slot.value}
                        type="button"
                        className={`slot-btn ${
                          isSelected ? 'slot-btn-selected' : ''
                        }`}
                        onClick={() => setSelectedTime(slot.value)}
                        aria-pressed={isSelected}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="action-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setBookingDoctor(null)}
            >
              Back
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-grow"
              disabled={!canConfirm}
            >
              Confirm (demo)
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="step-section" aria-labelledby="doctors-title">
      <div className="screen-tag-row">
        <span className="progress-text">Step 3: Find doctors</span>
        <span className="sample-badge">Sample data for demo</span>
      </div>

      <h2 id="doctors-title" className="question-label">
        {recommendedSpecialty}s in {selectedArea}
      </h2>

      <div className="doctors-controls">
        <div className="form-field">
          <label htmlFor="area-select" className="size-edit-label">
            Area
          </label>
          <select
            id="area-select"
            className="text-input"
            value={selectedArea}
            onChange={(event) => setSelectedArea(event.target.value)}
          >
            {SAMPLE_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <span className="size-edit-label">
            Gender filter (महिला / पुरुष डॉक्टर)
          </span>
          <div className="filter-pills" role="group" aria-label="Doctor gender filter">
            {[
              { value: 'All', label: 'All' },
              { value: 'Female', label: 'Female (महिला डॉक्टर)' },
              { value: 'Male', label: 'Male (पुरुष डॉक्टर)' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                className={`filter-pill ${
                  genderFilter === option.value ? 'filter-pill-active' : ''
                }`}
                onClick={() => setGenderFilter(option.value)}
                aria-pressed={genderFilter === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="doctor-list">
        {filteredDoctors.map((doctor) => (
          <article key={doctor.id} className="doctor-card">
            <div className="doctor-info">
              <div className="doctor-name-row">
                <h3 className="doctor-name">{doctor.name}</h3>
                <span
                  className={`gender-tag ${
                    doctor.gender === 'Female'
                      ? 'gender-tag-female'
                      : 'gender-tag-male'
                  }`}
                >
                  {doctor.gender === 'Female'
                    ? 'Female · महिला'
                    : 'Male · पुरुष'}
                </span>
              </div>
              <p className="doctor-meta">{doctor.clinic}</p>
              <p className="doctor-meta">
                {doctor.area} · {doctor.experience}
              </p>
              <p className="doctor-meta">
                <strong>₹{doctor.fee}</strong> · Pay at clinic
              </p>
              <p className="doctor-hours">
                Open: {doctor.openDaysLabel}, {formatTime12h(doctor.openFrom)}–
                {formatTime12h(doctor.openTo)}
              </p>
            </div>

            <div className="doctor-action">
              <button
                type="button"
                className="btn btn-primary doctor-book-btn"
                onClick={() => openBookingFor(doctor)}
              >
                Book
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="action-row">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Back
        </button>
        {onPrepareBriefing && (
          <button
            type="button"
            className="btn btn-primary btn-grow"
            onClick={onPrepareBriefing}
          >
            Prepare Briefing Sheet
          </button>
        )}
      </div>
    </section>
  );
}
