import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { Carer, ComplianceMetrics, ActionItem } from '@/types';
import { format, parseISO } from 'date-fns';
import { generateActionItems, calculateMetrics } from './compliance-rules';

/**
 * Export compliance data to Excel
 */
export function exportToExcel(carers: Carer[], organizationName: string = 'Healthcare Provider') {
  const wb = XLSX.utils.book_new();
  const metrics = calculateMetrics(carers);
  const actionItems = generateActionItems(carers);

  // Summary sheet
  const summaryData = [
    ['AuditReady Compliance Report'],
    ['Generated:', format(new Date(), 'dd MMMM yyyy HH:mm')],
    ['Organization:', organizationName],
    [''],
    ['COMPLIANCE SUMMARY'],
    ['Total Carers:', metrics.totalCarers],
    ['Compliance Rate:', `${metrics.compliancePercentage}%`],
    ['Fully Compliant:', metrics.compliantCarers],
    ['Expiring Soon:', metrics.expiringCarers],
    ['Non-Compliant:', metrics.nonCompliantCarers],
    ['Total Documents:', metrics.totalDocuments],
    ['Documents Needing Action:', metrics.documentsNeedingAction],
    [''],
    ['HIQA 2025-2026 Compliance'],
    ['This report aligns with HIQA National Standards for Home Support Services (Draft 2024)'],
    ['and Health (Amendment) (Licensing of Professional Home Support Providers) Bill 2024'],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 30 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  // Carers sheet
  const carerRows = carers.map(carer => ({
    'Carer Name': carer.name,
    'Status': carer.overallStatus === 'compliant' ? 'COMPLIANT' :
      carer.overallStatus === 'expiring_soon' ? 'EXPIRING SOON' : 'NON-COMPLIANT',
    'Documents on File': carer.documents.length,
    'Compliant': carer.compliantCount,
    'Expiring': carer.expiringCount,
    'Expired': carer.expiredCount,
    'Missing Required': carer.missingCount,
  }));

  const carersSheet = XLSX.utils.json_to_sheet(carerRows);
  carersSheet['!cols'] = [
    { wch: 25 }, { wch: 15 }, { wch: 15 },
    { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 15 }
  ];
  XLSX.utils.book_append_sheet(wb, carersSheet, 'Carers');

  // All Documents sheet
  const docRows = carers.flatMap(carer =>
    carer.documents.map(doc => ({
      'Carer Name': carer.name,
      'Document Type': doc.documentTypeDisplay,
      'Status': doc.status === 'compliant' ? 'COMPLIANT' :
        doc.status === 'expiring_soon' ? 'EXPIRING SOON' : 'EXPIRED',
      'Issue Date': doc.issueDate ? format(parseISO(doc.issueDate), 'dd/MM/yyyy') : '-',
      'Expiry Date': doc.expiryDate ? format(parseISO(doc.expiryDate), 'dd/MM/yyyy') : '-',
      'Days Until Expiry': doc.daysUntilExpiry ?? '-',
      'Certificate Number': doc.certificateNumber || '-',
      'Issuing Organization': doc.issuingOrganization || '-',
      'Course Name': doc.courseName || '-',
      'Source File': doc.fileName,
    }))
  );

  const docsSheet = XLSX.utils.json_to_sheet(docRows);
  docsSheet['!cols'] = [
    { wch: 25 }, { wch: 30 }, { wch: 15 },
    { wch: 12 }, { wch: 12 }, { wch: 15 },
    { wch: 20 }, { wch: 25 }, { wch: 30 }, { wch: 35 }
  ];
  XLSX.utils.book_append_sheet(wb, docsSheet, 'All Documents');

  // Action Items sheet
  if (actionItems.length > 0) {
    const actionRows = actionItems.map(item => ({
      'Priority': item.priority.toUpperCase(),
      'Carer Name': item.carerName,
      'Document Type': item.documentType,
      'Issue': item.issue,
      'Due Date': item.dueDate ? format(parseISO(item.dueDate), 'dd/MM/yyyy') : '-',
      'Recommended Action': item.recommendedAction,
    }));

    const actionsSheet = XLSX.utils.json_to_sheet(actionRows);
    actionsSheet['!cols'] = [
      { wch: 10 }, { wch: 25 }, { wch: 25 },
      { wch: 30 }, { wch: 12 }, { wch: 50 }
    ];
    XLSX.utils.book_append_sheet(wb, actionsSheet, 'Action Items');
  }

  // Generate and download
  const fileName = `AuditReady_Compliance_Report_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * Export compliance data to PDF
 */
export function exportToPdf(carers: Carer[], organizationName: string = 'Healthcare Provider') {
  const doc = new jsPDF();
  const metrics = calculateMetrics(carers);
  const actionItems = generateActionItems(carers);
  let y = 20;

  // Header
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('AuditReady Compliance Report', 20, y);
  y += 10;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${format(new Date(), 'dd MMMM yyyy HH:mm')}`, 20, y);
  y += 5;
  doc.text(`Organization: ${organizationName}`, 20, y);
  y += 15;

  // Summary box
  doc.setFillColor(240, 249, 244);
  doc.rect(20, y, 170, 40, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Compliance Summary', 25, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  y += 15;
  doc.text(`Total Carers: ${metrics.totalCarers}`, 25, y);
  doc.text(`Compliance Rate: ${metrics.compliancePercentage}%`, 100, y);
  y += 6;
  doc.text(`Fully Compliant: ${metrics.compliantCarers}`, 25, y);
  doc.text(`Expiring Soon: ${metrics.expiringCarers}`, 100, y);
  y += 6;
  doc.text(`Non-Compliant: ${metrics.nonCompliantCarers}`, 25, y);
  doc.text(`Documents Processed: ${metrics.totalDocuments}`, 100, y);
  y += 25;

  // Action items (urgent items first)
  const urgentItems = actionItems.filter(i => i.priority === 'urgent');
  if (urgentItems.length > 0) {
    doc.setFillColor(254, 226, 226);
    doc.rect(20, y, 170, 8 + urgentItems.length * 6, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(153, 27, 27);
    doc.text('URGENT ACTION REQUIRED', 25, y + 6);
    y += 12;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    urgentItems.forEach(item => {
      const text = `${item.carerName}: ${item.issue}`;
      doc.text(text.substring(0, 80), 25, y);
      y += 6;
    });
    y += 10;
    doc.setTextColor(0, 0, 0);
  }

  // Carers list
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Carer Compliance Status', 20, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  carers.forEach((carer) => {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }

    const statusColor = carer.overallStatus === 'compliant' ? [34, 197, 94] :
      carer.overallStatus === 'expiring_soon' ? [234, 179, 8] : [239, 68, 68];

    doc.setFillColor(statusColor[0], statusColor[1], statusColor[2]);
    doc.circle(25, y - 1.5, 2, 'F');

    const status = carer.overallStatus === 'compliant' ? 'COMPLIANT' :
      carer.overallStatus === 'expiring_soon' ? 'EXPIRING' : 'NON-COMPLIANT';

    doc.text(`${carer.name}`, 30, y);
    doc.text(`${status} - ${carer.documents.length} documents`, 100, y);
    y += 6;
  });

  y += 10;

  // Footer
  if (y > 260) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text('This report aligns with HIQA National Standards for Home Support Services', 20, y);
  y += 4;
  doc.text('and Health (Amendment) (Licensing of Professional Home Support Providers) Bill 2024', 20, y);
  y += 8;
  doc.text('Generated by AuditReady - Healthcare Compliance Automation', 20, y);

  // Save
  const fileName = `AuditReady_Compliance_Report_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  doc.save(fileName);
}
