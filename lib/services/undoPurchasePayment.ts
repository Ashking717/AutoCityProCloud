import mongoose from 'mongoose';
import Purchase from '@/lib/models/Purchase';
import Supplier from '@/lib/models/Supplier';
import Voucher from '@/lib/models/Voucher';
import ActivityLog from '@/lib/models/ActivityLog';
import LedgerEntry from '@/lib/models/LedgerEntry';
import Account, { AccountSubType } from '@/lib/models/Account';
import { createPostedVoucher, reversePostedVoucher } from './voucherPostingService';
import { supplierLedgerBalance } from './supplierLedgerBalance';

const round = (value: number) => Number(value.toFixed(2));

// Each bill payment is reversible only once, keyed by the original voucher.
export async function undoPurchasePayment(purchaseId: string, voucherId: string, reason: string,
  outletId: mongoose.Types.ObjectId, userId: mongoose.Types.ObjectId, username: string) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const purchase = await Purchase.findOne({ _id: purchaseId, outletId }).session(session);
      const payment = purchase?.payments?.find(p => String(p.voucherId) === voucherId);
      if (!purchase || !payment) throw new Error('Bill payment not found');
      if (payment.reversalVoucherId) return { reversalVoucherId: payment.reversalVoucherId, idempotent: true };
      if (!['COMPLETED', 'PAID'].includes(purchase.status) || payment.supplierReassignedAt) {
        throw new Error('Cannot undo a payment on this bill');
      }
      const initial = String(purchase.voucherId) === voucherId;
      const voucher = await Voucher.findOne({ _id: voucherId, outletId, referenceId: purchase._id,
        referenceType: initial ? 'PURCHASE' : 'PURCHASE_PAYMENT', status: { $in: ['posted', 'approved'] },
      }).session(session);
      if (!voucher || await LedgerEntry.countDocuments({ outletId, voucherId }).session(session) !== voucher.entries.length) {
        throw new Error('Cannot undo shared or incomplete postings. Reconcile the original payment first.');
      }
      const amount = payment.amount;
      const discount = payment.discount || 0;
      const settlement = round(amount + discount);
      const totalDiscount = purchase.settlementDiscountTotal || 0;
      if (!(settlement > 0) || purchase.amountPaid < amount || totalDiscount < discount ||
        round(purchase.amountPaid + purchase.balanceDue + totalDiscount + (purchase.returnedTotal || 0)) !== round(purchase.grandTotal)) {
        throw new Error('Cannot undo a refunded or inconsistent payment. Reconcile this bill first.');
      }
      if (discount) {
        // Legacy bills only stored the aggregate discount per item.
        const shares = payment.discountShares?.length ? payment.discountShares :
          (totalDiscount === discount ? purchase.items.map(item => item.settlementDiscountRemaining || 0) : []);
        if (shares.length !== purchase.items.length || round(shares.reduce((s, v) => s + v, 0)) !== discount ||
          purchase.items.some((item, i) => (item.settlementDiscountRemaining || 0) < shares[i] || (shares[i] && item.returnedQuantity))) {
          throw new Error('Cannot undo a discount affected by returns or missing its allocation. Reconcile this bill first.');
        }
        purchase.items.forEach((item, i) => {
          item.settlementDiscountRemaining = round((item.settlementDiscountRemaining || 0) - shares[i]);
        });
      }
      const payable = await Account.findOne({ outletId, subType: AccountSubType.ACCOUNTS_PAYABLE, isSystem: true, isActive: true }).session(session);
      if (!payable) throw new Error('Accounts Payable not found');
      const date = new Date();
      let reversal;
      if (initial) {
        // Only offset the tender line. The goods, VAT and original voucher stay posted.
        const credits = voucher.entries.filter(e => e.credit > 0 && String(e.accountId) !== String(payable._id));
        if (discount || credits.length !== 1 || credits[0].credit !== amount ||
          !await Account.exists({ outletId, _id: credits[0].accountId, isActive: true,
            subType: { $in: [AccountSubType.CASH, AccountSubType.PETTY_CASH, AccountSubType.BANK] } }).session(session)) {
          throw new Error('Cannot identify the initial payment. Reconcile the purchase first.');
        }
        reversal = (await createPostedVoucher({
          voucherType: 'journal', date, outletId, createdBy: userId,
          referenceId: purchaseId, referenceType: 'PURCHASE', referenceNumber: purchase.purchaseNumber,
          postingKey: `purchase:${purchaseId}:undo-initial:${voucherId}`,
          narration: `Undo initial payment for ${purchase.purchaseNumber} — ${reason}`,
          entries: [{ accountId: credits[0].accountId, debit: amount }, { accountId: payable._id, credit: amount }],
          metadata: { source: 'PURCHASE_INITIAL_PAYMENT_UNDO', originalVoucherId: voucherId },
        }, session)).voucher;
      } else {
        const debit = voucher.entries.find(e => String(e.accountId) === String(payable._id));
        if (debit?.debit !== settlement || voucher.totalDebit !== settlement ||
          Number(voucher.metadata?.discount || 0) !== discount) throw new Error('Reconcile payment totals before undoing');
        reversal = (await reversePostedVoucher(voucherId, outletId, userId, reason, session)).reversal;
      }
      if (!reversal) throw new Error('Cannot verify the reversal voucher');
      payment.reversalVoucherId = reversal._id as mongoose.Types.ObjectId;
      payment.reversalReason = reason;
      payment.reversedAt = date;
      purchase.amountPaid = round(purchase.amountPaid - amount);
      purchase.balanceDue = round(purchase.balanceDue + settlement);
      purchase.settlementDiscountTotal = round(totalDiscount - discount);
      purchase.status = 'COMPLETED';
      if (!purchase.amountPaid) purchase.paymentMethod = 'CREDIT';
      await purchase.save({ session });
      const currentBalance = await supplierLedgerBalance(outletId, purchase.supplierId, session);
      const update = await Supplier.updateOne({ _id: purchase.supplierId, outletId }, { $set: { currentBalance } }, { session });
      if (!update.matchedCount) throw new Error('Supplier not found');
      await ActivityLog.create([{ userId, username, outletId, actionType: 'update', module: 'purchases', timestamp: date,
        description: `Reopened QAR ${settlement.toFixed(2)} on ${purchase.purchaseNumber} via ${reversal.voucherNumber} — ${reason}`,
      }], { session });
      return { reversalVoucherId: reversal._id, balanceDue: purchase.balanceDue };
    });
  } finally {
    await session.endSession();
  }
}
