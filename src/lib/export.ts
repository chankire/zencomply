import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { Carer, CorrectiveAction } from '@/types';
import { format, parseISO } from 'date-fns';
import { calculateMetrics, getHSETierLabel, generateCorrectiveActions } from './compliance-rules';

// ============================================================================
// Colour palette — HSE tier colours
// ============================================================================

function getTierRGB(tier: string): [number, number, number] {
  const map: Record<string, [number, number, number]> = {
    green:  [22, 163, 74],
    yellow: [202, 138, 4],
    orange: [234, 88, 12],
    purple: [147, 51, 234],
    black:  [15, 23, 42],
  };
  return map[tier] || [100, 116, 139];
}

function getTierTextRGB(tier: string): [number, number, number] {
  if (tier === 'yellow') return [120, 80, 0];
  return [255, 255, 255];
}

// ============================================================================
// PDF Export — Professional HSE Audit Report
// ============================================================================

export function exportToPdf(carers: Carer[], organizationName: string = 'ZenComplyAI') {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const PAGE_W = 210;
  const MARGIN = 18;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const metrics = calculateMetrics(carers);
  const allActions: CorrectiveAction[] = [];
  carers.forEach(c => allActions.push(...generateCorrectiveActions(c)));
  const openActions = allActions.filter(a => a.status !== 'resolved');

  // ─── Helpers ──────────────────────────────────────────────────────────────

  let pageNum = 1;

  function addPageNumber() {
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.setFont('helvetica', 'normal');
    doc.text(`Page ${pageNum}`, PAGE_W / 2, 290, { align: 'center' });
    doc.text('ZenComplyAI · HSE Audit Tool V3.5 · Confidential', MARGIN, 290);
  }

  function newPage() {
    addPageNumber();
    doc.addPage();
    pageNum++;
    return MARGIN + 8;
  }

  function checkY(y: number, needed: number = 20): number {
    if (y + needed > 278) return newPage();
    return y;
  }

  function drawHRule(y: number, color: [number, number, number] = [226, 232, 240]) {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  }

  function sectionTitle(text: string, y: number): number {
    y = checkY(y, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(text, MARGIN, y);
    y += 2;
    drawHRule(y, [99, 102, 241]);
    return y + 6;
  }

  // ─── COVER PAGE ───────────────────────────────────────────────────────────

  // Dark header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PAGE_W, 52, 'F');

  // ZenComplyAI logo block
  doc.setFillColor(99, 102, 241);
  doc.roundedRect(MARGIN, 14, 18, 18, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('ZC', MARGIN + 9, 25.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('ZenComplyAI', MARGIN + 22, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text('HSE Compliance Platform', MARGIN + 22, 28);

  // Report title
  let y = 72;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(15, 23, 42);
  doc.text('HSE Audit Compliance', MARGIN, y);
  y += 10;
  doc.text('Report', MARGIN, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`${organizationName}  ·  Generated ${format(new Date(), 'dd MMMM yyyy')}`, MARGIN, y);
  y += 5;
  doc.text('Framework: HSE Audit Tool V3.5 — 10 Sections, 50+ Questions', MARGIN, y);
  y += 18;

  // Overall tier badge (large)
  const tierRGB = getTierRGB(metrics.overallHSETier);
  const tierTextRGB = getTierTextRGB(metrics.overallHSETier);
  doc.setFillColor(tierRGB[0], tierRGB[1], tierRGB[2]);
  doc.roundedRect(MARGIN, y, CONTENT_W, 36, 4, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(32);
  doc.setTextColor(tierTextRGB[0], tierTextRGB[1], tierTextRGB[2]);
  doc.text(`${metrics.overallHSEPercentage}%`, MARGIN + 10, y + 22);

  doc.setFontSize(16);
  doc.text(getHSETierLabel(metrics.overallHSETier).toUpperCase(), MARGIN + 42, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Overall HSE Score', MARGIN + 10, y + 30);

  y += 46;

  // Key metrics row
  const metricBoxW = (CONTENT_W - 9) / 4;
  const metricBoxes = [
    { label: 'Carers Tracked', value: String(metrics.totalCarers) },
    { label: 'Documents', value: String(metrics.totalDocuments) },
    { label: 'Open Actions', value: String(openActions.length) },
    { label: 'Fully Compliant', value: String(metrics.compliantCarers) },
  ];

  metricBoxes.forEach((m, i) => {
    const x = MARGIN + i * (metricBoxW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, metricBoxW, 22, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(m.value, x + metricBoxW / 2, y + 12, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(m.label, x + metricBoxW / 2, y + 18, { align: 'center' });
  });

  y += 32;

  // Carer tier distribution
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Carer Tier Distribution', MARGIN, y);
  y += 6;

  const tiers = ['green', 'yellow', 'orange', 'purple', 'black'];
  const tierLabels = ['Fully Compliant', 'Substantially', 'Partially', 'Non-Compliant', 'Critical'];
  const tierCounts = tiers.map(t => carers.filter(c => c.hseTier === t).length);
  const barW = (CONTENT_W - (tiers.length - 1) * 2) / tiers.length;

  tiers.forEach((t, i) => {
    const x = MARGIN + i * (barW + 2);
    const rgb = getTierRGB(t);
    const txt = getTierTextRGB(t);
    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.roundedRect(x, y, barW, 14, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(txt[0], txt[1], txt[2]);
    doc.text(String(tierCounts[i]), x + barW / 2, y + 9, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(tierLabels[i], x + barW / 2, y + 20, { align: 'center' });
  });

  addPageNumber();

  // ─── PAGE 2: PER-CARER BREAKDOWN ──────────────────────────────────────────

  doc.addPage();
  pageNum++;
  y = MARGIN + 4;

  y = sectionTitle('Per-Carer Compliance Breakdown', y);

  const sectionAbbr = ['Recruit', 'Vetting', 'Health', 'Quals', 'Training',
    'Insurance', 'Vehicle', 'Supervision', 'Policies', 'CPD'];

  carers.forEach((carer) => {
    y = checkY(y, 50);

    // Carer header bar
    const carerTierRGB = getTierRGB(carer.hseTier);
    const carerTierTxt = getTierTextRGB(carer.hseTier);
    doc.setFillColor(carerTierRGB[0], carerTierRGB[1], carerTierRGB[2]);
    doc.roundedRect(MARGIN, y, CONTENT_W, 11, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(carerTierTxt[0], carerTierTxt[1], carerTierTxt[2]);
    doc.text(carer.name, MARGIN + 4, y + 7.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      `${carer.hsePercentage}%  ·  ${getHSETierLabel(carer.hseTier)}  ·  ${carer.documents.length} documents`,
      PAGE_W - MARGIN - 4,
      y + 7.5,
      { align: 'right' }
    );
    y += 14;

    // Section scores — 5 per row
    const colW = (CONTENT_W - 4) / 5;
    [0, 5].forEach(rowStart => {
      const rowScores = carer.sectionScores.slice(rowStart, rowStart + 5);
      rowScores.forEach((score, i) => {
        const x = MARGIN + i * (colW + 1);
        const sRGB = getTierRGB(score.tier);
        const sTxt = getTierTextRGB(score.tier);

        doc.setFillColor(240, 242, 245);
        doc.roundedRect(x, y, colW, 14, 1.5, 1.5, 'F');

        // Filled portion
        const fillW = Math.max(2, (score.percentage / 100) * colW);
        doc.setFillColor(sRGB[0], sRGB[1], sRGB[2]);
        doc.roundedRect(x, y, fillW, 14, 1.5, 1.5, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(sTxt[0], sTxt[1], sTxt[2]);
        doc.text(`S${score.sectionNumber}`, x + 2, y + 5.5);
        doc.setFontSize(6.5);
        doc.text(`${score.percentage}%`, x + 2, y + 10.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.5);
        doc.setTextColor(15, 23, 42);
        doc.text(sectionAbbr[score.sectionNumber - 1], x + colW - 1, y + 5.5, { align: 'right' });
      });
      y += 17;
    });

    y += 3;
  });

  // ─── CORRECTIVE ACTIONS REGISTER ──────────────────────────────────────────

  y = newPage();
  y = sectionTitle('Corrective Action Register', y);

  const priorityLabel: Record<string, string> = { critical: 'CRITICAL', high: 'HIGH', medium: 'MEDIUM', low: 'LOW' };
  const priorityRGB: Record<string, [number, number, number]> = {
    critical: [220, 38, 38],
    high:     [234, 88, 12],
    medium:   [202, 138, 4],
    low:      [100, 116, 139],
  };

  // Summary row
  const critCount = openActions.filter(a => a.priority === 'critical').length;
  const highCount = openActions.filter(a => a.priority === 'high').length;
  const medCount  = openActions.filter(a => a.priority === 'medium').length;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${openActions.length} open actions  ·  ${critCount} Critical  ·  ${highCount} High  ·  ${medCount} Medium`,
    MARGIN, y
  );
  y += 8;

  if (openActions.length === 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(22, 163, 74);
    doc.text('All corrective actions resolved — organisation fully on track.', MARGIN, y);
  } else {
    let rowBg = false;
    openActions
      .sort((a, b) => {
        const po = { critical: 0, high: 1, medium: 2, low: 3 };
        return po[a.priority] - po[b.priority];
      })
      .forEach(action => {
        // Each action: stacked layout — top line: badge + carer + section, bottom line: gap text
        const gapLines = doc.splitTextToSize(action.gap, CONTENT_W - 8);
        const rowH = 8 + gapLines.length * 4.5 + 4;
        y = checkY(y, rowH + 2);

        // Row background
        if (rowBg) {
          doc.setFillColor(248, 250, 252);
          doc.rect(MARGIN, y, CONTENT_W, rowH, 'F');
        }
        rowBg = !rowBg;

        // Left border accent by priority
        const pRGB = priorityRGB[action.priority];
        doc.setFillColor(pRGB[0], pRGB[1], pRGB[2]);
        doc.rect(MARGIN, y, 2.5, rowH, 'F');

        // Priority badge
        doc.setFillColor(pRGB[0], pRGB[1], pRGB[2]);
        doc.roundedRect(MARGIN + 5, y + 1.5, 18, 5, 1, 1, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.setTextColor(255, 255, 255);
        doc.text(priorityLabel[action.priority], MARGIN + 14, y + 5.2, { align: 'center' });

        // Carer name
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(action.carerName, MARGIN + 26, y + 5.5);

        // Section — right aligned
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        const sectionText = `S${action.sectionNumber}: ${action.sectionName}`;
        doc.text(sectionText, PAGE_W - MARGIN - 2, y + 5.5, { align: 'right' });

        // Thin divider
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.2);
        doc.line(MARGIN + 5, y + 8, PAGE_W - MARGIN - 2, y + 8);

        // Gap text — full width, clearly below the header row
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(30, 41, 59);
        doc.text(gapLines, MARGIN + 5, y + 12);

        y += rowH + 2;
      });
  }

  addPageNumber();

  // ─── Save ─────────────────────────────────────────────────────────────────
  const fileName = `ZenComplyAI_HSE_Audit_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  doc.save(fileName);
}

// ============================================================================
// Excel Export — Professional Multi-Sheet
// ============================================================================

export function exportToExcel(carers: Carer[], organizationName: string = 'ZenComplyAI') {
  const wb = XLSX.utils.book_new();
  const metrics = calculateMetrics(carers);
  const allActions: CorrectiveAction[] = [];
  carers.forEach(c => allActions.push(...generateCorrectiveActions(c)));
  const openActions = allActions.filter(a => a.status !== 'resolved');

  // ─── Sheet 1: Executive Summary ───────────────────────────────────────────
  const summaryData = [
    ['ZenComplyAI — HSE Audit Compliance Report'],
    [],
    ['Generated:', format(new Date(), 'dd MMMM yyyy HH:mm')],
    ['Organisation:', organizationName],
    ['Framework:', 'HSE Audit Tool V3.5 — 10 Sections, 50+ Questions, 5-Tier Scoring'],
    [],
    ['OVERALL HSE COMPLIANCE'],
    ['Overall Score:', `${metrics.overallHSEPercentage}%`],
    ['Overall Tier:', getHSETierLabel(metrics.overallHSETier)],
    [],
    ['CARER SUMMARY'],
    ['Total Carers:', metrics.totalCarers],
    ['Fully Compliant (Green):', carers.filter(c => c.hseTier === 'green').length],
    ['Substantially Compliant (Yellow):', carers.filter(c => c.hseTier === 'yellow').length],
    ['Partially Compliant (Orange):', carers.filter(c => c.hseTier === 'orange').length],
    ['Non-Compliant (Purple):', carers.filter(c => c.hseTier === 'purple').length],
    ['Critically Non-Compliant (Black):', carers.filter(c => c.hseTier === 'black').length],
    [],
    ['DOCUMENTS & ACTIONS'],
    ['Total Documents Processed:', metrics.totalDocuments],
    ['Open Corrective Actions:', openActions.length],
    ['Resolved Actions:', allActions.filter(a => a.status === 'resolved').length],
    [],
    ['HSE SECTION AVERAGES'],
    ['Section', 'Average Score'],
    ...Array.from({ length: 10 }, (_, i) => {
      const sectionScores = carers
        .map(c => c.sectionScores.find(s => s.sectionNumber === i + 1)?.percentage)
        .filter((s): s is number => s !== undefined);
      const avg = sectionScores.length > 0
        ? Math.round(sectionScores.reduce((a, b) => a + b, 0) / sectionScores.length)
        : 0;
      const names = ['Recruitment & Selection', 'Garda Vetting & Police Clearance',
        'Health & Fitness', 'Qualifications & Registration', 'Mandatory Training',
        'Insurance & Indemnity', 'Vehicle & Driving', 'Supervision & Performance',
        'Policies & Procedures', 'Ongoing Compliance & CPD'];
      return [`S${i + 1}: ${names[i]}`, `${avg}%`];
    }),
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 38 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Executive Summary');

  // ─── Sheet 2: Per-Carer Section Scores ────────────────────────────────────
  const sectionHeaders = [
    'Carer Name', 'HSE Score', 'HSE Tier',
    'S1: Recruitment', 'S2: Vetting', 'S3: Health', 'S4: Qualifications',
    'S5: Training', 'S6: Insurance', 'S7: Vehicle', 'S8: Supervision',
    'S9: Policies', 'S10: CPD',
    'Documents', 'Open Actions',
  ];

  const sectionRows = carers.map(carer => {
    const carerActions = generateCorrectiveActions(carer).filter(a => a.status !== 'resolved');
    const row: (string | number)[] = [
      carer.name,
      `${carer.hsePercentage}%`,
      getHSETierLabel(carer.hseTier),
    ];
    for (let i = 0; i < 10; i++) {
      const score = carer.sectionScores[i];
      row.push(score ? `${score.percentage}%` : 'N/A');
    }
    row.push(carer.documents.length, carerActions.length);
    return row;
  });

  const sectionsSheet = XLSX.utils.aoa_to_sheet([sectionHeaders, ...sectionRows]);
  sectionsSheet['!cols'] = [
    { wch: 25 }, { wch: 10 }, { wch: 24 },
    ...Array(10).fill({ wch: 14 }),
    { wch: 10 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, sectionsSheet, 'Carer Compliance');

  // ─── Sheet 3: Corrective Actions ──────────────────────────────────────────
  const actionHeaders = [
    'Priority', 'Status', 'Carer Name', 'Section', 'Ref', 'Action Required',
  ];

  const actionRows = allActions
    .sort((a, b) => {
      const po = { critical: 0, high: 1, medium: 2, low: 3 };
      const so = { open: 0, in_progress: 1, resolved: 2 };
      return so[a.status] - so[b.status] || po[a.priority] - po[b.priority];
    })
    .map(a => [
      a.priority.charAt(0).toUpperCase() + a.priority.slice(1),
      a.status === 'in_progress' ? 'In Progress' : a.status.charAt(0).toUpperCase() + a.status.slice(1),
      a.carerName,
      `S${a.sectionNumber}: ${a.sectionName}`,
      a.questionRef,
      a.gap,
    ]);

  const actionsSheet = XLSX.utils.aoa_to_sheet([actionHeaders, ...actionRows]);
  actionsSheet['!cols'] = [
    { wch: 10 }, { wch: 12 }, { wch: 25 }, { wch: 28 }, { wch: 8 }, { wch: 60 },
  ];
  XLSX.utils.book_append_sheet(wb, actionsSheet, 'Corrective Actions');

  // ─── Sheet 4: Document Inventory ──────────────────────────────────────────
  const docHeaders = [
    'Carer Name', 'Document Type', 'Status', 'Issue Date', 'Expiry Date',
    'Days Until Expiry', 'Certificate No.', 'Issuing Organisation', 'File Name',
  ];

  const docRows = carers.flatMap(carer =>
    carer.documents.map(doc => [
      carer.name,
      doc.documentTypeDisplay,
      doc.status === 'compliant'     ? 'Compliant'     :
      doc.status === 'expiring_soon' ? 'Expiring Soon' :
      doc.status === 'expired'       ? 'Expired'       : 'Unknown',
      doc.issueDate  ? format(parseISO(doc.issueDate),  'dd/MM/yyyy') : '—',
      doc.expiryDate ? format(parseISO(doc.expiryDate), 'dd/MM/yyyy') : '—',
      doc.daysUntilExpiry ?? '—',
      doc.certificateNumber    || '—',
      doc.issuingOrganization  || '—',
      doc.fileName,
    ])
  );

  const docsSheet = XLSX.utils.aoa_to_sheet([docHeaders, ...docRows]);
  docsSheet['!cols'] = [
    { wch: 25 }, { wch: 30 }, { wch: 14 }, { wch: 12 }, { wch: 12 },
    { wch: 16 }, { wch: 20 }, { wch: 28 }, { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, docsSheet, 'Document Inventory');

  const fileName = `ZenComplyAI_HSE_Audit_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// ============================================================================
// Named exports for ExportButton
// ============================================================================

export function exportHSEAuditReport(carers: Carer[], organizationName?: string) {
  exportToPdf(carers, organizationName);
}

export function exportHSEExcel(carers: Carer[], organizationName?: string) {
  exportToExcel(carers, organizationName);
}
