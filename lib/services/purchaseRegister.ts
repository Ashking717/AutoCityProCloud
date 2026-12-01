export const purchaseRegisterStatuses = ['COMPLETED', 'PAID'];

export function purchaseRegisterTotal(bills: ReadonlyArray<{ grandTotal?: number }>) {
  return Number(bills.reduce((sum, bill) => sum + Number(bill.grandTotal || 0), 0).toFixed(2));
}
