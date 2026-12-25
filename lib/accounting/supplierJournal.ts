import { AccountSubType, AccountType } from '@/lib/models/Account';

export function supplierJournalError(type: string, entries: any[], accounts: any[], income: boolean) {
  if (type !== 'journal') return 'Supplier references require a journal voucher';
  const byId = new Map(accounts.map(account => [String(account._id), account]));
  if (!income) {
    return entries.some(entry => byId.get(String(entry.accountId))?.subType === AccountSubType.ACCOUNTS_PAYABLE)
      ? null : 'Supplier journals must include Accounts Payable';
  }
  const valid = entries.every(entry => {
    const account = byId.get(String(entry.accountId));
    const debit = Number(entry.debit || 0);
    const credit = Number(entry.credit || 0);
    if (!account) return false;
    if (debit > 0 && credit === 0) {
      return account.type === AccountType.ASSET &&
        [AccountSubType.CASH, AccountSubType.PETTY_CASH, AccountSubType.BANK].includes(account.subType);
    }
    return credit > 0 && debit === 0 && account.type === AccountType.REVENUE;
  });
  return valid && entries.some(e => e.debit > 0) && entries.some(e => e.credit > 0)
    ? null : 'For income received, debit cash or bank and credit revenue. Supplier payable stays unchanged.';
}
