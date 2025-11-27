import { InsuranceVerification } from '../types';

const today = new Date('2025-11-13T12:00:00.000Z');
const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

export const VERIFICATIONS_DATA: InsuranceVerification[] = [
  {
    id: 'v1',
    patientId: 13, // Mark Taylor
    insuranceName: 'Delta Dental PPO',
    planType: 'PPO',
    primaryOrSecondary: 'Primary',
    memberId: 'DENT123456789',
    subscriberName: 'Mark Taylor',
    relationshipToSubscriber: 'Self',
    status: 'To Verify',
    assignedTo: 'J. Cruz',
    dueDate: addDays(today, 1).toISOString().split('T')[0],
    internalNotes: 'New patient; verify perio benefits & SRP coverage.',
    auditTrail: [{ action: 'Created', user: 'System', timestamp: addDays(today, -2).toISOString() }],
    attachments: [],
    verificationMethod: [],
  },
  {
    id: 'v2',
    patientId: 12, // Patricia Abbott
    insuranceName: 'Aetna DMO',
    planType: 'HMO',
    primaryOrSecondary: 'Secondary',
    memberId: 'AET987654321',
    subscriberName: 'Timothy Abbott',
    relationshipToSubscriber: 'Spouse',
    status: 'In Progress',
    assignedTo: 'L. Santos',
    dueDate: today.toISOString().split('T')[0],
    lastAttempt: addDays(today, -1).toISOString(),
    internalNotes: 'Need portal login reset.',
    auditTrail: [{ action: 'Created', user: 'System', timestamp: addDays(today, -3).toISOString() }],
    attachments: [],
    verificationMethod: ['Portal'],
  },
  {
    id: 'v3',
    patientId: 17, // John Edwards
    insuranceName: 'MetLife PPO',
    planType: 'PPO',
    primaryOrSecondary: 'Primary',
    memberId: 'METLIFE555',
    subscriberName: 'John Edwards',
    relationshipToSubscriber: 'Self',
    status: 'Approved',
    assignedTo: 'A. Dizon',
    dueDate: addDays(today, -2).toISOString().split('T')[0],
    lastAttempt: addDays(today, -2).toISOString(),
    verificationDateTime: addDays(today, -2).toISOString(),
    coverageSnapshot: 'Preventive 100%, Basic 80%, Major 50%; Ortho none.',
    auditTrail: [{ action: 'Created', user: 'System', timestamp: addDays(today, -5).toISOString() }],
    attachments: [],
    verificationMethod: ['Call'],
  },
  {
    id: 'v4',
    patientId: 23, // Meredith Reeves
    insuranceName: 'Cigna PPO',
    planType: 'PPO',
    primaryOrSecondary: 'Primary',
    memberId: 'CIG112233',
    subscriberName: 'Meredith Reeves',
    relationshipToSubscriber: 'Self',
    status: 'Denied',
    assignedTo: 'M. Garcia',
    dueDate: addDays(today, -1).toISOString().split('T')[0],
    lastAttempt: addDays(today, -1).toISOString(),
    verificationDateTime: addDays(today, -1).toISOString(),
    internalNotes: 'ID not found; request card.',
    auditTrail: [{ action: 'Created', user: 'System', timestamp: addDays(today, -4).toISOString() }],
    attachments: [],
    verificationMethod: ['Call'],
  },
  {
    id: 'v5',
    patientId: 9, // David Miller
    insuranceName: 'Blue Cross Dental',
    planType: 'PPO',
    primaryOrSecondary: 'Secondary',
    memberId: 'BCD789012',
    subscriberName: 'David Miller',
    relationshipToSubscriber: 'Self',
    status: 'Awaiting Docs',
    assignedTo: 'R. Lim',
    dueDate: addDays(today, 3).toISOString().split('T')[0],
    lastAttempt: today.toISOString(),
    nextFollowUpDate: addDays(today, 7).toISOString().split('T')[0],
    internalNotes: 'Need COB form from patient.',
    auditTrail: [{ action: 'Created', user: 'System', timestamp: addDays(today, -2).toISOString() }],
    attachments: [],
    verificationMethod: ['Portal'],
  },
  {
    id: 'v6',
    patientId: 41, // Jennifer Gable
    insuranceName: 'Guardian',
    planType: 'PPO',
    primaryOrSecondary: 'Primary',
    memberId: 'GUARD444',
    subscriberName: 'Jennifer Gable',
    relationshipToSubscriber: 'Self',
    status: 'Needs Follow-up',
    assignedTo: 'J. Cruz',
    dueDate: addDays(today, 2).toISOString().split('T')[0],
    lastAttempt: addDays(today, -3).toISOString(),
    internalNotes: 'Waiting period question for crowns.',
    auditTrail: [{ action: 'Created', user: 'System', timestamp: addDays(today, -5).toISOString() }],
    attachments: [],
    verificationMethod: [],
  }
];