// lib/utils/closingPdfGenerator.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/* =========================================================
   Types
   ========================================================= */

interface ClosingData {
  _id: string;
  closingType: 'day' | 'month';
  closingDate: string;
  periodStart: string;
  periodEnd: string;
  status: string;

  // Revenue
  totalRevenue: number;
  
  // Costs
  totalCOGS: number;
  totalPurchases: number;
  purchaseInventoryMovement?: number;
  totalExpenses: number;
  totalCosts: number;
  
  // Profit
  grossProfit: number;
  netProfit: number;
  grossProfitMargin: number;
  netProfitMargin: number;

  // Cash & Bank
  openingCash: number;
  openingBank: number;
  closingCash: number;
  closingBank: number;

  cashSales: number;
  bankSales?: number;

  // Movements (from ledger)
  cashReceipts?: number;
  cashPayments?: number;
  bankReceipts?: number;
  bankPayments?: number;
  cashMovement?: number;
  bankMovement?: number;
  netMovement?: number;

  // Balances
  totalOpeningBalance?: number;
  totalClosingBalance?: number;

  // Metrics
  salesCount: number;
  purchasesCount?: number;
  expensesCount?: number;

  totalDiscount: number;
  totalTax: number;

  // Inventory
  openingStock: number;
  closingStock: number;
  stockValue: number;
  stockChange?: number;

  // Liabilities
  accountsPayable?: number;

  // Ledger Stats
  ledgerEntriesCount?: number;
  trialBalanceMatched?: boolean;
  totalDebits?: number;
  totalCredits?: number;

  // Audit
  closedBy: {
    firstName: string;
    lastName: string;
  };
  closedAt: string;
  notes?: string;
}

interface SaleItem {
  invoiceNumber: string;
  saleDate: string;
  customerName?: string;
  grandTotal: number;
  paymentMethod: string;
  items?: any[];
}

interface ExpenseItem {
  voucherNumber: string;
  date: string;
  description: string;
  amount: number;
  category?: string;
}

interface PurchaseItem {
  voucherNumber: string;
  date: string;
  supplierName?: string;
  amount: number;
}

interface Address {
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

interface PDFData {
  closing: ClosingData;
  sales?: SaleItem[];
  expenses?: ExpenseItem[];
  purchases?: PurchaseItem[];
  outletName?: string;
  outletAddress?: string | Address;
}

/* =========================================================
   Theme
   ========================================================= */

const COLORS = {
  primary: '#932222',
  white: '#FFFFFF',
  lightGray: '#F3F4F6',
  mediumGray: '#9CA3AF',
  darkGray: '#4B5563',
  black: '#000000',
  green: '#10B981',
  red: '#EF4444',
  blue: '#3B82F6',
  amber: '#F59E0B',
  orange: '#F97316',
  purple: '#8B5CF6',
};

/* =========================================================
   Helpers
   ========================================================= */

async function loadImageAsBase64(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('Canvas error');
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = src;
  });
}

