import React, { useState, useMemo, useEffect } from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { Appointment, Module, Patient } from '../../types';
import { PROVIDERS, TREATMENTS } from '../../constants';
import AppointmentSymbolsGuide from '../ui/AppointmentSymbolsGuide';

interface AppointmentBookProps {
  setActiveModule: (module: Module) => void;
}

// --- Helper Components ---

const AppointmentIcons: React.FC<{ appointment: Appointment; patient: Patient | undefined; isConflict: boolean }> = ({ appointment, patient, isConflict }) => {
  if (!patient) return null;

  const { hasNote, insuranceEligibility, labCase } = appointment;
  const hasMedicalAlert = patient.medicalHistory.length > 0 && patient.medicalHistory[0] !== 'None';
  const hasPatientAlert = patient.patientAlerts && patient.patientAlerts.length > 0;

  return (
    <div className="flex items-center space-x-1 text-xs mt-1">
        {isConflict && <span title="Scheduling Conflict" className="text-base">🔥</span>}
        {hasNote && <span title="Has Note">🎵</span>}
        {appointment.isNewPatient && <span className="font-bold text-black" title="New Patient">NP</span>}
        {insuranceEligibility === 'issue' && <span title="Insurance Issue" className="w-4 h-4 flex items-center justify-center font-bold text-xs text-yellow-800 bg-yellow-200 border border-yellow-400">E</span>}
        {insuranceEligibility === 'pending' && <span title="Insurance Pending"  className="w-4 h-4 flex items-center justify-center font-bold text-xs text-blue-800 bg-blue-200 border border-blue-400">E</span>}
        {labCase === 'sent' && <span title="Lab Case Sent" className="w-4 h-4 flex items-center justify-center font-bold text-xs text-red-800 bg-transparent border-2 border-red-600">L</span>}
        {labCase === 'received' && <span title="Lab Case Received" className="w-4 h-4 flex items-center justify-center font-bold text-xs text-white bg-red-600 border border-red-800">L</span>}
        {hasMedicalAlert && <span title="Medical Alert" className="w-4 h-4 flex items-center justify-center font-bold text-white bg-red-500 border border-red-700">+</span>}
        {hasPatientAlert && <span title="Patient Alert" className="text-yellow-500 text-lg">▼</span>}
    </div>
  );
};

