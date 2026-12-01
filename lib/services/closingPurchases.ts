import type { Types } from 'mongoose';
import Account, { AccountSubType } from '@/lib/models/Account';
import LedgerEntry from '@/lib/models/LedgerEntry';
import Purchase from '@/lib/models/Purchase';
import { purchaseRegisterStatuses, purchaseRegisterTotal } from './purchaseRegister';

export async function getClosingPurchases(outletId: string | Types.ObjectId, start: Date, end: Date) {
  const period = { $gte: start, $lt: end };
  const [bills, inventoryAccounts] = await Promise.all([
    Purchase.find({ outletId, purchaseDate: period, status: { $in: purchaseRegisterStatuses } })
      .select('grandTotal amountPaid balanceDue status').lean(),
    Account.distinct('_id', { outletId, subType: AccountSubType.INVENTORY }),
  ]);
  const entries = await LedgerEntry.find({
    outletId, date: period, accountId: { $in: inventoryAccounts },
    referenceType: { $in: ['PURCHASE', 'REVERSAL'] },
  }).select('referenceType referenceId debit credit').lean();

  // Purchase cancellations retain the purchase ID and post with type REVERSAL.
  // Include credits against older bills even when the bill date falls outside this period.
  const reversalIds = entries.filter(entry => entry.referenceType === 'REVERSAL' && entry.referenceId)
    .map(entry => entry.referenceId);
  const purchaseIds = reversalIds.length
    ? await Purchase.distinct('_id', { outletId, _id: { $in: reversalIds } })
    : [];
  const purchaseIdSet = new Set(purchaseIds.map(String));
  const purchaseEntries = entries.filter(entry =>
    entry.referenceType === 'PURCHASE' || purchaseIdSet.has(String(entry.referenceId))
  );
  const inventoryMovement = purchaseEntries.reduce((sum, entry) => sum + (entry.debit || 0) - (entry.credit || 0), 0);
  return {
    bills,
    totalPurchases: purchaseRegisterTotal(bills),
    purchaseInventoryMovement: Number(inventoryMovement.toFixed(2)),
    purchaseLedgerEntries: purchaseEntries.length,
    purchasesFromLedger: new Set(purchaseEntries.filter(entry => entry.referenceId).map(entry => String(entry.referenceId))).size,
  };
}
