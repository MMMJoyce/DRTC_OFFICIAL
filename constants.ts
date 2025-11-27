import { Module, VerificationStatus, PlanType, RecordType, RecordStatus } from './types';

export const MODULES: Module[] = [
  Module.Dashboard,
  Module.AppointmentBook,
  Module.FamilyFile,
  Module.Ledger,
  Module.OfficeManager,
  Module.Chart,
  Module.TreatmentPlanner,
  Module.DocumentCenter,
  Module.InsuranceVerifications,
  Module.MedicalRecords
];

export const PROVIDERS = [
  'Dr. Smith',
  'Dr. Jones',
  'Dr. Taylor',
  'Dr. Ortho',
  'Dr. Pedo',
  'Dr. Peri',
  'Hygienist A',
  'Hygienist B',
  'Dr. Lee',
  'Dr. Cruz',
  'Dr. Dizon'
];

export const TREATMENTS: { name: string; code: string; fee: number }[] = [
  { name: 'Prophy & Exam', code: 'D1110', fee: 150 },
  { name: '2 Surf Composite', code: 'D2331', fee: 250 },
  { name: 'Crown Prep', code: 'D2740', fee: 1200 },
  { name: 'RCT', code: 'D3310', fee: 900 },
  { name: 'Extraction', code: 'D7140', fee: 300 },
  { name: 'New Patient Exam', code: 'D0150', fee: 180 },
  { name: 'Perio Maint.', code: 'D4910', fee: 200 },
  { name: 'Sealant Check', code: 'D1351', fee: 50 },
  { name: 'Invisalign Check', code: 'D8670', fee: 100 },
  { name: 'Bridge Consult', code: 'D9310', fee: 120 },
  { name: 'Child Prophy', code: 'D1120', fee: 95 },
  { name: 'Composite Filling', code: 'D2330', fee: 200 },
  { name: 'Amalgam Filling', code: 'D2140', fee: 150 },
  { name: 'Crown', code: 'D2740', fee: 1200 },
  { name: 'Bridge Abutment', code: 'D6750', fee: 1100 },
  { name: 'Perio Eval', code: 'D0180', fee: 220 },
];

export const PROCEDURE_CODES: { category: string; adaCode: string; description: string; fee: number }[] = [
    { category: 'Diagnostic', adaCode: 'D0120', description: 'Periodic oral evaluation', fee: 95 },
    { category: 'Diagnostic', adaCode: 'D0140', description: 'Limited oral evaluation', fee: 120 },
    { category: 'Diagnostic', adaCode: 'D0145', description: 'Oral evaluation < 3 yrs of age', fee: 80 },
    { category: 'Diagnostic', adaCode: 'D0150', description: 'Comprehensive oral evaluation', fee: 180 },
    { category: 'Diagnostic', adaCode: 'D0160', description: 'Detail/extensive oral eval, B/R', fee: 200 },
    { category: 'Diagnostic', adaCode: 'D0170', description: 'Limited re-evaluation', fee: 75 },
    { category: 'Diagnostic', adaCode: 'D0180', description: 'Comprehensive perio evaluation', fee: 220 },
    { category: 'Diagnostic', adaCode: 'D0210', description: 'Intraoral Full Mouth Images', fee: 150 },
    { category: 'Diagnostic', adaCode: 'D0220', description: 'Intraoral Periapical Images', fee: 40 },
    { category: 'Diagnostic', adaCode: 'D0230', description: 'Intraoral-periapical each add\'l', fee: 30 },
    { category: 'Diagnostic', adaCode: 'D0240', description: 'Intraoral Occlusal Image', fee: 50 },
    { category: 'Diagnostic', adaCode: 'D0250', description: 'Extraoral 2D projection image', fee: 100 },
    { category: 'Preventive', adaCode: 'D1110', description: 'Prophylaxis - adult', fee: 125 },
    { category: 'Preventive', adaCode: 'D1120', description: 'Prophylaxis - child', fee: 95 },
    { category: 'Preventive', adaCode: 'D1206', description: 'Topical fluoride varnish', fee: 60 },
    { category: 'Preventive', adaCode: 'D1351', description: 'Sealant - per tooth', fee: 50 },
    { category: 'Restorative', adaCode: 'D2140', description: 'Amalgam - one surface, primary', fee: 150 },
    { category: 'Restorative', adaCode: 'D2330', description: 'Resin-based composite - one surface, anterior', fee: 200 },
    { category: 'Restorative', adaCode: 'D2740', description: 'Crown - porcelain/ceramic substrate', fee: 1200 },
    { category: 'Endodontics', adaCode: 'D3310', description: 'Root canal therapy, anterior', fee: 900 },
    { category: 'Periodontics', adaCode: 'D4341', description: 'Periodontal scaling and root planing', fee: 300 },
    { category: 'Oral Surgery', adaCode: 'D7140', description: 'Extraction, erupted tooth or exposed root', fee: 300 },
    { category: 'Orthodontics', adaCode: 'D8080', description: 'Comprehensive orthodontic treatment', fee: 5000 },
];

