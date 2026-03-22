import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { Carer, ComplianceMetrics, CorrectiveAction } from '@/types';
import { format, parseISO } from 'date-fns';
import { generateActionItems, calculateMetrics, getHSETierLabel, generateCorrectiveActions } from './compliance-rules';

// ============================================================================
// Excel Export
// ============================================================================

export function exportToExcel(carers: Carer[], organizationName: string = 'Right at Home Ireland') {
  const wb = XLSX.utils.book_new();
  const metrics = calculateMetrics(carers);

  // Summary sheet
  const summaryData = [
    ['HSE Audit Compliance Report'],
    ['Generated:', format(new Date(), 'dd MMMM yyyy HH:mm')],
    ['Organization:', organizationName],
    [''],
    ['HSE COMPLIANCE SUMMARY'],
    ['Overall HSE Score:', `${metrics.overallHSEPercentage}%`],
    ['Overall HSE Tier:', getHSETierLabel(metrics.overallHSETier)],
    ['Total Carers:', metrics.totalCarers],
    ['Fully Compliant:', metrics.compliantCarers],
    ['Substantially Compliant:', metrics.expiringCarers],
    ['Non-Compliant:', metrics.nonCompliantCarers],
    ['Total Documents:', metrics.totalDocuments],
    ['Open Corrective Actions:', metrics.openCorrectiveActions],
    [''],
    ['HSE Audit Tool V3.5 — 10 Sections, 50+ Questions, 5-Tier Scoring'],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 30 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  // Per-Carer Section Scores
  const sectionHeaders = ['Carer Name', 'HSE %', 'HSE Tier',
    'S1: Recruitment', 'S2: Vetting', 'S3: Health', 'S4: Qualifications',
    'S5: Training', 'S6: Insurance', 'S7: Vehicle', 'S8: Supervision',
    'S9: Policies', 'S10: CPD'];

  const sectionRows = carers.map(carer => {
    const row: (string | number)[] = [
      carer.name,
      carer.hsePercentage,
      getHSETierLabel(carer.hseTier),
    ];
    for (let i = 0; i < 10; i++) {
      const score = carer.sectionScores[i];
      row.push(score ? `${score.percentage}%` : 'N/A');
    }
    return row;
  });

  const sectionsSheet = XLSX.utils.aoa_to_sheet([sectionHeaders, ...sectionRows]);
  sectionsSheet['!cols'] = [{ wch: 25 }, { wch: 8 }, { wch: 22 },
    ...Array(10).fill({ wch: 14 })];
  XLSX.utils.book_append_sheet(wb, sectionsSheet, 'Per-Carer Sections');

  // Corrective Actions
  const allActions: CorrectiveAction[] = [];
  carers.forEach(c => allActions.push(...generateCorrectiveActions(c)));

  if (allActions.length > 0) {
    const actionRows = allActions.map(a => ({
      'Carer': a.carerName,
      'Section': `${a.sectionNumber}. ${a.sectionName}`,
      'Ref': a.questionRef,
      'Gap': a.gap,
      'Priority': a.priority.toUpperCase(),
      'Status': a.status.replace('_', ' ').toUpperCase(),
    }));

    const actionsSheet = XLSX.utils.json_to_sheet(actionRows);
    actionsSheet['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 6 }, { wch: 50 }, { wch: 10 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, actionsSheet, 'Corrective Actions');
  }

  // Document Inventory
  const docRows = carers.flatMap(carer =>
    carer.documents.map(doc => ({
      'Carer Name': carer.name,
      'Document Type': doc.documentTypeDisplay,
      'Status': doc.status === 'compliant' ? 'COMPLIANT' :
        doc.status === 'expiring_soon' ? 'EXPIRING SOON' : doc.status === 'expired' ? 'EXPIRED' : 'MISSING',
      'Issue Date': doc.issueDate ? format(parseISO(doc.issueDate), 'dd/MM/yyyy') : '-',
      'Expiry Date': doc.expiryDate ? format(parseISO(doc.expiryDate), 'dd/MM/yyyy') : '-',
      'Days Until Expiry': doc.daysUntilExpiry ?? '-',
      'Certificate Number': doc.certificateNumber || '-',
      'Issuing Organization': doc.issuingOrganization || '-',
      'Source File': doc.fileName,
    }))
  );

  if (docRows.length > 0) {
    const docsSheet = XLSX.utils.json_to_sheet(docRows);
    docsSheet['!cols'] = [{ wch: 25 }, { wch: 30 }, { wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 15 }, { wch: 20 }, { wch: 25 }, { wch: 35 }];
    XLSX.utils.book_append_sheet(wb, docsSheet, 'Document Inventory');
  }

  const fileName = `HSE_Audit_Report_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// ============================================================================
// PDF Export — HSE Audit Report Format
// ============================================================================

export function exportToPdf(carers: Carer[], organizationName: string = 'Right at Home Ireland') {
  const doc = new jsPDF();
  const metrics = calculateMetrics(carers);
  let y = 20;

  // Cover page
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('HSE Audit Compliance Report', 20, y);
  y += 12;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Organization: ${organizationName}`, 20, y);
  y += 5;
  doc.text(`Generated: ${format(new Date(), 'dd MMMM yyyy HH:mm')}`, 20, y);
  y += 5;
  doc.text('Framework: HSE Audit Tool V3.5 — 10 Sections, 5-Tier Scoring', 20, y);
  y += 15;

  // Overall tier badge
  const tierColor = getTierRGB(metrics.overallHSETier);
  doc.setFillColor(tierColor[0], tierColor[1], tierColor[2]);
  doc.roundedRect(20, y, 170, 30, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(`${metrics.overallHSEPercentage}%  —  ${getHSETierLabel(metrics.overallHSETier)}`, 30, y + 12);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${metrics.totalCarers} carers  |  ${metrics.totalDocuments} documents  |  ${metrics.openCorrectiveActions} open actions`, 30, y + 22);
  y += 40;
  doc.setTextColor(0, 0, 0);

  // Per-carer breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Per-Carer Compliance Summary', 20, y);
  y += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  carers.forEach((carer) => {
    if (y > 255) { doc.addPage(); y = 20; }

    const carerTierColor = getTierRGB(carer.hseTier);
    doc.setFillColor(carerTierColor[0], carerTierColor[1], carerTierColor[2]);
    doc.circle(25, y - 1.5, 2.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.text(carer.name, 32, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`${carer.hsePercentage}% — ${getHSETierLabel(carer.hseTier)} — ${carer.documents.length} docs`, 100, y);
    y += 5;

    // Section mini-bars
    carer.sectionScores.forEach(score => {
      if (y > 275) { doc.addPage(); y = 20; }
      const sColor = getTierRGB(score.tier);
      doc.setFillColor(sColor[0], sColor[1], sColor[2]);
      doc.rect(35, y - 2, Math.max(1, score.percentage * 0.6), 3, 'F');
      doc.setFontSize(7);
      doc.text(`S${score.sectionNumber} ${score.percentage}%`, 100, y);
      y += 4;
    });

    y += 4;
  });

  // Corrective Actions appendix
  doc.addPage();
  y = 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Corrective Action Register', 20, y);
  y += 10;

  const allActions: CorrectiveAction[] = [];
  carers.forEach(c => allActions.push(...generateCorrectiveActions(c)));

  if (allActions.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('No corrective actions required — all carers fully compliant.', 20, y);
  } else {
    doc.setFontSize(8);
    allActions.forEach(action => {
      if (y > 270) { doc.addPage(); y = 20; }

      doc.setFont('helvetica', 'bold');
      doc.text(`[${action.priority.toUpperCase()}] ${action.questionRef}`, 20, y);
      doc.setFont('helvetica', 'normal');
      doc.text(`${action.carerName} — S${action.sectionNumber}: ${action.sectionName}`, 60, y);
      y += 4;
      const gapText = action.gap.substring(0, 120);
      doc.text(gapText, 25, y);
      y += 6;
    });
  }

  // Footer
  y += 10;
  if (y > 260) { doc.addPage(); y = 20; }
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text('HSE Audit Tool V3.5 — 10 Sections, 50+ Questions, 5-Tier Scoring', 20, y);
  y += 4;
  doc.text('Generated by ZenComplyAI — Enterprise Compliance Automation for Irish Home Care', 20, y);

  const fileName = `HSE_Audit_Report_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  doc.save(fileName);
}

// ============================================================================
// HSE-specific export options
// ============================================================================

export function exportHSEAuditReport(carers: Carer[], organizationName?: string) {
  exportToPdf(carers, organizationName);
}

export function exportHSEExcel(carers: Carer[], organizationName?: string) {
  exportToExcel(carers, organizationName);
}

function getTierRGB(tier: string): [number, number, number] {
  const colors: Record<string, [number, number, number]> = {
    green: [34, 197, 94],
    yellow: [234, 179, 8],
    orange: [249, 115, 22],
    purple: [168, 85, 247],
    black: [30, 41, 59],
  };
  return colors[tier] || [100, 100, 100];
}
