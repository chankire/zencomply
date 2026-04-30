import { HSESectionDefinition } from '@/types';

/**
 * HSE Audit Tool V3.5 — All 10 Sections with Questions
 *
 * Pure data file. No logic. Each question maps to required document types,
 * expiry rules, conditional flags, and specification references.
 */
export const HSE_SECTIONS: HSESectionDefinition[] = [
  // =========================================================================
  // Section 1: Recruitment & Selection
  // =========================================================================
  {
    sectionNumber: 1,
    sectionName: 'Recruitment & Selection',
    description: 'Ensuring safe and effective recruitment processes',
    questions: [
      {
        ref: '1.1',
        text: 'Is there a completed application form / CV on file?',
        requiredDocTypes: ['cv_resume'],
        orLogic: false,
      },
      {
        ref: '1.2',
        text: 'Is there evidence of interview / selection process?',
        requiredDocTypes: ['interview_record'],
        orLogic: false,
      },
      {
        ref: '1.3',
        text: 'Are there at least two verified references on file?',
        requiredDocTypes: ['reference_check'],
        orLogic: false,
      },
      {
        ref: '1.4',
        text: 'Is there a signed contract / terms of employment?',
        requiredDocTypes: ['employment_contract'],
        orLogic: false,
      },
      {
        ref: '1.5',
        text: 'Is there a job description for the role?',
        requiredDocTypes: ['job_description'],
        orLogic: false,
      },
      {
        ref: '1.6',
        text: 'Is there proof of identity on file (passport / driving licence / ID)?',
        requiredDocTypes: ['identity_document', 'driving_licence'],
        orLogic: true,
      },
    ],
  },

  // =========================================================================
  // Section 2: Garda Vetting & Police Clearance
  // =========================================================================
  {
    sectionNumber: 2,
    sectionName: 'Garda Vetting & Police Clearance',
    description: 'National Vetting Bureau Acts 2012-2016 compliance',
    questions: [
      {
        ref: '2.1',
        text: 'Is there a current Garda Vetting disclosure on file?',
        requiredDocTypes: ['garda_vetting'],
        orLogic: false,
        expiryMonths: 36,
        specification: 'National Vetting Bureau Acts 2012-2016. Re-vetting required every 3 years.',
      },
      {
        ref: '2.2',
        text: 'If the person lived abroad, is there an international police clearance?',
        requiredDocTypes: ['police_clearance'],
        orLogic: false,
        conditionalOn: 'livedAbroad',
        specification: 'Required for any period of residence abroad exceeding 6 months.',
      },
      {
        ref: '2.3',
        text: 'If the carer is a non-EEA national, is there evidence of legal right to work on file (GNIB card / IRP card / Labour Market Entry Letter / Blue Card)?',
        requiredDocTypes: ['gnib_card', 'irp_card', 'labour_market_entry_letter', 'blue_card'],
        orLogic: true,
        specification: 'GNIB card (legacy) or Irish Residence Permit (IRP) for non-EEA nationals. Asylum seekers may hold a Labour Market Entry Letter and Blue Card. Any one document satisfies this requirement.',
      },
    ],
  },

  // =========================================================================
  // Section 3: Health & Fitness
  // =========================================================================
  {
    sectionNumber: 3,
    sectionName: 'Health & Fitness to Practice',
    description: 'Medical fitness and occupational health clearance',
    questions: [
      {
        ref: '3.1',
        text: 'Is there a medical fitness certificate / self-declaration on file?',
        requiredDocTypes: ['medical_fitness_cert'],
        orLogic: false,
        specification: 'Pre-employment medical fitness assessment or annual self-declaration.',
      },
      {
        ref: '3.2',
        text: 'Has an occupational health assessment been completed (if required)?',
        requiredDocTypes: ['occupational_health_assessment'],
        orLogic: false,
        specification: 'Required where specific health risks are identified.',
      },
    ],
  },

  // =========================================================================
  // Section 4: Qualifications & Registration
  // =========================================================================
  {
    sectionNumber: 4,
    sectionName: 'Qualifications & Registration',
    description: 'QQI Level 5 or equivalent, professional registration',
    questions: [
      {
        ref: '4.1',
        text: 'Does the carer hold a QQI Level 5 in Healthcare Support or equivalent?',
        requiredDocTypes: ['qqi_cert', 'equivalent_qualification', 'nursing_degree'],
        orLogic: true,
        specification: 'QQI Level 5 Major Award in Healthcare Support (5M4339) or equivalent. Nursing degrees, FETAC Level 5, or international equivalents accepted.',
      },
      {
        ref: '4.2',
        text: 'Is professional registration current (NMBI/CORU) where applicable?',
        requiredDocTypes: ['professional_registration'],
        orLogic: false,
        expiryMonths: 12,
        specification: 'Required for nurses (NMBI) and allied health professionals (CORU).',
      },
      {
        ref: '4.3',
        text: 'Is there an individual training plan on file?',
        requiredDocTypes: ['training_plan'],
        orLogic: false,
        specification: 'Training needs analysis and development plan for each carer.',
      },
      {
        ref: '4.4',
        text: 'Has a competency assessment been completed?',
        requiredDocTypes: ['competency_assessment'],
        orLogic: false,
        specification: 'National Carer Competency Assessment. May be handwritten.',
      },
    ],
  },

  // =========================================================================
  // Section 5: Mandatory Training
  // =========================================================================
  {
    sectionNumber: 5,
    sectionName: 'Mandatory Training',
    description: 'All required training certificates within validity',
    questions: [
      {
        ref: '5.1',
        text: 'Is Manual Handling / People Moving training current?',
        requiredDocTypes: ['manual_handling'],
        orLogic: false,
        expiryMonths: 36,
        specification: 'Safety, Health and Welfare at Work Act 2005. Refresher every 3 years.',
      },
      {
        ref: '5.2',
        text: 'Is Safeguarding Vulnerable Adults training current?',
        requiredDocTypes: ['safeguarding'],
        orLogic: false,
        expiryMonths: 36,
        specification: 'Safeguarding Vulnerable Persons at Risk of Abuse policy. 3-year renewal.',
      },
      {
        ref: '5.3',
        text: 'Is Children First training current (where applicable)?',
        requiredDocTypes: ['children_first'],
        orLogic: false,
        expiryMonths: 36,
        conditionalOn: 'providesChildcare',
        specification: 'Children First Act 2015. Required if carer works with children.',
      },
      {
        ref: '5.4',
        text: 'Is Safe Administration of Medication training current?',
        requiredDocTypes: ['medication_management'],
        orLogic: false,
        expiryMonths: 36,
        conditionalOn: 'handlesMedication',
        specification: 'HSE medication management guidelines. 3-year renewal.',
      },
      {
        ref: '5.5',
        text: 'Is Fire Safety training current?',
        requiredDocTypes: ['fire_safety'],
        orLogic: false,
        expiryMonths: 24,
        specification: 'Fire Services Act 1981. Refresher every 2 years.',
      },
      {
        ref: '5.6',
        text: 'Is First Aid / CPR training current?',
        requiredDocTypes: ['first_aid'],
        orLogic: false,
        expiryMonths: 24,
        specification: 'Safety, Health and Welfare at Work (General Application) Regulations 2007.',
      },
      {
        ref: '5.7',
        text: 'Is Infection Prevention & Control training current?',
        requiredDocTypes: ['infection_control'],
        orLogic: false,
        expiryMonths: 24,
        specification: 'HSE National Standards for Infection Prevention and Control.',
      },
      {
        ref: '5.8',
        text: 'Is Dementia Care training current (where applicable)?',
        requiredDocTypes: ['dementia_care'],
        orLogic: false,
        expiryMonths: 36,
        conditionalOn: 'providesDementiaCare',
        specification: 'Required where carer provides care to persons with dementia.',
      },
      {
        ref: '5.9',
        text: 'Is Food Safety / Hygiene training current (where applicable)?',
        requiredDocTypes: ['food_safety'],
        orLogic: false,
        expiryMonths: 36,
        conditionalOn: 'handlesFood',
        specification: 'Required where carer prepares or handles food.',
      },
    ],
  },

  // =========================================================================
  // Section 6: Insurance & Indemnity
  // =========================================================================
  {
    sectionNumber: 6,
    sectionName: 'Insurance & Indemnity',
    description: 'Professional indemnity and liability coverage',
    questions: [
      {
        ref: '6.1',
        text: 'Is there evidence of employer liability / professional indemnity insurance?',
        requiredDocTypes: ['insurance'],
        orLogic: false,
        expiryMonths: 12,
        specification: 'Current professional indemnity or employer liability insurance.',
      },
    ],
  },

  // =========================================================================
  // Section 7: Vehicle & Driving (Conditional)
  // =========================================================================
  {
    sectionNumber: 7,
    sectionName: 'Vehicle & Driving',
    description: 'Driving documentation for carers who use vehicles',
    questions: [
      {
        ref: '7.1',
        text: 'Is there a current driving licence on file?',
        requiredDocTypes: ['driving_licence'],
        orLogic: false,
        conditionalOn: 'usesVehicle',
        specification: 'Full Irish or EU driving licence. "Ceadúnas Tiomána".',
      },
      {
        ref: '7.2',
        text: 'Is there current motor insurance on file?',
        requiredDocTypes: ['car_insurance'],
        orLogic: false,
        expiryMonths: 12,
        conditionalOn: 'usesVehicle',
        specification: 'Must include business use cover.',
      },
      {
        ref: '7.3',
        text: 'Is there current motor tax on file?',
        requiredDocTypes: ['car_tax'],
        orLogic: false,
        expiryMonths: 12,
        conditionalOn: 'usesVehicle',
        specification: 'Current motor tax disc or online confirmation.',
      },
      {
        ref: '7.4',
        text: 'Is there a current NCT certificate on file?',
        requiredDocTypes: ['nct_cert'],
        orLogic: false,
        expiryMonths: 24,
        conditionalOn: 'usesVehicle',
        specification: 'National Car Testing certificate where vehicle is over 4 years old.',
      },
    ],
  },

  // =========================================================================
  // Section 8: Supervision & Performance
  // =========================================================================
  {
    sectionNumber: 8,
    sectionName: 'Supervision & Performance',
    description: 'Regular supervision, performance reviews, and probation',
    questions: [
      {
        ref: '8.1',
        text: 'Is there evidence of regular formal supervision?',
        requiredDocTypes: ['supervision_record'],
        orLogic: false,
        specification: 'Minimum quarterly supervision meetings documented.',
      },
      {
        ref: '8.2',
        text: 'Has an annual performance review been completed?',
        requiredDocTypes: ['performance_review'],
        orLogic: false,
        expiryMonths: 12,
        specification: 'Annual performance appraisal with objectives.',
      },
      {
        ref: '8.3',
        text: 'Has the probation review been completed (for new entrants)?',
        requiredDocTypes: ['probation_review'],
        orLogic: false,
        conditionalOn: 'isNewEntrant',
        specification: 'Probation review at 3 and 6 months for new employees.',
      },
    ],
  },

  // =========================================================================
  // Section 9: Policies & Procedures
  // =========================================================================
  {
    sectionNumber: 9,
    sectionName: 'Policies & Procedures',
    description: 'Acknowledgement of organisational policies',
    questions: [
      {
        ref: '9.1',
        text: 'Has the carer signed acknowledgement of key policies?',
        requiredDocTypes: ['policy_acknowledgement'],
        orLogic: false,
        specification: 'Including safeguarding, complaints, whistleblowing, data protection.',
      },
      {
        ref: '9.2',
        text: 'Has the carer signed the code of conduct?',
        requiredDocTypes: ['code_of_conduct'],
        orLogic: false,
      },
      {
        ref: '9.3',
        text: 'Has the carer signed a confidentiality agreement?',
        requiredDocTypes: ['confidentiality_agreement'],
        orLogic: false,
        specification: 'GDPR / Data Protection Act 2018 compliant.',
      },
    ],
  },

  // =========================================================================
  // Section 10: Ongoing Compliance & CPD
  // =========================================================================
  {
    sectionNumber: 10,
    sectionName: 'Ongoing Compliance & CPD',
    description: 'Continuing professional development and incident management',
    questions: [
      {
        ref: '10.1',
        text: 'Is there a record of continuing professional development (CPD)?',
        requiredDocTypes: ['cpd_record', 'training_certificate'],
        orLogic: true,
        specification: 'Evidence of ongoing learning and development activities.',
      },
      {
        ref: '10.2',
        text: 'Are incident reports properly documented and filed?',
        requiredDocTypes: ['incident_report'],
        orLogic: false,
        specification: 'Where applicable — documented response to incidents.',
      },
    ],
  },
];

/**
 * Get a section definition by number
 */
export function getHSESection(sectionNumber: number): HSESectionDefinition | undefined {
  return HSE_SECTIONS.find(s => s.sectionNumber === sectionNumber);
}

/**
 * Get all section names for display
 */
export function getHSESectionNames(): { number: number; name: string }[] {
  return HSE_SECTIONS.map(s => ({ number: s.sectionNumber, name: s.sectionName }));
}
