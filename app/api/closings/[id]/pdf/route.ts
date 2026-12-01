// app/api/closings/[id]/pdf/route.ts
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db/mongodb';
import Closing from '@/lib/models/Closing';
import Sale from '@/lib/models/Sale';
import { purchaseRegisterStatuses } from '@/lib/services/purchaseRegister';
import Purchase from '@/lib/models/Purchase';
import Expense from '@/lib/models/Expense';
import Product from '@/lib/models/ProductEnhanced';
import Outlet from '@/lib/models/Outlet';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth/jwt';
import { hasPermission } from '@/lib/types/roles';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();

    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = verifyToken(token);
    if (!hasPermission(user.role, 'canViewFinancials')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!user.outletId || !mongoose.Types.ObjectId.isValid(user.outletId)) {
      return NextResponse.json({ error: 'Outlet is required' }, { status: 400 });
    }
    const closingId = params.id;
    if (!mongoose.Types.ObjectId.isValid(closingId)) {
      return NextResponse.json({ error: 'Invalid closing ID' }, { status: 400 });
    }

    // Fetch closing data
    const closing = await Closing.findOne({
      _id: closingId,
      outletId: user.outletId,
    })
      .populate('closedBy', 'firstName lastName')
      .populate('verifiedBy', 'firstName lastName')
      .lean();

    if (!closing) {
      return NextResponse.json({ error: 'Closing not found' }, { status: 404 });
    }

    // Fetch outlet information
    const outlet = await Outlet.findById(user.outletId).lean();

    // Fetch sales data (only for daily closings)
    let sales: any[] = [];
    if (closing.closingType === 'day') {
      sales = await Sale.find({
        outletId: user.outletId,
        saleDate: {
          $gte: new Date(closing.periodStart),
          $lt: new Date(closing.periodEnd),
        },
        status: { $in: ['COMPLETED', 'REFUNDED'] },
      })
        .select('invoiceNumber saleDate customerName grandTotal paymentMethod items returns')
        .lean();
    }

    // Fetch purchases
    const purchasesData = await Purchase.find({
      outletId: user.outletId,
      purchaseDate: {
        $gte: new Date(closing.periodStart),
        $lt: new Date(closing.periodEnd),
      },
      status: closing.purchaseInventoryMovement === undefined ? { $ne: 'CANCELLED' } : { $in: purchaseRegisterStatuses },
    })
      .select('purchaseNumber purchaseDate supplierName amountPaid grandTotal')
      .lean();

    const purchases = purchasesData.map((p: any) => ({
      voucherNumber: p.purchaseNumber || 'N/A',
      date: p.purchaseDate,
      supplierName: p.supplierName || 'Unknown',
      amount: p.grandTotal || 0,
    }));

    // Fetch expenses
    const expensesData = await Expense.find({
      outletId: user.outletId,
      expenseDate: {
        $gte: new Date(closing.periodStart),
        $lt: new Date(closing.periodEnd),
      },
      status: { $ne: 'CANCELLED' },
    })
      .select('expenseNumber expenseDate description category amountPaid grandTotal')
      .lean();

    const expenses = expensesData.map((e: any) => ({
      voucherNumber: e.expenseNumber || 'N/A',
      date: e.expenseDate,
      description: e.description || 'Expense',
      amount: e.grandTotal || 0,
      category: e.category || 'General',
    }));

    // Fetch inventory data
    const products = await Product.find({
      outletId: user.outletId,
      isActive: true,
      currentStock: { $gt: 0 },
    })
      .select('name currentStock costPrice')
      .lean();

    const inventory = products.map((p: any) => ({
      productName: p.name,
      currentStock: p.currentStock || 0,
      costPrice: p.costPrice || 0,
      value: (p.currentStock || 0) * (p.costPrice || 0),
    }));

    // Enrich closing data with calculated fields
    const enrichedClosing = {
      _id: closing._id.toString(),
      closingType: closing.closingType,
      closingDate: closing.closingDate,
      periodStart: closing.periodStart,
      periodEnd: closing.periodEnd,
      status: closing.status,
      
      // Revenue
      totalRevenue: closing.totalRevenue || 0,
      
      // Costs
      totalCOGS: closing.totalCOGS ?? 0,
      totalPurchases: closing.totalPurchases || 0,
      purchaseInventoryMovement: closing.purchaseInventoryMovement,
      totalExpenses: closing.totalExpenses || 0,
      totalCosts: (closing.totalCOGS ?? 0) + (closing.totalExpenses || 0),
      
      // Profit
      grossProfit: closing.grossProfit ?? (closing.totalRevenue - (closing.totalCOGS ?? 0)),
      netProfit: closing.netProfit || 0,
      
      // Margins
      grossProfitMargin: closing.totalRevenue > 0 
        ? ((closing.grossProfit ?? (closing.totalRevenue - (closing.totalCOGS ?? 0))) / closing.totalRevenue) * 100 
        : 0,
      netProfitMargin: closing.totalRevenue > 0 
        ? ((closing.netProfit || 0) / closing.totalRevenue) * 100 
        : 0,
      
      // Cash & Bank
      openingCash: closing.openingCash || 0,
      openingBank: closing.openingBank || 0,
      cashSales: closing.cashSales || 0,
      cashReceipts: closing.cashReceipts || 0,
      cashPayments: closing.cashPayments || 0,
      closingCash: closing.closingCash || 0,
      closingBank: closing.closingBank || 0,
      bankSales: closing.bankSales || 0,
      bankReceipts: closing.bankReceipts || 0,
      bankPayments: closing.bankPayments || 0,
      
      // Balances
      totalOpeningBalance: closing.totalOpeningBalance || 0,
      totalClosingBalance: closing.totalClosingBalance || 0,
      
      // Movements
      cashMovement: (closing.closingCash || 0) - (closing.openingCash || 0),
      bankMovement: (closing.closingBank || 0) - (closing.openingBank || 0),
      netMovement: (closing.totalClosingBalance || 0) - (closing.totalOpeningBalance || 0),
      
      // Metrics
      salesCount: closing.salesCount || 0,
      purchasesCount: closing.purchasesCount || 0,
      expensesCount: closing.expensesCount || 0,
      totalDiscount: closing.totalDiscount || 0,
      totalTax: closing.totalTax || 0,
      
      // Inventory
      openingStock: closing.openingStock || 0,
      closingStock: closing.closingStock || 0,
      stockValue: closing.stockValue || 0,
      stockChange: (closing.closingStock || 0) - (closing.openingStock || 0),
      
      // Ledger Stats
      ledgerEntriesCount: closing.ledgerEntriesCount,
      trialBalanceMatched: closing.trialBalanceMatched,
      totalDebits: closing.totalDebits,
      totalCredits: closing.totalCredits,
      
      // Liabilities
      accountsPayable: closing.accountsPayable,
      
      // Audit
      closedBy: closing.closedBy,
      closedAt: closing.closedAt,
      notes: closing.notes,
    };

    // Prepare PDF data
    const pdfData = {
      closing: enrichedClosing,
      sales: sales.map((s: any) => ({
        invoiceNumber: s.invoiceNumber,
        saleDate: s.saleDate,
        customerName: s.customerName,
        grandTotal: Math.max(0, Number(s.grandTotal || 0) - (s.returns || []).reduce(
          (sum: number, entry: any) => sum + Number(entry.totalAmount || 0),
          0
        )),
        paymentMethod: s.paymentMethod,
        items: s.items,
      })),
      expenses,
      purchases,
      inventory,
      outletName: outlet?.name || 'AutoCity',
      outletAddress: outlet?.address || '',
    };

    return NextResponse.json({ data: pdfData });
  } catch (error: any) {
    console.error('Error generating PDF data:', error);
    return NextResponse.json({ error: 'Failed to load closing export data' }, { status: 500 });
  }
}
