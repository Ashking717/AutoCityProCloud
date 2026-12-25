import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import mongoose from 'mongoose';
import { verifyToken } from '@/lib/auth/jwt';
import { hasPermission } from '@/lib/types/roles';
import { connectDB } from '@/lib/db/mongodb';
import Customer from '@/lib/models/Customer';
import ActivityLog from '@/lib/models/ActivityLog';
import { receiveCustomerAdvance } from '@/lib/services/transactionalAccountingService';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  let session: mongoose.ClientSession | undefined;
  try {
    const token = cookies().get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = verifyToken(token);
    if (!user.outletId || !(hasPermission(user.role, 'canProcessSales') || hasPermission(user.role, 'canManageAccounting'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const body = await request.json();
    const key = request.headers.get('idempotency-key')?.trim();
    const amount = Number(body.amount);
    const method = String(body.method || '').toUpperCase();
    const date = body.date ? new Date(body.date) : new Date();
    const reference = String(body.reference || '').trim();
    if (!key || key.length > 160 || !mongoose.isObjectIdOrHexString(params.id) ||
      !Number.isFinite(amount) || amount <= 0 || amount !== Number(amount.toFixed(2)) ||
      !Number.isFinite(date.getTime()) || !['CASH','PETTY_CASH','CARD','BANK_TRANSFER','CHEQUE'].includes(method)) {
      return NextResponse.json({ error: 'A valid customer, idempotency key, date, payment method and positive amount are required' }, { status: 400 });
    }
    await connectDB();
    session = await mongoose.startSession();
    const voucher = await session.withTransaction(async () => {
      const customer = await Customer.findOne({ _id: params.id, outletId: user.outletId, isActive: true, supplierId: null }).session(session!);
      if (!customer) throw new Error('Active customer not found in this outlet');
      const result = await receiveCustomerAdvance(customer, { amount, method, date, reference, key }, user.userId, session!);
      if (result.created) await ActivityLog.create([{
        userId: user.userId, username: user.email, actionType: 'create', module: 'customers',
        description: `Received advance ${amount} for ${customer.name} (${result.voucher.voucherNumber})`,
        outletId: user.outletId, timestamp: new Date(),
      }], { session });
      return result.voucher;
    });
    return NextResponse.json({ success: true, voucher });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: /invalid|not found|closed/i.test(error.message) ? 400 : 500 });
  } finally {
    await session?.endSession();
  }
}