function formatCurrency(amount: number): string {
  return `QAR ${amount.toFixed(2)}`;
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* =========================================================
   PDF Generator
   ========================================================= */

export async function generateClosingPDF(data: PDFData): Promise<Blob> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const logoBase64 = await loadImageAsBase64('/logo.png');
  const { closing, sales = [], expenses = [], purchases = [] } = data;

  const outletName = data.outletName || 'AutoCity Pro';
  const outletAddress =
    typeof data.outletAddress === 'string'
      ? data.outletAddress
      : data.outletAddress
      ? [
          data.outletAddress.street,
          data.outletAddress.city,
          data.outletAddress.state,
          data.outletAddress.country,
          data.outletAddress.postalCode,
        ]
          .filter(Boolean)
          .join(', ')
      : '';

  let yPosition = 20;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  const checkAddPage = (space: number) => {
    if (yPosition + space > pageHeight - 20) {
      doc.addPage();
      yPosition = 20;
    }
  };

  /* ================= HEADER ================= */

  doc.setFillColor(COLORS.primary);
  doc.rect(0, 0, pageWidth, 55, 'F');
  doc.addImage(logoBase64, 'PNG', margin, 8, 30, 30);

  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text(outletName, pageWidth / 2, 22, { align: 'center' });

  if (outletAddress) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(outletAddress, pageWidth / 2, 30, { align: 'center' });
  }

  const closingTypeText = closing.closingType === 'day' ? 'Daily' : 'Monthly';
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(`${closingTypeText} Closing Report`, pageWidth / 2, 42, {
    align: 'center',
  });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Ledger-Driven Accounting System`, pageWidth / 2, 49, { align: 'center' });

  yPosition = 65;

  /* ================= PERIOD INFO BOX ================= */

  doc.setFillColor(COLORS.lightGray);
  doc.roundedRect(margin, yPosition, contentWidth, 35, 2, 2, 'F');

  doc.setTextColor(COLORS.black);
  doc.setFontSize(10);

  const periodStart = formatDate(closing.periodStart);
  const periodEnd = formatDate(closing.periodEnd);
  const closedAt = formatDateTime(closing.closedAt);

  // Left column
  doc.setFont('helvetica', 'bold');
  doc.text('Period:', margin + 5, yPosition + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(`${periodStart} to ${periodEnd}`, margin + 25, yPosition + 8);

  doc.setFont('helvetica', 'bold');
  doc.text('Status:', margin + 5, yPosition + 16);
  doc.setFont('helvetica', 'normal');
  const statusText = closing.status.toUpperCase();
  const statusColor = closing.status === 'closed' ? COLORS.green : COLORS.amber;
  doc.setTextColor(statusColor);
  doc.text(statusText, margin + 25, yPosition + 16);
  doc.setTextColor(COLORS.black);

  doc.setFont('helvetica', 'bold');
  doc.text('Closed By:', margin + 5, yPosition + 24);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${closing.closedBy.firstName} ${closing.closedBy.lastName}`,
    margin + 25,
    yPosition + 24
  );

  // Right column
  doc.setFont('helvetica', 'bold');
  doc.text('Closing Date:', pageWidth / 2 + 10, yPosition + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(formatDate(closing.closingDate), pageWidth / 2 + 40, yPosition + 8);

  doc.setFont('helvetica', 'bold');
  doc.text('Closed At:', pageWidth / 2 + 10, yPosition + 16);
  doc.setFont('helvetica', 'normal');
  doc.text(closedAt, pageWidth / 2 + 40, yPosition + 16);

  if (closing.trialBalanceMatched !== undefined) {
    doc.setFont('helvetica', 'bold');
    doc.text('Trial Balance:', pageWidth / 2 + 10, yPosition + 24);
    doc.setFont('helvetica', 'normal');
    const tbText = closing.trialBalanceMatched ? '✓ Matched' : '✗ Not Matched';
    const tbColor = closing.trialBalanceMatched ? COLORS.green : COLORS.red;
    doc.setTextColor(tbColor);
    doc.text(tbText, pageWidth / 2 + 40, yPosition + 24);
    doc.setTextColor(COLORS.black);
  }

  yPosition += 45;

  /* ================= EXECUTIVE SUMMARY ================= */

  checkAddPage(100);
  doc.setFillColor(COLORS.primary);
  doc.rect(margin, yPosition, contentWidth, 8, 'F');
  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('EXECUTIVE SUMMARY', margin + 5, yPosition + 6);

  yPosition += 12;

  const executiveSummaryRows = [
    [
      'Total Revenue',
      formatCurrency(closing.totalRevenue),
      `${closing.salesCount} sales`,
    ],
  ];

  // Add COGS and Gross Profit if COGS exists
  if (closing.totalCOGS > 0) {
    executiveSummaryRows.push(
      [
        'Cost of Goods Sold',
        formatCurrency(closing.totalCOGS),
        'From ledger entries',
      ],
      [
        'Gross Profit',
        formatCurrency(closing.grossProfit),
        `${closing.grossProfitMargin.toFixed(1)}% margin`,
      ]
    );
  }

  executiveSummaryRows.push(
    [
      'Total Costs',
      formatCurrency(closing.totalCosts),
      `COGS + Expenses`,
    ],
    [
      'Net Profit / Loss',
      formatCurrency(closing.netProfit),
      `${closing.netProfitMargin.toFixed(1)}% margin`,
    ],
    [
      'Cash Position',
      formatCurrency(closing.closingCash),
      `From ${formatCurrency(closing.openingCash)}`,
    ],
    [
      'Bank Position',
      formatCurrency(closing.closingBank),
      `From ${formatCurrency(closing.openingBank)}`,
    ]
  );

  autoTable(doc, {
    startY: yPosition,
    theme: 'grid',
    head: [['Metric', 'Amount', 'Details']],
    body: executiveSummaryRows,
    styles: { fontSize: 10, cellPadding: 3 },
    headStyles: {
      fillColor: [147, 34, 34],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 60 },
      1: { halign: 'right', cellWidth: 40 },
      2: { fontSize: 9, textColor: [75, 85, 99] },
    },
    didParseCell: (data) => {
      // Highlight Gross Profit if exists
      if (closing.totalCOGS > 0 && data.row.index === 2 && data.section === 'body') {
        data.cell.styles.fillColor = [59, 130, 246]; // Blue
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = 'bold';
      }
      // Highlight Net Profit
      const netProfitIndex = closing.totalCOGS > 0 ? 4 : 2;
      if (data.row.index === netProfitIndex && data.section === 'body') {
        data.cell.styles.fillColor =
          closing.netProfit >= 0 ? [16, 185, 129] : [239, 68, 68];
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  /* ================= PROFIT & LOSS STATEMENT ================= */

  checkAddPage(120);
  doc.setFillColor(COLORS.primary);
  doc.rect(margin, yPosition, contentWidth, 8, 'F');
  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.text('PROFIT & LOSS STATEMENT', margin + 5, yPosition + 6);

  yPosition += 12;

  const plRows = [
    [
      'Revenue',
      formatCurrency(closing.totalRevenue),
      closing.salesCount.toString(),
      '100.0%',
    ],
  ];

  // Add COGS section if exists
  if (closing.totalCOGS > 0) {
    plRows.push(
      [
        'Less: Cost of Goods Sold',
        `(${formatCurrency(closing.totalCOGS)})`,
        '-',
        closing.totalRevenue > 0
          ? `${((closing.totalCOGS / closing.totalRevenue) * 100).toFixed(1)}%`
          : '0.0%',
      ],
      [
        'Gross Profit',
        formatCurrency(closing.grossProfit),
        '-',
        `${closing.grossProfitMargin.toFixed(1)}%`,
      ]
    );
  }

  plRows.push(
    [
      'Less: Operating Expenses',
      `(${formatCurrency(closing.totalExpenses)})`,
      String(closing.expensesCount ?? 0),
      closing.totalRevenue > 0
        ? `${((closing.totalExpenses / closing.totalRevenue) * 100).toFixed(1)}%`
        : '0.0%',
    ],
    [
      'Net Profit / Loss',
      formatCurrency(closing.netProfit),
      '-',
      `${closing.netProfitMargin.toFixed(1)}%`,
    ]
  );

  autoTable(doc, {
    startY: yPosition,
    theme: 'striped',
    head: [['Category', 'Amount', 'Count', '% of Revenue']],
    body: plRows,
    styles: { fontSize: 10, cellPadding: 3 },
    headStyles: {
      fillColor: [147, 34, 34],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right' },
      2: { halign: 'center' },
      3: { halign: 'right', fontSize: 9 },
    },
    didParseCell: (data) => {
      // Highlight Gross Profit row
      if (closing.totalCOGS > 0 && data.row.index === 2 && data.section === 'body') {
        data.cell.styles.fillColor = [59, 130, 246];
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = 'bold';
      }
      // Highlight Net Profit row (last row)
      if (data.row.index === plRows.length - 1 && data.section === 'body') {
        data.cell.styles.fillColor =
          closing.netProfit >= 0 ? [16, 185, 129] : [239, 68, 68];
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  /* ================= COST BREAKDOWN ================= */

  checkAddPage(70);
  doc.setFillColor(COLORS.orange);
  doc.rect(margin, yPosition, contentWidth, 8, 'F');
  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.text('DETAILED COST BREAKDOWN', margin + 5, yPosition + 6);

  yPosition += 12;

  const costRows = [];
  if (closing.totalCOGS > 0) {
    costRows.push(['Cost of Goods Sold (COGS)', formatCurrency(closing.totalCOGS)]);
  }
  if (closing.purchaseInventoryMovement !== undefined) {
    costRows.push(['Purchase register', formatCurrency(closing.totalPurchases)],
      ['Net inventory postings for purchases', formatCurrency(closing.purchaseInventoryMovement)]);
  } else {
    costRows.push(['Purchases (as recorded)', formatCurrency(closing.totalPurchases)]);
  }
  costRows.push(
    ['Operating Expenses', formatCurrency(closing.totalExpenses)],
    ['Discounts Given', formatCurrency(closing.totalDiscount)],
    ['Tax Collected (VAT)', formatCurrency(closing.totalTax)]
  );

  autoTable(doc, {
    startY: yPosition,
    theme: 'grid',
    body: costRows,
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 100 },
      1: { halign: 'right' },
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  /* ================= LEDGER-DRIVEN CASH FLOW ================= */

  checkAddPage(85);
  doc.setFillColor(COLORS.blue);
  doc.rect(margin, yPosition, contentWidth, 8, 'F');
  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.text('CASH FLOW ANALYSIS (Ledger-Driven)', margin + 5, yPosition + 6);

  yPosition += 12;

  doc.setFontSize(8);
  doc.setTextColor(COLORS.mediumGray);
  doc.setFont('helvetica', 'italic');
  doc.text(
    'All balances calculated from double-entry ledger. Sales figures shown for reference only.',
    margin + 5,
    yPosition - 2
  );
  doc.setTextColor(COLORS.black);

  const cashMovement = closing.cashMovement ?? (closing.closingCash - closing.openingCash);
  const cashMovementText =
    cashMovement >= 0
      ? `+${formatCurrency(Math.abs(cashMovement))}`
      : `-${formatCurrency(Math.abs(cashMovement))}`;

  autoTable(doc, {
    startY: yPosition,
    theme: 'grid',
    body: [
      ['Opening Cash Balance (Ledger)', formatCurrency(closing.openingCash)],
      ['Cash Sales (Informational)', formatCurrency(closing.cashSales)],
      ['Total Cash Receipts (Ledger)', formatCurrency(closing.cashReceipts ?? 0)],
      ['Total Cash Payments (Ledger)', `(${formatCurrency(closing.cashPayments ?? 0)})`],
      ['Net Cash Movement', cashMovementText],
      ['Closing Cash Balance (Ledger)', formatCurrency(closing.closingCash)],
    ],
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 100 },
      1: { halign: 'right' },
    },
    didParseCell: (data) => {
      if (data.row.index === 4) {
        data.cell.styles.fillColor = [243, 244, 246];
        data.cell.styles.fontStyle = 'bold';
      }
      if (data.row.index === 5) {
        data.cell.styles.fillColor = [59, 130, 246];
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  /* ================= LEDGER-DRIVEN BANK FLOW ================= */

  checkAddPage(75);
  doc.setFillColor(COLORS.green);
  doc.rect(margin, yPosition, contentWidth, 8, 'F');
  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.text('BANK FLOW ANALYSIS (Ledger-Driven)', margin + 5, yPosition + 6);

  yPosition += 12;

  const bankMovement = closing.bankMovement ?? (closing.closingBank - closing.openingBank);
  const bankMovementText =
    bankMovement >= 0
      ? `+${formatCurrency(Math.abs(bankMovement))}`
      : `-${formatCurrency(Math.abs(bankMovement))}`;

  autoTable(doc, {
    startY: yPosition,
    theme: 'grid',
    body: [
      ['Opening Bank Balance (Ledger)', formatCurrency(closing.openingBank)],
      ['Bank Sales (Informational)', formatCurrency(closing.bankSales ?? 0)],
      ['Total Bank Receipts (Ledger)', formatCurrency(closing.bankReceipts ?? 0)],
      ['Total Bank Payments (Ledger)', `(${formatCurrency(closing.bankPayments ?? 0)})`],
      ['Net Bank Movement', bankMovementText],
      ['Closing Bank Balance (Ledger)', formatCurrency(closing.closingBank)],
    ],
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 100 },
      1: { halign: 'right' },
    },
    didParseCell: (data) => {
      if (data.row.index === 4) {
        data.cell.styles.fillColor = [243, 244, 246];
        data.cell.styles.fontStyle = 'bold';
      }
      if (data.row.index === 5) {
        data.cell.styles.fillColor = [16, 185, 129];
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  /* ================= TOTAL BALANCE SUMMARY ================= */

  checkAddPage(50);
  doc.setFillColor(COLORS.purple);
  doc.rect(margin, yPosition, contentWidth, 8, 'F');
  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL BALANCE SUMMARY', margin + 5, yPosition + 6);

  yPosition += 12;

  const totalOpening = closing.totalOpeningBalance ?? 0;
  const totalClosing = closing.totalClosingBalance ?? 0;
  const totalMovement = closing.netMovement ?? (totalClosing - totalOpening);

  autoTable(doc, {
    startY: yPosition,
    theme: 'grid',
    body: [
      ['Total Opening Balance (Cash + Bank)', formatCurrency(totalOpening)],
      ['Total Closing Balance (Cash + Bank)', formatCurrency(totalClosing)],
      ['Net Change', formatCurrency(totalMovement)],
    ],
    styles: { fontSize: 11, cellPadding: 4 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 100 },
      1: { halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.row.index === 1) {
        data.cell.styles.fillColor = [139, 92, 246];
        data.cell.styles.textColor = [255, 255, 255];
      }
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  /* ================= INVENTORY ANALYSIS ================= */

  checkAddPage(60);
  doc.setFillColor(COLORS.primary);
  doc.rect(margin, yPosition, contentWidth, 8, 'F');
  doc.setTextColor(COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.text('INVENTORY ANALYSIS', margin + 5, yPosition + 6);

  yPosition += 12;

  const stockChange = closing.stockChange ?? (closing.closingStock - closing.openingStock);
  const stockChangeText =
    stockChange >= 0 ? `+${stockChange} units` : `${stockChange} units`;

  autoTable(doc, {
    startY: yPosition,
    theme: 'striped',
    body: [
      ['Opening Stock', `${closing.openingStock} units`, '-'],
      ['Closing Stock', `${closing.closingStock} units`, '-'],
      ['Stock Change', stockChangeText, '-'],
      ['Inventory Value', formatCurrency(closing.stockValue), 'At cost price'],
    ],
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 70 },
      1: { halign: 'right', cellWidth: 50 },
      2: { fontSize: 9, textColor: [75, 85, 99] },
    },
    didParseCell: (data) => {
      if (data.row.index === 2) {
        data.cell.styles.fillColor = [243, 244, 246];
      }
      if (data.row.index === 3) {
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  /* ================= LIABILITIES ================= */

  if (closing.accountsPayable !== undefined && closing.accountsPayable > 0) {
    checkAddPage(40);
    doc.setFillColor(COLORS.amber);
    doc.rect(margin, yPosition, contentWidth, 8, 'F');
    doc.setTextColor(COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.text('LIABILITIES', margin + 5, yPosition + 6);

    yPosition += 12;

    autoTable(doc, {
      startY: yPosition,
      theme: 'grid',
      body: [['Accounts Payable', formatCurrency(closing.accountsPayable)]],
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 100 },
        1: { halign: 'right' },
      },
      margin: { left: margin, right: margin },
    });

    yPosition = (doc as any).lastAutoTable.finalY + 10;
  }

  /* ================= LEDGER STATISTICS ================= */

  if (closing.ledgerEntriesCount !== undefined) {
    checkAddPage(50);
    doc.setFillColor(COLORS.darkGray);
    doc.rect(margin, yPosition, contentWidth, 8, 'F');
    doc.setTextColor(COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.text('LEDGER STATISTICS', margin + 5, yPosition + 6);

    yPosition += 12;

    autoTable(doc, {
      startY: yPosition,
      theme: 'grid',
      body: [
        ['Total Ledger Entries', String(closing.ledgerEntriesCount)],
        [
          'Total Debits',
          closing.totalDebits !== undefined
            ? formatCurrency(closing.totalDebits)
            : 'N/A',
        ],
        [
          'Total Credits',
          closing.totalCredits !== undefined
            ? formatCurrency(closing.totalCredits)
            : 'N/A',
        ],
        [
          'Trial Balance Status',
          closing.trialBalanceMatched ? '✓ Matched' : '✗ Not Matched',
        ],
      ],
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 100 },
        1: { halign: 'right' },
      },
      didParseCell: (data) => {
        if (data.row.index === 3) {
          const matched = closing.trialBalanceMatched;
          data.cell.styles.fillColor = matched ? [16, 185, 129] : [239, 68, 68];
          data.cell.styles.textColor = [255, 255, 255];
          data.cell.styles.fontStyle = 'bold';
        }
      },
      margin: { left: margin, right: margin },
    });

    yPosition = (doc as any).lastAutoTable.finalY + 10;
  }

  /* ================= NOTES ================= */

  if (closing.notes && closing.notes.trim().length > 0) {
    checkAddPage(30);
    doc.setFillColor(COLORS.lightGray);
    doc.roundedRect(margin, yPosition, contentWidth, 'auto' as any, 2, 2, 'F');

    doc.setTextColor(COLORS.black);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('NOTES:', margin + 5, yPosition + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const splitNotes = doc.splitTextToSize(closing.notes, contentWidth - 10);
    doc.text(splitNotes, margin + 5, yPosition + 14);

    yPosition += 20 + splitNotes.length * 4;
  }

  /* ================= DETAILED SALES (if daily) ================= */

  if (closing.closingType === 'day' && sales.length > 0) {
    doc.addPage();
    yPosition = 20;

    doc.setFillColor(COLORS.primary);
    doc.rect(margin, yPosition, contentWidth, 8, 'F');
    doc.setTextColor(COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('DETAILED SALES TRANSACTIONS', margin + 5, yPosition + 6);

    yPosition += 12;

    const salesTableData = sales.slice(0, 50).map((sale) => [
      sale.invoiceNumber,
      formatDate(sale.saleDate),
      sale.customerName || 'Walk-in',
      formatCurrency(sale.grandTotal),
      sale.paymentMethod,
    ]);

    autoTable(doc, {
      startY: yPosition,
      theme: 'striped',
      head: [['Invoice', 'Date', 'Customer', 'Amount', 'Payment']],
      body: salesTableData,
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: {
        fillColor: [147, 34, 34],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 30 },
        1: { cellWidth: 30 },
        2: { cellWidth: 50 },
        3: { halign: 'right', cellWidth: 30 },
        4: { cellWidth: 30 },
      },
      margin: { left: margin, right: margin },
    });

    if (sales.length > 50) {
      yPosition = (doc as any).lastAutoTable.finalY + 5;
      doc.setFontSize(8);
      doc.setTextColor(COLORS.mediumGray);
      doc.text(`Showing first 50 of ${sales.length} sales`, margin, yPosition);
    }
  }

  /* ================= FOOTER ================= */

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Footer line
    doc.setDrawColor(COLORS.mediumGray);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

    // Page numbers
    doc.setFontSize(8);
    doc.setTextColor(COLORS.mediumGray);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - margin - 20,
      pageHeight - 10
    );

    // Generation info
    doc.text(
      `Generated: ${new Date().toLocaleString('en-US')}`,
      margin,
      pageHeight - 10
    );

    // System info
    doc.text(
      'AutoCity Ledger-Driven Accounting',
      pageWidth / 2,
      pageHeight - 10,
      {
        align: 'center',
      }
    );
  }

  return doc.output('blob');
}