const AppointmentTooltip: React.FC<{ appointment: Appointment; patient: Patient; position: { x: number; y: number } }> = ({ appointment, patient, position }) => {
    const calculateAge = (dob: string) => {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    };

    const style: React.CSSProperties = {
        position: 'fixed',
        top: position.y + 10,
        left: position.x + 10,
        zIndex: 50,
        pointerEvents: 'none',
    };

    return (
        <div style={style} className="w-64 bg-gray-800 text-white p-3 rounded-lg shadow-xl text-xs">
            <div className="font-bold text-base mb-2 pb-2 border-b border-gray-600">
                {patient.lastName}, {patient.firstName}
                <span className="font-normal text-sm text-gray-300 ml-2">(#{patient.chartNumber})</span>
            </div>
            <div className="space-y-1">
                <p><strong>DOB:</strong> {patient.dob} ({calculateAge(patient.dob)}y)</p>
                <p><strong>Provider:</strong> {appointment.provider}</p>
                <p><strong>Time:</strong> {appointment.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({appointment.duration} min)</p>
                <p><strong>Treatment:</strong> {appointment.treatment}</p>
                {appointment.status && <p><strong>Status:</strong> <span className="font-semibold px-2 py-0.5 bg-gray-600 rounded-full">{appointment.status}</span></p>}
                {appointment.primaryInsuranceId && patient.primaryInsurance?.policyNumber === appointment.primaryInsuranceId && <p><strong>Pri Ins (Apt):</strong> {patient.primaryInsurance.company}</p>}
                {appointment.secondaryInsuranceId && patient.secondaryInsurance?.policyNumber === appointment.secondaryInsuranceId && <p><strong>Sec Ins (Apt):</strong> {patient.secondaryInsurance.company}</p>}
                {patient.medicalAlerts && patient.medicalAlerts.length > 0 && (
                    <p className="p-1 bg-red-500 rounded font-bold">🚨 MEDICAL ALERT: {patient.medicalAlerts.join(', ')}</p>
                )}
                 {patient.patientAlerts && patient.patientAlerts.length > 0 && (
                    <p className="p-1 bg-yellow-500 text-black rounded font-bold">🗣️ PATIENT ALERT: {patient.patientAlerts.join(', ')}</p>
                )}
            </div>
        </div>
    );
};

const NewAppointmentModal: React.FC<{
  slotData: { startTime: Date; operatory: number };
  onClose: () => void;
  onSave: (newAppointment: Omit<Appointment, 'id' | 'color'>) => void;
}> = ({ slotData, onClose, onSave }) => {
    const { state } = useSimulationContext();
    const [patientId, setPatientId] = useState('');
    const [provider, setProvider] = useState(PROVIDERS[0]);
    const [reason, setReason] = useState('Initial');
    const [treatment, setTreatment] = useState('');
    const [duration, setDuration] = useState(60);
    const [notes, setNotes] = useState('');
    const [primaryInsuranceId, setPrimaryInsuranceId] = useState('none');
    const [secondaryInsuranceId, setSecondaryInsuranceId] = useState('none');

    const sortedPatients = useMemo(() =>
        [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName)),
    [state.patients]);
    
    const selectedPatientForModal = useMemo(() => patientId ? state.patients.find(p => p.id === Number(patientId)) : null, [patientId, state.patients]);

    useEffect(() => {
        setTreatment('');
    }, [reason]);
    
    useEffect(() => {
        if (selectedPatientForModal) {
            setPrimaryInsuranceId(selectedPatientForModal.primaryInsurance?.isActive ? selectedPatientForModal.primaryInsurance.policyNumber : 'none');
            setSecondaryInsuranceId(selectedPatientForModal.secondaryInsurance?.isActive ? selectedPatientForModal.secondaryInsurance.policyNumber : 'none');
        } else {
            setPrimaryInsuranceId('none');
            setSecondaryInsuranceId('none');
        }
    }, [selectedPatientForModal]);


    const handleSave = () => {
        if (!patientId) {
            alert('Please select a patient.');
            return;
        }
        const selectedTreatment = TREATMENTS.find(t => t.name === treatment);
        onSave({
            patientId: Number(patientId),
            startTime: slotData.startTime,
            operatory: slotData.operatory,
            duration,
            provider,
            treatment: treatment || reason,
            reason: reason as 'Initial' | 'Tx' | 'Misc',
            procedureCode: selectedTreatment?.code,
            fee: selectedTreatment?.fee,
            status: 'FIRM',
            statusText: 'General',
            notes,
            hasNote: notes.trim().length > 0,
            appointmentType: 'Fixed',
            scheduleType: 'Fixed',
            primaryInsuranceId: primaryInsuranceId !== 'none' ? primaryInsuranceId : undefined,
            secondaryInsuranceId: secondaryInsuranceId !== 'none' ? secondaryInsuranceId : undefined,
        });
    };

    const REASONS = ['Initial', 'Tx', 'Misc'];
    const showTreatmentDropdown = reason === 'Initial' || reason === 'Tx';
    const treatmentLabel = reason === 'Initial' ? 'Initial Reason' : 'Treatment';

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <h2 className="text-xl font-bold text-gray-800 mb-4">New Appointment</h2>
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                        Booking for <span className="font-semibold">{slotData.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span> in <span className="font-semibold">OP-{slotData.operatory}</span>
                    </p>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Patient</label>
                        <select
                            value={patientId}
                            onChange={(e) => setPatientId(e.target.value)}
                            className="input-field"
                        >
                            <option value="" disabled>Select a patient...</option>
                            {sortedPatients.map(p => (
                                <option key={p.id} value={p.id}>
                                    {p.lastName}, {p.firstName}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Primary Insurance</label>
                        <select
                            value={primaryInsuranceId}
                            onChange={(e) => setPrimaryInsuranceId(e.target.value)}
                            className="input-field"
                            disabled={!selectedPatientForModal?.primaryInsurance?.isActive}
                        >
                            <option value="none">None</option>
                            {selectedPatientForModal?.primaryInsurance?.isActive && (
                                <option value={selectedPatientForModal.primaryInsurance.policyNumber}>
                                    {selectedPatientForModal.primaryInsurance.company}
                                </option>
                            )}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Secondary Insurance</label>
                        <select
                            value={secondaryInsuranceId}
                            onChange={(e) => setSecondaryInsuranceId(e.target.value)}
                            className="input-field"
                            disabled={!selectedPatientForModal?.secondaryInsurance?.isActive}
                        >
                            <option value="none">None</option>
                            {selectedPatientForModal?.secondaryInsurance?.isActive && (
                                <option value={selectedPatientForModal.secondaryInsurance.policyNumber}>
                                    {selectedPatientForModal.secondaryInsurance.company}
                                </option>
                            )}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Provider</label>
                        <select value={provider} onChange={e => setProvider(e.target.value)} className="input-field">
                            {PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Reason</label>
                        <select value={reason} onChange={e => setReason(e.target.value)} className="input-field">
                            {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    {showTreatmentDropdown && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">{treatmentLabel}</label>
                            <select value={treatment} onChange={e => setTreatment(e.target.value)} className="input-field">
                                <option value="" disabled>Select...</option>
                                {TREATMENTS.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
                            </select>
                        </div>
                    )}
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
                        <input type="number" step="10" value={duration} onChange={e => setDuration(Number(e.target.value))} className="input-field" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Notes</label>
                        <textarea value={notes} onChange={e => setNotes(e.target.value)} className="input-field h-20" />
                    </div>
                </div>
                <div className="mt-6 flex justify-end space-x-3">
                    <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
                    <button type="button" onClick={handleSave} disabled={!patientId} className="btn-primary">Save Appointment</button>
                </div>
            </div>
        </div>
    );
};

const AppointmentActionMenu: React.FC<{
    menu: { appointment: Appointment; position: { x: number; y: number } };
    onClose: () => void;
    onDelete: (id: string) => void;
    onPin: (id: string) => void;
}> = ({ menu, onClose, onDelete, onPin }) => {
    const style: React.CSSProperties = {
        position: 'fixed',
        top: menu.position.y,
        left: menu.position.x,
        zIndex: 50,
    };

    return (
        <div style={style} className="bg-white rounded-md shadow-lg border text-sm animate-fade-in-fast" onClick={e => e.stopPropagation()}>
            <ul className="py-1">
                <li><button onClick={() => onPin(menu.appointment.id)} className="w-full text-left px-4 py-2 hover:bg-gray-100">Move to Pinboard</button></li>
                <li><button onClick={() => onDelete(menu.appointment.id)} className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50">Delete Appointment</button></li>
            </ul>
        </div>
    );
};

const Pinboard: React.FC<{ onDragStart: (e: React.DragEvent, appointment: Appointment) => void }> = ({ onDragStart }) => {
    const { state } = useSimulationContext();
    const getPatient = (id: number) => state.patients.find(p => p.id === id);

    return (
        <div className="h-28 bg-gray-200 border-t-2 border-gray-300 p-2 flex-shrink-0">
            <h3 className="text-xs font-bold text-gray-600 mb-1">Pinboard (for moving appointments)</h3>
            <div className="flex space-x-2 overflow-x-auto h-full pb-2">
                {state.pinboardAppointments.length === 0 ? (
                    <div className="flex items-center justify-center w-full h-full text-xs text-gray-500">Click an appointment and select "Move to Pinboard" to move it to another day.</div>
                ) : (
                    state.pinboardAppointments.map(apt => {
                        const patient = getPatient(apt.patientId);
                        return (
                            <div
                                key={apt.id}
                                draggable
                                onDragStart={(e) => onDragStart(e, apt)}
                                className={`p-1 rounded-md text-xs w-32 flex-shrink-0 cursor-grab active:cursor-grabbing ${apt.color} text-gray-800 shadow-md`}
                            >
                                <div className="font-bold truncate">{patient?.lastName}, {patient?.firstName}</div>
                                <div className="truncate text-gray-600">{apt.treatment}</div>
                                <div className="text-gray-700">{apt.duration} min</div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};


// --- Main Component ---

const AppointmentBook: React.FC<AppointmentBookProps> = ({ setActiveModule }) => {
  const { state, dispatch } = useSimulationContext();
  const [currentDate, setCurrentDate] = useState(new Date('2025-11-13T12:00:00Z'));
  const [tooltip, setTooltip] = useState<{ content: Appointment, patient: Patient, position: { x: number, y: number } } | null>(null);
  const [newAppointmentSlot, setNewAppointmentSlot] = useState<{ startTime: Date, operatory: number } | null>(null);
  const [actionMenu, setActionMenu] = useState<{ appointment: Appointment, position: { x: number, y: number } } | null>(null);
  const [isSymbolsGuideOpen, setIsSymbolsGuideOpen] = useState(false);

  useEffect(() => {
    const closeMenu = () => setActionMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const appointmentsForDate = useMemo(() => {
    const dateStr = currentDate.toISOString().split('T')[0];
    return state.appointments.filter(
      (apt) => apt.startTime.toISOString().startsWith(dateStr)
    );
  }, [currentDate, state.appointments]);
  
  const conflictingAppointmentIds = useMemo(() => {
    const conflicts = new Set<string>();
    
    // O(n^2) check, but for a single day's appointments, this is fine.
    for (let i = 0; i < appointmentsForDate.length; i++) {
        for (let j = i + 1; j < appointmentsForDate.length; j++) {
            const aptA = appointmentsForDate[i];
            const aptB = appointmentsForDate[j];

            const startA = aptA.startTime.getTime();
            const endA = startA + aptA.duration * 60 * 1000;
            const startB = aptB.startTime.getTime();
            const endB = startB + aptB.duration * 60 * 1000;

            const isOverlapping = startA < endB && endA > startB;

            if (isOverlapping) {
                // Check for operatory conflict OR provider conflict
                if (aptA.operatory === aptB.operatory || aptA.provider === aptB.provider) {
                    conflicts.add(aptA.id);
                    conflicts.add(aptB.id);
                }
            }
        }
    }
    return conflicts;
  }, [appointmentsForDate]);

  const operatories = useMemo(() => {
      const ops = new Set<number>();
      state.appointments.forEach(a => ops.add(a.operatory));
      [1,2,3,4,5,7,8].forEach(op => ops.add(op));
      return Array.from(ops).sort((a,b) => a-b);
  }, [state.appointments]);

  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = 7; hour < 18; hour++) { // Extended hours from 7am to 6pm
        for (let minute = 0; minute < 60; minute += 10) {
             slots.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`);
        }
    }
    return slots;
  }, []);

  const getAppointmentCoveringSlot = (operatory: number, time: string) => {
    const [hour, minute] = time.split(':').map(Number);
    const slotTime = new Date(currentDate);
    slotTime.setUTCHours(hour, minute, 0, 0);

    return appointmentsForDate.find(apt => {
        if (apt.operatory !== operatory) return false;
        const aptStart = apt.startTime.getTime();
        const aptEnd = aptStart + apt.duration * 60 * 1000;
        return slotTime.getTime() >= aptStart && slotTime.getTime() < aptEnd;
    });
  };
  
  const getPatient = (id: number) => state.patients.find(p => p.id === id);

  const handleAppointmentHover = (e: React.MouseEvent, appointment: Appointment) => {
    const patient = getPatient(appointment.patientId);
    if (patient && !actionMenu) {
        setTooltip({ content: appointment, patient, position: { x: e.clientX, y: e.clientY } });
    }
  };

  const handleAppointmentMouseLeave = () => setTooltip(null);
  const handleAppointmentClick = (e: React.MouseEvent, appointment: Appointment) => {
      e.stopPropagation();
      setTooltip(null);
      setActionMenu({ appointment, position: { x: e.clientX, y: e.clientY } });
  };

  const handleSlotClick = (operatory: number, time: string) => {
    const [hour, minute] = time.split(':').map(Number);
    const startTime = new Date(currentDate);
    startTime.setUTCHours(hour, minute, 0, 0);
    setNewAppointmentSlot({ startTime, operatory });
  };

  const handleSaveAppointment = (newAppointment: Omit<Appointment, 'id' | 'color'>) => {
    dispatch({ type: 'SCHEDULE_APPOINTMENT', payload: { ...newAppointment, id: `apt${Date.now()}`, color: 'bg-cyan-300' } });
    dispatch({ type: 'ADD_TOAST', payload: { message: 'Appointment booked successfully!', type: 'success' } });
    setNewAppointmentSlot(null);
  };

  const handleDeleteAppointment = (id: string) => {
    if(window.confirm('Are you sure you want to delete this appointment?')) {
        dispatch({ type: 'DELETE_APPOINTMENT', payload: id });
        dispatch({ type: 'ADD_TOAST', payload: { message: 'Appointment deleted.', type: 'info' } });
        setActionMenu(null);
    }
  };

  const handlePinAppointment = (id: string) => {
    dispatch({ type: 'PIN_APPOINTMENT', payload: id });
    dispatch({ type: 'ADD_TOAST', payload: { message: 'Appointment moved to pinboard.', type: 'info' } });
    setActionMenu(null);
  };

  const handleDragStart = (e: React.DragEvent, appointment: Appointment, source: 'calendar' | 'pinboard') => {
      e.dataTransfer.setData('appointmentId', appointment.id);
      e.dataTransfer.setData('source', source);
      setActionMenu(null);
      setTooltip(null);
  };

  const handleDrop = (e: React.DragEvent, operatory: number, time: string) => {
      e.preventDefault();
      const appointmentId = e.dataTransfer.getData('appointmentId');
      const source = e.dataTransfer.getData('source') as 'calendar' | 'pinboard';

      const [hour, minute] = time.split(':').map(Number);
      const newStartTime = new Date(currentDate);
      newStartTime.setUTCHours(hour, minute, 0, 0);

      dispatch({ type: 'MOVE_APPOINTMENT', payload: { appointmentId, newStartTime, newOperatory: operatory, source } });
      dispatch({ type: 'ADD_TOAST', payload: { message: 'Appointment rescheduled.', type: 'success' } });
  };

  const renderedAppointments = new Set<string>();

  return (
    <div className="bg-white h-full shadow-lg rounded-md overflow-hidden flex flex-col">
      <div className="p-2 border-b flex justify-between items-center flex-shrink-0">
        <h2 className="text-lg font-bold text-gray-700">Appointment Book</h2>
        <div className="flex items-center space-x-2">
           <button onClick={() => setCurrentDate(d => new Date(d.setDate(d.getDate() - 1)))} className="p-1 rounded hover:bg-gray-200">
             &lt;
           </button>
           <span className="font-semibold">{currentDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
           <button onClick={() => setCurrentDate(d => new Date(d.setDate(d.getDate() + 1)))} className="p-1 rounded hover:bg-gray-200">
             &gt;
           </button>
            <button onClick={() => setIsSymbolsGuideOpen(true)} className="p-2 rounded-full hover:bg-gray-200" title="View Appointment Symbols">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
             </svg>
           </button>
        </div>
      </div>
      <div className="flex-grow overflow-auto">
        <div className="flex">
           <div className="sticky left-0 bg-white z-10">
                <div className="h-8 border-b border-r border-gray-200"></div>
                {timeSlots.map(time => (
                    <div key={time} className="h-10 border-b border-r border-gray-200 flex items-center justify-center text-xs text-gray-500 w-16">
                        {(time.endsWith(':00') || time.endsWith(':30')) ? (time.endsWith(':00') ? <strong>{time}</strong> : time) : null}
                    </div>
                ))}
           </div>
           <div className="flex-grow grid" style={{ gridTemplateColumns: `repeat(${operatories.length}, minmax(120px, 1fr))` }}>
                {operatories.map(op => (
                    <div key={op} className="border-r border-gray-200 min-w-[120px]">
                        <div className="h-8 border-b border-gray-200 flex items-center justify-center font-semibold text-gray-600 sticky top-0 bg-white z-10">
                            OP-{op}
                        </div>
                        {timeSlots.map(time => {
                            const appointment = getAppointmentCoveringSlot(op, time);
                             if (appointment && appointment.startTime.getUTCHours() === parseInt(time.split(':')[0]) && appointment.startTime.getUTCMinutes() === parseInt(time.split(':')[1])) {
                                renderedAppointments.add(appointment.id);
                                const patient = getPatient(appointment.patientId);
                                const rowSpan = Math.ceil(appointment.duration / 10);
                                const isConflict = conflictingAppointmentIds.has(appointment.id);
                                const conflictClass = isConflict ? 'border-2 border-red-500' : 'border-l-4 border-gray-600';
                                return (
                                    <div key={appointment.id} className="p-0.5 relative" style={{ height: `${rowSpan * 2.5}rem` }}
                                        onDrop={(e) => handleDrop(e, op, time)} onDragOver={(e) => e.preventDefault()}>
                                         <div
                                            onClick={(e) => handleAppointmentClick(e, appointment)}
                                            onMouseEnter={(e) => handleAppointmentHover(e, appointment)}
                                            onMouseLeave={handleAppointmentMouseLeave}
                                            draggable
                                            onDragStart={(e) => handleDragStart(e, appointment, 'calendar')}
                                            className={`h-full rounded-sm p-1 text-xs ${appointment.color} text-gray-800 ${conflictClass} overflow-hidden cursor-pointer`}
                                        >
                                            <div className="font-bold truncate">{patient?.lastName}, {patient?.firstName}</div>
                                            <div className="truncate text-gray-600">{appointment.treatment}</div>
                                            <AppointmentIcons appointment={appointment} patient={patient} isConflict={isConflict} />
                                        </div>
                                    </div>
                                );
                            }
                            
                            if (appointment && renderedAppointments.has(appointment.id)) {
                                 return null;
                            }
                            
                            return (
                                <div key={`${op}-${time}`}
                                    onClick={() => handleSlotClick(op, time)}
                                    onDrop={(e) => handleDrop(e, op, time)}
                                    onDragOver={(e) => e.preventDefault()}
                                    className="h-10 border-b border-gray-200 hover:bg-blue-100 cursor-pointer transition-colors"
                                ></div>
                            );
                        })}
                    </div>
                ))}
           </div>
        </div>
      </div>
      <Pinboard onDragStart={(e, apt) => handleDragStart(e, apt, 'pinboard')} />
      {tooltip && <AppointmentTooltip appointment={tooltip.content} patient={tooltip.patient} position={tooltip.position} />}
      {newAppointmentSlot && <NewAppointmentModal slotData={newAppointmentSlot} onClose={() => setNewAppointmentSlot(null)} onSave={handleSaveAppointment} />}
      {actionMenu && <AppointmentActionMenu menu={actionMenu} onClose={() => setActionMenu(null)} onDelete={handleDeleteAppointment} onPin={handlePinAppointment} />}
      {isSymbolsGuideOpen && <AppointmentSymbolsGuide onClose={() => setIsSymbolsGuideOpen(false)} />}
    </div>
  );
};

export default AppointmentBook;