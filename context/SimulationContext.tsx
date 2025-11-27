import React, { createContext, useReducer, useContext, ReactNode, Dispatch, PropsWithChildren } from 'react';
import { Patient, Appointment, LoggedAction, Module, LedgerEntry, ToothState, ToothStatus, PatientDocument, SimulationState, InsuranceVerification, AuditEntry, MedicalRecord, ToastMessage } from '../types';
import { PATIENTS_DATA, APPOINTMENTS_DATA } from '../data/patients';
import { VERIFICATIONS_DATA } from '../data/verifications';
import { MEDICAL_RECORDS_DATA } from '../data/medicalRecords';
import { SANDBOX_TASKS } from '../constants';

type Action =
  | { type: 'SELECT_PATIENT'; payload: number | null }
  | { type: 'ADD_PATIENT'; payload: Patient }
  | { type: 'UPDATE_PATIENT'; payload: Patient }
  | { type: 'DELETE_PATIENT'; payload: number }
  | { type: 'SCHEDULE_APPOINTMENT'; payload: Appointment }
  | { type: 'UPDATE_APPOINTMENT'; payload: Appointment }
  | { type: 'DELETE_APPOINTMENT'; payload: string } // appointmentId
  | { type: 'ADD_LEDGER_ENTRY'; payload: { patientId: number; entry: Omit<LedgerEntry, 'id' | 'balance'> } }
  | { type: 'UPDATE_CHART'; payload: { patientId: number; toothState: ToothState } }
  | { type: 'LOG_ACTION'; payload: { type: string; details: any } }
  | { type: 'ADD_FAMILY_MEMBER'; payload: { patientData: Patient; familyLinkToId: number } }
  | { type: 'ADD_DOCUMENT'; payload: { patientId: number; document: Omit<PatientDocument, 'id'> } }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'PIN_APPOINTMENT'; payload: string } // appointmentId
  | { type: 'MOVE_APPOINTMENT'; payload: { appointmentId: string; newStartTime: Date; newOperatory: number; source: 'calendar' | 'pinboard' } }
  | { type: 'UPDATE_DAY_NOTE'; payload: { date: string; note: string } }
  | { type: 'ADD_VERIFICATION'; payload: InsuranceVerification }
  | { type: 'UPDATE_VERIFICATION'; payload: InsuranceVerification }
  | { type: 'BULK_UPDATE_VERIFICATIONS'; payload: { ids: string[]; changes: Partial<InsuranceVerification> } }
  | { type: 'ADD_MEDICAL_RECORD'; payload: MedicalRecord }
  | { type: 'UPDATE_MEDICAL_RECORD'; payload: MedicalRecord }
  | { type: 'ADD_TOAST'; payload: Omit<ToastMessage, 'id'> }
  | { type: 'REMOVE_TOAST'; payload: string }
  | { type: 'MOVE_PLANNED_TREATMENT'; payload: { patientId: number; sourceToothNumber: number; targetToothNumber: number } }
  | { type: 'TOGGLE_SANDBOX_STEP'; payload: { taskIndex: number; stepIndex: number } };


const initialState: SimulationState = {
  patients: PATIENTS_DATA,
  appointments: APPOINTMENTS_DATA,
  verifications: VERIFICATIONS_DATA,
  medicalRecords: MEDICAL_RECORDS_DATA,
  selectedPatientId: 1,
  actions: [],
  history: {
    past: [],
    future: [],
  },
  pinboardAppointments: [],
  dayNotes: {},
  toasts: [],
  completedSandboxTasks: SANDBOX_TASKS.reduce((acc, task, index) => {
    acc[index] = Array(task.steps.length).fill(false);
    return acc;
  }, {} as Record<number, boolean[]>),
};

const SimulationContext = createContext<{ state: SimulationState; dispatch: Dispatch<Action> } | undefined>(undefined);

