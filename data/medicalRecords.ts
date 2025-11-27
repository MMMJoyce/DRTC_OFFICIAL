import { MedicalRecord } from '../types';

export const MEDICAL_RECORDS_DATA: MedicalRecord[] = [
  {
    id: 'mr1',
    patientId: 13, // Mark Taylor
    recordType: 'Progress Note',
    recordDate: '2025-10-25',
    providerName: 'Dr. Jones',
    status: 'Finalized',
    lastUpdated: '2025-10-25T14:30:00Z',
    lastUpdatedBy: 'Dr. Jones',
    isConfidential: false,
    summary: 'Post-procedure note – SRP completed on upper right quadrant. Patient tolerated well. Prescribed chlorhexidine rinse. Follow-up in 6 weeks.',
    attachments: [],
    auditLog: [{ action: 'Created', user: 'Dr. Jones', timestamp: '2025-10-25T14:30:00Z' }],
  },
  {
    id: 'mr2',
    patientId: 40, // Anna Edwards (replaces Anna Reyes)
    recordType: 'Lab Result',
    recordDate: '2025-10-26',
    providerName: 'Dr. Lee',
    status: 'Signed',
    lastUpdated: '2025-10-26T11:00:00Z',
    lastUpdatedBy: 'Dr. Lee',
    isConfidential: true,
    summary: 'CBC results uploaded. All values within normal range. Reviewed with patient via phone.',
    attachments: [{ id: 'att1', name: 'cbc_results_20251026.pdf', url: '#', fileType: 'application/pdf', size: 125829 }],
    signature: {
      signedBy: 'Dr. Lee',
      signedOn: '2025-10-26T11:05:00Z'
    },
    auditLog: [
        { action: 'Created', user: 'Lab System', timestamp: '2025-10-26T09:00:00Z' },
        { action: 'Signed', user: 'Dr. Lee', timestamp: '2025-10-26T11:05:00Z' },
    ],
  },
  {
    id: 'mr3',
    patientId: 4, // John Smith (replaces Jon Park)
    recordType: 'Referral',
    recordDate: '2025-10-27',
    providerName: 'Dr. Smith',
    status: 'Draft',
    lastUpdated: '2025-10-27T16:00:00Z',
    lastUpdatedBy: 'RECEPTION',
    isConfidential: false,
    summary: 'Referral to Dr. Allen (Periodontist) for implant evaluation for tooth #19. FMX from 2024-08-15 attached.',
    attachments: [],
    auditLog: [{ action: 'Created', user: 'RECEPTION', timestamp: '2025-10-27T16:00:00Z' }],
  },
  {
    id: 'mr4',
    patientId: 2, // Maria Torres (replaces Carla Mendoza)
    recordType: 'Imaging Report',
    recordDate: '2025-10-28',
    providerName: 'Dr. Cruz',
    status: 'Finalized',
    lastUpdated: '2025-10-28T09:45:00Z',
    lastUpdatedBy: 'Dr. Cruz',
    isConfidential: false,
    summary: 'Panoramic X-ray reviewed. No acute findings. Minor bone loss noted on mandibular anteriors. Will monitor.',
    attachments: [{ id: 'att2', name: 'pano_20251028.jpg', url: 'https://picsum.photos/800/400', fileType: 'image/jpeg', size: 450123 }],
    auditLog: [{ action: 'Created', user: 'Dr. Cruz', timestamp: '2025-10-28T09:45:00Z' }],
  },
  {
    id: 'mr5',
    patientId: 5, // Jane Smith (replaces Ivy Chan)
    recordType: 'Insurance Form',
    recordDate: '2025-10-30',
    providerName: 'Dr. Dizon',
    status: 'Draft',
    lastUpdated: '2025-10-30T13:20:00Z',
    lastUpdatedBy: 'J. Cruz',
    isConfidential: false,
    summary: 'Coordination of benefits form pending patient signature. Sent to patient portal.',
    attachments: [],
    relatedInsuranceVerificationId: 'v2',
    auditLog: [{ action: 'Created', user: 'J. Cruz', timestamp: '2025-10-30T13:20:00Z' }],
  }
];