export const VERIFICATION_STATUSES: VerificationStatus[] = [
  'To Verify', 'In Progress', 'Approved', 'Denied', 'Needs Follow-up', 'Awaiting Docs'
];

export const PLAN_TYPES: PlanType[] = [
  'PPO', 'HMO', 'EPO', 'Indemnity', 'Medicaid', 'Medicare', 'Other'
];

export const ASSIGNED_USERS = ['J. Cruz', 'L. Santos', 'A. Dizon', 'M. Garcia', 'R. Lim', 'Unassigned'];

export const RECORD_TYPES: RecordType[] = [
  'Progress Note', 'Lab Result', 'Imaging Report', 'Referral', 'Discharge Summary', 'Insurance Form', 'Miscellaneous'
];

export const RECORD_STATUSES: RecordStatus[] = [
  'Draft', 'Finalized', 'Signed', 'Archived'
];

export const DEPARTMENTS = ['General Dentistry', 'Pediatrics', 'Orthodontics', 'Endodontics', 'Periodontics', 'Oral Surgery'];

export const SANDBOX_TASKS = [
    {
        title: "Book an Initial Visit",
        steps: [
            "You are in the Appointment Book. Find an empty time slot at 11:00 AM in any operatory column.",
            "Click the empty slot to open the 'New Appointment' window.",
            "In the 'Patient' dropdown, select 'Taylor, Mark'.",
            "In the 'Provider' dropdown, select 'Dr. Jones'.",
            "Change the 'Reason' dropdown to 'Initial'.",
            "In the 'Initial Reason' dropdown that appears, select 'Perio Eval'.",
            "Click the 'Save Appointment' button to book the visit."
        ]
    },
    {
        title: "Manage Patient & Family Files",
        steps: [
            "Go to the **Family File** module.",
            "Click the **New Patient** button.",
            "Enter 'Emily' for First Name and 'Davis' for Last Name.",
            "Set the Date of Birth to '1998-06-15'.",
            "Select 'Female' for **Gender**.",
            "Enter '555-0101' for **Phone** and 'emily.davis@example.com' for **Email**.",
            "In the **Medical Alerts** field, type 'Asthma'.",
            "Under **Primary Insurance**, enter 'Delta Dental' for the **Company** and 'PPO-123' for the **Policy #**.",
            "Click the **Create Patient** button to save.",
            "With Emily Davis still selected, click the **Add Family Member** button.",
            "Notice the form pre-fills the Last Name and Address.",
            "Enter 'John' for First Name.",
            "Set the Date of Birth to '1995-03-20'.",
            "Click **Create Patient** to add John as a family member."
        ]
    },
     {
        title: "Verify Insurance Coverage",
        steps: [
            "Navigate to the **Insurance Verifications** module.",
            "Find the record for patient **Mark Taylor**. Notice the status is 'To Verify'. Click the chevron `>` icon on the far right to open the details drawer.",
            "In the drawer, change the **Status** dropdown to 'In Progress'.",
            "Click the **Save Attempt** button. This will log the current time as the 'Last Attempt' and save the record.",
            "Now, find the record for **Patricia Abbott** which is 'In Progress'. Open its details.",
            "Change the **Status** to 'Approved'. Notice a new required field appears.",
            "Set the **Verification Date/Time** to today's date.",
            "Add a note in the **Internal Notes** field, for example: 'Coverage confirmed. Deductible is $50.'",
            "Click the **Save & Close** button."
        ]
    },
    {
        title: "Document in Medical Records",
        steps: [
            "Navigate to the **Medical Records** module.",
            "Click the **Add Record** button to open the details drawer.",
            "Select patient **'Smith, John'** from the dropdown.",
            "Set the **Record Type** to 'Referral'.",
            "Set the **Provider** to 'Dr. Smith'.",
            "In the **Summary** field, type: 'Patient referred to specialist for wisdom tooth extraction.'",
            "Click **Save Draft**. The record is now created but not finalized.",
            "Find the new draft record in the table and click the chevron `>` icon to re-open it.",
            "Click the **Finalize** button. The status changes to 'Finalized', and major fields are now locked.",
            "Notice the **Sign** button is disabled. This is because the current user role ('RECEPTION') does not have signing privileges.",
            "Click **Close** to return to the main view."
        ]
    },
    {
        title: "Using the Ledger for Billing",
        steps: [
            "First, select patient **Jennifer Gable** (ID: 41) using the search icon in the top banner.",
            "Navigate to the **Ledger** module.",
            "Click the **Post Payment** button.",
            "Enter an amount of '200' and keep the type as 'Credit Card'. Click **Save**.",
            "Click the **New Charge** button.",
            "In the 'Procedure' dropdown, select 'Crown - porcelain/ceramic substrate'.",
            "Confirm the fee and click **Save**.",
            "Click the **Insurance Claim** button.",
            "Ensure the new Crown procedure is checked, then click **Send Electronically**."
        ]
    },
    {
        title: "Using the Interactive Office Manager",
        steps: [
            "Navigate to the **Office Manager** module.",
            "Use the **Report Date** calendar on the left to select November 13, 2025. The **Day Sheet** will load by default.",
            "In the **Day Sheet** report, click on any patient's name, like 'Crosby, Brent L'. A notification will confirm the patient has been selected.",
            "On the left panel, click **Production Summary** to switch reports.",
            "In the **Production Summary**, click on a provider's row, like 'Dr. Taylor', to expand it and see a detailed list of their procedures for the day.",
            "Next, select the **Deposit Slip** report from the left panel.",
            "In the **Deposit Slip**, find a payment type that has collections and click on it to see the individual payments that make up that total.",
            "Finally, select the **End-of-Day** report to see all reports consolidated on one page."
        ]
    },
    {
        title: "Using the Interactive Dental Chart",
        steps: [
            "Select patient **Miguel Torres** (ID: 1) using the search icon in the top banner.",
            "Navigate to the **Chart** module.",
            "Click on tooth **#13** in the odontogram. It is currently red (Treatment Planned).",
            "In the right sidebar, click the **'Completed'** status button.",
            "The Procedure should be 'RCT'. Click **Save Changes**.",
            "A prompt will appear to post the charge. Click **'Post Charge'**.",
            "Observe that tooth #13 has now turned blue on the chart, indicating completion."
        ]
    },
    {
        title: "Using the Treatment Planner",
        steps: [
            "Select patient **Miguel Torres** (ID: 1) using the search icon in the top banner.",
            "Navigate to the **Treatment Planner** module.",
            "Observe the planned treatment for tooth #13 (RCT) is listed.",
            "Review the breakdown showing the total fee, estimated insurance coverage, and the patient's portion.",
            "Click the **Print Estimate** button to simulate generating a financial plan for the patient."
        ]
    }
];