function simulationReducer(state: SimulationState, action: Action): SimulationState {
  // --- Undoable Actions Handler ---
  // These actions modify the `patients` state and update history.
  const isUndoableAction = action.type === 'UPDATE_PATIENT' || action.type === 'UPDATE_CHART';
  
  if (isUndoableAction) {
    const newPast = [...state.history.past, state.patients];
    let newPatients: Patient[];

    switch (action.type) {
      case 'UPDATE_PATIENT':
        newPatients = state.patients.map(p => p.id === action.payload.id ? action.payload : p);
        break;
      
      case 'UPDATE_CHART': {
        const { patientId, toothState } = action.payload;
        newPatients = state.patients.map(p => {
            if (p.id === patientId) {
                const chart = [...p.chart];
                const toothIndex = chart.findIndex(t => t.toothNumber === toothState.toothNumber);
                
                const isToothEffectivelyHealthy = toothState.status === ToothStatus.Healthy && !toothState.notes && !toothState.procedure;

                if (toothIndex > -1) {
                    if (isToothEffectivelyHealthy) {
                        chart.splice(toothIndex, 1);
                    } else {
                        chart[toothIndex] = toothState;
                    }
                } else if (!isToothEffectivelyHealthy) {
                    chart.push(toothState);
                }
                
                return { ...p, chart };
            }
            return p;
        });
        break;
      }
    }

    return {
      ...state,
      patients: newPatients,
      history: {
        past: newPast,
        future: [], // New action clears the future
      },
    };
  }

  // --- Non-Undoable Actions & History Management ---
  switch (action.type) {
    case 'UNDO': {
      if (state.history.past.length === 0) return state;
      const previousPatients = state.history.past[state.history.past.length - 1];
      const newPast = state.history.past.slice(0, state.history.past.length - 1);
      return {
        ...state,
        patients: previousPatients,
        history: {
          past: newPast,
          future: [state.patients, ...state.history.future],
        },
      };
    }

    case 'REDO': {
      if (state.history.future.length === 0) return state;
      const nextPatients = state.history.future[0];
      const newFuture = state.history.future.slice(1);
      return {
        ...state,
        patients: nextPatients,
        history: {
          past: [...state.history.past, state.patients],
          future: newFuture,
        },
      };
    }
    
    case 'SELECT_PATIENT':
      return { ...state, selectedPatientId: action.payload };

    case 'ADD_PATIENT': {
      const newPatient = { ...action.payload, id: state.patients.length + 1 };
      return {
        ...state,
        patients: [...state.patients, newPatient],
        selectedPatientId: newPatient.id,
        history: { past: [], future: [] }, // Clear history
      };
    }
    case 'ADD_FAMILY_MEMBER': {
      const { patientData, familyLinkToId } = action.payload;
      const newPatientId = state.patients.length + 1;
      
      const familyMember = state.patients.find(p => p.id === familyLinkToId);
      if (!familyMember) return state;

      const newPatient: Patient = {
        ...patientData,
        id: newPatientId,
        familyMemberIds: [...(patientData.familyMemberIds || []), familyLinkToId],
      };

      const updatedPatients = state.patients.map(p => {
        if (p.id === familyLinkToId) {
          return {
            ...p,
            familyMemberIds: [...p.familyMemberIds, newPatientId],
          };
        }
        return p;
      });

      return {
        ...state,
        patients: [...updatedPatients, newPatient],
        selectedPatientId: newPatient.id,
        history: { past: [], future: [] }, // Clear history
      };
    }
    case 'DELETE_PATIENT': {
        const patientIdToDelete = action.payload;

        // Filter out the patient to be deleted
        const updatedPatients = state.patients.filter(p => p.id !== patientIdToDelete);

        // Remove the deleted patient's ID from any family members' lists
        const finalPatients = updatedPatients.map(p => {
            if (p.familyMemberIds.includes(patientIdToDelete)) {
                return {
                    ...p,
                    familyMemberIds: p.familyMemberIds.filter(id => id !== patientIdToDelete)
                };
            }
            return p;
        });
        
        // Filter out appointments for the deleted patient
        const updatedAppointments = state.appointments.filter(a => a.patientId !== patientIdToDelete);

        return {
            ...state,
            patients: finalPatients,
            appointments: updatedAppointments,
            selectedPatientId: null, // Clear selection
            history: { past: [], future: [] }, // Clear history
        };
    }
    case 'SCHEDULE_APPOINTMENT':
      return {
        ...state,
        appointments: [...state.appointments, action.payload],
      };
    // FIX: Corrected a typo in the reducer action type from `UPDATE_APPOINTPOINTMENT` to `UPDATE_APPOINTMENT`. This fixes a bug where updating an appointment would fail silently.
    case 'UPDATE_APPOINTMENT':
      return {
        ...state,
        appointments: state.appointments.map(apt => apt.id === action.payload.id ? action.payload : apt),
      };
    case 'DELETE_APPOINTMENT':
      return {
          ...state,
          appointments: state.appointments.filter(apt => apt.id !== action.payload),
          pinboardAppointments: state.pinboardAppointments.filter(apt => apt.id !== action.payload),
      };
    case 'ADD_LEDGER_ENTRY': {
      const { patientId, entry } = action.payload;
      const newPatients = state.patients.map(p => {
              if (p.id === patientId) {
                  const newEntry: LedgerEntry = {
                      ...entry,
                      id: `l${p.ledger.length + 1}-${Date.now()}`,
                      balance: 0, // Balance is calculated on render
                  };
                  // Add new entry and re-sort the entire ledger by date
                  const updatedLedger = [...p.ledger, newEntry].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                  return { ...p, ledger: updatedLedger };
              }
              return p;
          });
      return {
          ...state,
          patients: newPatients,
          history: { past: [], future: [] }, // Clear history
      };
    }
    case 'ADD_DOCUMENT': {
        const { patientId, document } = action.payload;
        const newPatients = state.patients.map(p => {
                if (p.id === patientId) {
                    const newDocument: PatientDocument = {
                        ...document,
                        id: `d${p.documents.length + 1}-${Date.now()}`,
                    };
                    return {
                        ...p,
                        documents: [newDocument, ...p.documents], // Prepend to see it first
                    };
                }
                return p;
            });
        return {
            ...state,
            patients: newPatients,
            history: { past: [], future: [] }, // Clear history
        };
    }
     case 'PIN_APPOINTMENT': {
      const appointmentToPin = state.appointments.find(a => a.id === action.payload);
      if (!appointmentToPin || state.pinboardAppointments.some(a => a.id === action.payload)) return state;
      return {
        ...state,
        appointments: state.appointments.filter(a => a.id !== action.payload),
        pinboardAppointments: [...state.pinboardAppointments, appointmentToPin],
      };
    }
    case 'MOVE_APPOINTMENT': {
      const { appointmentId, newStartTime, newOperatory, source } = action.payload;
      if (source === 'calendar') {
        return {
          ...state,
          appointments: state.appointments.map(a =>
            a.id === appointmentId ? { ...a, startTime: newStartTime, operatory: newOperatory } : a
          ),
        };
      } else { // source === 'pinboard'
        const appointmentToMove = state.pinboardAppointments.find(a => a.id === appointmentId);
        if (!appointmentToMove) return state;
        const updatedAppointment = { ...appointmentToMove, startTime: newStartTime, operatory: newOperatory };
        return {
          ...state,
          appointments: [...state.appointments, updatedAppointment],
          pinboardAppointments: state.pinboardAppointments.filter(a => a.id !== appointmentId),
        };
      }
    }
    case 'MOVE_PLANNED_TREATMENT': {
        const { patientId, sourceToothNumber, targetToothNumber } = action.payload;

        const newPatients = state.patients.map(p => {
            if (p.id === patientId) {
                const sourceTooth = p.chart.find(t => t.toothNumber === sourceToothNumber);

                if (!sourceTooth || sourceTooth.status !== ToothStatus.TreatmentPlanned) {
                    return p; // Invalid action
                }
                
                // Remove source and any existing target states
                const chartWithoutSourceAndTarget = p.chart.filter(t => 
                    t.toothNumber !== sourceToothNumber && t.toothNumber !== targetToothNumber
                );

                // Create the new treatment plan for the target tooth
                const newTargetTreatment: ToothState = {
                    ...sourceTooth,
                    toothNumber: targetToothNumber,
                };
                
                const updatedChart = [...chartWithoutSourceAndTarget, newTargetTreatment];
                
                return { ...p, chart: updatedChart };
            }
            return p;
        });

        return {
            ...state,
            patients: newPatients,
            history: { past: [], future: [] }, // This is a non-undoable action
        };
    }
    case 'UPDATE_DAY_NOTE': {
      const { date, note } = action.payload;
      const newDayNotes = { ...state.dayNotes };
      if (note.trim()) {
        newDayNotes[date] = note;
      } else {
        delete newDayNotes[date];
      }
      return { ...state, dayNotes: newDayNotes };
    }
    case 'ADD_VERIFICATION':
        return {
            ...state,
            verifications: [...state.verifications, action.payload],
        };
    case 'UPDATE_VERIFICATION':
        return {
            ...state,
            verifications: state.verifications.map(v => v.id === action.payload.id ? action.payload : v),
        };
    case 'BULK_UPDATE_VERIFICATIONS': {
        const { ids, changes } = action.payload;
        const changesString = Object.entries(changes)
            .map(([key, value]) => `${key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} set to '${value}'`)
            .join('; ');

        const idSet = new Set(ids);
        const newAuditEntry: AuditEntry = {
            action: 'Bulk Updated',
            user: 'RECEPTION',
            timestamp: new Date().toISOString(),
            changes: changesString,
        };

        return {
            ...state,
            verifications: state.verifications.map(v =>
                idSet.has(v.id) ? { ...v, ...changes, auditTrail: [...v.auditTrail, newAuditEntry] } : v
            ),
        };
    }
    case 'ADD_MEDICAL_RECORD':
        return {
            ...state,
            medicalRecords: [action.payload, ...state.medicalRecords],
        };
    case 'UPDATE_MEDICAL_RECORD':
        return {
            ...state,
            medicalRecords: state.medicalRecords.map(r => r.id === action.payload.id ? action.payload : r),
        };
    case 'LOG_ACTION':
      return {
        ...state,
        actions: [...state.actions, { ...action.payload, timestamp: new Date() }],
      };
    case 'ADD_TOAST':
      return {
        ...state,
        toasts: [...state.toasts, { ...action.payload, id: `toast-${Date.now()}` }],
      };
    case 'REMOVE_TOAST':
      return {
        ...state,
        toasts: state.toasts.filter(t => t.id !== action.payload),
      };
    case 'TOGGLE_SANDBOX_STEP': {
        const { taskIndex, stepIndex } = action.payload;
        const newCompletedTasks = { ...state.completedSandboxTasks };
        const taskSteps = [...(newCompletedTasks[taskIndex] || [])];
        taskSteps[stepIndex] = !taskSteps[stepIndex];
        newCompletedTasks[taskIndex] = taskSteps;
        return {
            ...state,
            completedSandboxTasks: newCompletedTasks,
        };
    }
    default:
      return state;
  }
}

export const SimulationProvider = ({ children }: PropsWithChildren<{}>) => {
  const [state, dispatch] = useReducer(simulationReducer, initialState);
  return (
    <SimulationContext.Provider value={{ state, dispatch }}>
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulationContext = () => {
  const context = useContext(SimulationContext);
  if (context === undefined) {
    throw new Error('useSimulationContext must be used within a SimulationProvider');
  }
  return context;
};