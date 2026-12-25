'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils/helpers';
import { reportDateRange } from '../reportDates';
import MainLayout from '@/components/layout/MainLayout';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  FileText,
  MoreVertical,
  Printer,
  Truck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function SupplierLedgerPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [error, setError] = useState('');
  const ledgerRequest = useRef(0);
  const [loading, setLoading] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);
  const [ledgerData, setLedgerData] = useState<any>(null);
  const [dateRange, setDateRange] = useState(() => reportDateRange('month'));

  useEffect(() => {
    fetchUser();
    fetchSuppliers();

  }, []);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (res.ok) setUser((await res.json()).user);
    } catch {}
  };

  const fetchSuppliers = async () => {
    setError(''); setLoading(true);
    try {
      const res = await fetch('/api/reports/supplier-ledger', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setSuppliers(data.suppliers || []);
        const linkedId = new URLSearchParams(window.location.search).get('supplierId');
        if (linkedId && data.suppliers?.some((s: { _id: string }) => s._id === linkedId)) {
          await fetchLedger(linkedId);
        }
      } else {
        const message = (await res.json()).error || 'Failed to fetch suppliers'; setError(message); toast.error(message);
      }
    } catch {
      setError('Unable to load suppliers. Please retry.'); toast.error('Failed to fetch suppliers');
    } finally {
      setLoading(false);
    }
  };

  const fetchLedger = async (supplierId: string) => {
    const requestId = ++ledgerRequest.current;
    setError(''); setLoading(true);
    try {
      const res = await fetch(
        `/api/reports/supplier-ledger?supplierId=${supplierId}&fromDate=${dateRange.fromDate}&toDate=${dateRange.toDate}`,
        { credentials: 'include' }
      );
      if (res.ok) {
        const data = await res.json();
        if (requestId !== ledgerRequest.current) return;
        setLedgerData(data);
        setSelectedSupplier(data.supplier);
      } else {
        const message = (await res.json()).error || 'Failed to fetch ledger'; if (requestId !== ledgerRequest.current) return; setError(message); toast.error(message);
      }
    } catch {
      if (requestId !== ledgerRequest.current) return;
      setError('Unable to load supplier ledger. Please retry.'); toast.error('Failed to fetch ledger');
    } finally {
      if (requestId === ledgerRequest.current) setLoading(false);
    }
  };

  const handleBack = () => {
    ++ledgerRequest.current;
    if (new URLSearchParams(window.location.search).has('supplierId')) {
      router.replace('/autocityPro/reports/supplier-ledger', { scroll: false });
    }
    setSelectedSupplier(null);
    setLedgerData(null); setError(''); setLoading(false);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/autocityPro/login';
  };


  if (!selectedSupplier) {
    return (
      <MainLayout user={user} onLogout={handleLogout}>
        <div className="min-h-screen bg-ac-page text-ac-text">
          {error && <div role="alert" className="p-4 bg-red-500/10 text-ac-negative">{error}<button className="ml-4 underline" onClick={() => selectedSupplier ? fetchLedger(selectedSupplier._id) : fetchSuppliers()}>Retry</button></div>}

          <div className="md:hidden bg-gradient-to-br from-ac-panel via-ac-page to-ac-panel border-b border-ac-border backdrop-blur-xl">
            <div className="px-4 py-3">
              <div className="flex items-center gap-3">
                <button aria-label="Go back" onClick={() => router.back()} className="p-2 rounded-xl bg-ac-raised text-ac-text active:scale-95 transition-all">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-xl font-bold text-ac-text">Supplier Ledger</h1>
                  <p className="text-xs text-ac-muted">{suppliers.length} suppliers</p>
                </div>
              </div>
            </div>
          </div>

          <div className="hidden md:block py-5 bg-gradient-to-r from-ac-panel via-ac-panel to-[color:var(--autocity-accent-10)] bg-ac-panel border border-[color:var(--autocity-accent-30)] shadow-lg">
            <div className="px-8">
              <div className="flex items-center gap-3">
                <button onClick={() => router.back()} className="flex items-center gap-2 text-ac-text hover:text-ac-text transition-colors">
                  <ChevronLeft className="h-5 w-5" />
                  <span>Back</span>
                </button>
                <div className="h-8 w-0.5 bg-ac-border"></div>
                <Truck className="h-8 w-8 text-ac-text" />
                <div>
                  <h1 className="text-3xl font-bold text-ac-text">Supplier Ledger</h1>
                  <p className="text-ac-text mt-1">Supplier statements, payments, and payable balances</p>
                </div>
              </div>
            </div>
          </div>

          <div className="px-4 md:px-8 pt-4 md:pt-6 pb-6">
            <p className="mb-4 text-sm text-ac-muted">All-time totals. Payable equals opening plus net purchases and expenses, less paid on bills, plus other payable activity. This difference can include sales offsets, journals, reversals, unallocated payments and legacy record discrepancies. Use the statement reconciliation to inspect posted activity. Sales are shown separately because settlement can use receivables or payable offsets.</p>
            <div className="md:hidden space-y-3">
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[color:var(--autocity-accent)] mx-auto mb-4"></div>
                  <p className="text-ac-muted">Loading suppliers...</p>
                </div>
              ) : suppliers.length === 0 ? (
                <div className="text-center py-12">
                  <Truck className="h-12 w-12 mx-auto mb-2 text-ac-muted" />
                  <p className="text-ac-muted">No suppliers found</p>
                </div>
              ) : (
                suppliers.map((supplier) => (
                  <button
                    key={supplier._id}
                    onClick={() => fetchLedger(supplier._id)}
                    className="w-full bg-ac-panel rounded-xl p-4 border border-ac-border active:scale-[0.98] transition-all text-left"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ac-text break-words">{supplier.name}</p>
                        <p className="text-xs text-ac-muted">{supplier.phone}</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-ac-link flex-shrink-0" />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-ac-muted mb-1">Opening</p>
                        <p className="text-ac-text font-medium break-words tabular-nums">{formatCurrency(Number(supplier.openingBalance ?? 0))}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted mb-1">Net purchases</p>
                        <p className="text-ac-text font-medium break-words tabular-nums">{formatCurrency(supplier.totalPurchases)}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted">Expenses</p>
                        <p className="text-ac-text font-medium tabular-nums">{formatCurrency(supplier.totalExpenses || 0)}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted mb-1">Paid on bills</p>
                        <p className="text-ac-positive font-medium break-words tabular-nums">{formatCurrency(supplier.totalPaid)}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted mb-1">Sales to supplier</p>
                        <p className="text-ac-text font-medium tabular-nums">{formatCurrency(supplier.totalSales || 0)}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted mb-1">Other activity / difference</p>
                        <p className="text-ac-text font-medium tabular-nums">{formatCurrency(supplier.otherPayableActivity || 0)}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted mb-1">Payable</p>
                        <p className={`font-semibold break-words tabular-nums ${supplier.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                          {formatCurrency(supplier.balance)}
                        </p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="hidden md:block bg-ac-panel rounded-xl shadow-lg border border-ac-border overflow-x-auto">
              <table className="min-w-full divide-y divide-ac-border">
                <thead className="bg-ac-raised">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-ac-muted uppercase">Supplier</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Opening</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Net purchases</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Expenses</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Paid on bills</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Sales to supplier</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Other activity / difference</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Payable</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ac-border">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center text-ac-muted">Loading suppliers...</td>
                    </tr>
                  ) : suppliers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center text-ac-muted">No suppliers found</td>
                    </tr>
                  ) : (
                    suppliers.map((supplier) => (
                      <tr key={supplier._id} className="hover:bg-ac-raised transition-colors">
                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-ac-text">{supplier.name}</p>
                          <p className="text-xs text-ac-muted">{supplier.phone}</p>
                        </td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-text">QAR {Number(supplier.openingBalance ?? 0).toFixed(2)}</td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-text">QAR {supplier.totalPurchases.toFixed(2)}</td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-text">QAR {Number(supplier.totalExpenses || 0).toFixed(2)}</td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-positive">QAR {supplier.totalPaid.toFixed(2)}</td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums">{formatCurrency(supplier.totalSales || 0)}</td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums">{formatCurrency(supplier.otherPayableActivity || 0)}</td>
                        <td className="px-6 py-4 text-sm text-right">
                          <span className={`font-semibold ${supplier.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                            QAR {supplier.balance.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => fetchLedger(supplier._id)} className="inline-flex items-center gap-1 text-ac-link hover:text-ac-link transition-colors">
                            <span>View Ledger</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen bg-ac-page text-ac-text">
          {error && <div role="alert" className="p-4 bg-red-500/10 text-ac-negative">{error}<button className="ml-4 underline" onClick={() => selectedSupplier ? fetchLedger(selectedSupplier._id) : fetchSuppliers()}>Retry</button></div>}

        <div className="md:hidden bg-gradient-to-br from-ac-panel via-ac-page to-ac-panel border-b border-ac-border backdrop-blur-xl">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3 min-w-0">
                <button aria-label="Go back" onClick={handleBack} className="p-2 rounded-xl bg-ac-raised text-ac-text active:scale-95 transition-all">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-xl font-bold text-ac-text break-words">{selectedSupplier.name}</h1>
                  <p className="text-xs text-ac-muted truncate">{selectedSupplier.phone}</p>
                </div>
              </div>
              <button aria-label="Report actions" onClick={() => setShowMobileMenu(true)} className="p-2 rounded-xl bg-ac-raised text-ac-text active:scale-95 transition-all">
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <label className="min-w-0 text-xs font-medium text-ac-muted">
                From date
                <input type="date" value={dateRange.fromDate} onChange={(e) => setDateRange({ ...dateRange, fromDate: e.target.value })} className="mt-1 block w-full min-w-0 px-3 py-2 bg-ac-raised border border-ac-border rounded-xl text-ac-text text-xs focus:ring-2 focus:ring-[color:var(--autocity-accent)]" />
              </label>
              <label className="min-w-0 text-xs font-medium text-ac-muted">
                To date
                <input type="date" value={dateRange.toDate} onChange={(e) => setDateRange({ ...dateRange, toDate: e.target.value })} className="mt-1 block w-full min-w-0 px-3 py-2 bg-ac-raised border border-ac-border rounded-xl text-ac-text text-xs focus:ring-2 focus:ring-[color:var(--autocity-accent)]" />
              </label>
            </div>
            <button onClick={() => fetchLedger(selectedSupplier._id)} disabled={loading} className="w-full px-4 py-2 bg-ac-action text-ac-on-accent rounded-xl font-medium disabled:opacity-50 text-sm active:scale-95 transition-all">
              Generate
            </button>
          </div>
        </div>

        <div className="hidden md:block py-12 bg-gradient-to-r from-ac-panel via-ac-panel to-[color:var(--autocity-accent-10)] bg-ac-panel border border-[color:var(--autocity-accent-30)] shadow-lg">
          <div className="px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <button aria-label="Go back" onClick={handleBack} className="p-2 hover:bg-ac-raised rounded-lg transition-colors">
                  <ArrowLeft className="h-6 w-6 text-ac-text" />
                </button>
                <div>
                  <h1 className="text-3xl font-bold text-ac-text">{selectedSupplier.name}</h1>
                  <p className="text-ac-text mt-1">{selectedSupplier.phone} | {selectedSupplier.email}</p>
                </div>
              </div>
              <button aria-label="Print report" onClick={() => window.print()} className="px-4 py-2 bg-ac-raised border border-ac-border rounded-lg hover:bg-ac-border transition-colors">
                <Printer className="h-5 w-5 text-ac-text" />
              </button>
            </div>
          </div>
        </div>

        <div className="hidden md:block px-8 py-6">
          <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="sl-from-date" className="block text-sm font-medium text-ac-text mb-1">From Date</label>
                <input id="sl-from-date" type="date" value={dateRange.fromDate} onChange={(e) => setDateRange({ ...dateRange, fromDate: e.target.value })} className="min-w-0 w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg text-ac-text focus:ring-2 focus:ring-[color:var(--autocity-accent)]" />
              </div>
              <div>
                <label htmlFor="sl-to-date" className="block text-sm font-medium text-ac-text mb-1">To Date</label>
                <input id="sl-to-date" type="date" value={dateRange.toDate} onChange={(e) => setDateRange({ ...dateRange, toDate: e.target.value })} className="min-w-0 w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg text-ac-text focus:ring-2 focus:ring-[color:var(--autocity-accent)]" />
              </div>
              <div className="flex items-end">
                <button onClick={() => fetchLedger(selectedSupplier._id)} disabled={loading} className="w-full px-4 py-2 bg-ac-action text-ac-on-accent rounded-lg disabled:opacity-50 transition-all">
                  Generate Report
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-8 pt-4 md:pt-0 pb-6">
          {ledgerData && (
            <>
              <section className="bg-ac-panel text-ac-text border border-ac-border rounded-xl p-4 mb-6 overflow-x-auto">
                <h2 className="font-semibold mb-2">Payable reconciliation</h2>
                <p className="text-sm text-ac-muted mb-3">{ledgerData.period?.fromDate} to {ledgerData.period?.toDate}. Positive amounts increase the payable. Negative amounts reduce it.</p>
                <table className="w-full text-sm text-left">
                  <thead><tr><th className="p-2">Activity</th><th className="p-2 text-right">Debit</th><th className="p-2 text-right">Credit</th><th className="p-2 text-right">Payable change</th></tr></thead>
                  <tbody>
                    <tr><td className="p-2" colSpan={3}>Opening payable</td><td className="p-2 text-right">{formatCurrency(ledgerData.summary.openingBalance)}</td></tr>
                    {(ledgerData.activity || []).map((activity: any) => (
                      <tr key={activity.type} className="border-t border-ac-border">
                        <td className="p-2">{activity.type.replaceAll('_', ' ').toLowerCase()}</td>
                        <td className="p-2 text-right">{formatCurrency(activity.debit)}</td>
                        <td className="p-2 text-right">{formatCurrency(activity.credit)}</td>
                        <td className="p-2 text-right">{formatCurrency(activity.net)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-ac-border font-semibold"><td className="p-2" colSpan={3}>Closing payable</td><td className="p-2 text-right">{formatCurrency(ledgerData.summary.closingBalance)}</td></tr>
                  </tbody>
                </table>
              </section>
              <section className="bg-ac-panel text-ac-text border border-ac-border rounded-xl p-4 mb-6 overflow-x-auto">
                <h2 className="font-semibold mb-2">Sales to this supplier</h2>
                <p className="text-sm text-ac-muted mb-3">Invoices dated {ledgerData.period?.fromDate} to {ledgerData.period?.toDate}. Net sales include recorded returns. Paid amounts and invoice balances show the current position. Credit sales use the settlement account shown below.</p>
                <table className="w-full text-sm text-left">
                  <thead><tr><th className="p-2">Invoice</th><th className="p-2">Date</th><th className="p-2">Settlement</th><th className="p-2 text-right">Net sale</th><th className="p-2 text-right">Paid</th><th className="p-2 text-right">Current invoice balance</th></tr></thead>
                  <tbody>
                    {(ledgerData.sales || []).map((sale: any) => (
                      <tr key={sale.invoiceNumber} className="border-t border-ac-border">
                        <td className="p-2">{sale.invoiceNumber}</td>
                        <td className="p-2">{new Date(sale.date).toLocaleDateString()}</td>
                        <td className="p-2">{sale.settlement}</td>
                        <td className="p-2 text-right">{formatCurrency(sale.netTotal)}</td>
                        <td className="p-2 text-right">{formatCurrency(sale.amountPaid)}</td>
                        <td className="p-2 text-right">{formatCurrency(sale.currentBalance)}</td>
                      </tr>
                    ))}
                    {!ledgerData.sales?.length && <tr><td colSpan={6} className="p-2 text-ac-muted">No supplier-linked sales in this period</td></tr>}
                  </tbody>
                </table>
              </section>
              <section className="bg-ac-panel text-ac-text rounded-xl p-4 mb-6 overflow-x-auto">
                {!!ledgerData.supplierIncome?.length && <div className="mb-6">
                  <h2 className="font-semibold mb-2">Income received · excluded from payables</h2>
                  {ledgerData.supplierIncome.map((v: any) => <div className="flex gap-3 justify-between py-2 border-t border-ac-border" key={v._id}>
                    <span>{new Date(v.date).toLocaleDateString()} · {v.voucherNumber} · {v.narration}</span>
                    <strong>{formatCurrency(v.totalDebit)}</strong>
                  </div>)}
                </div>}
                <h2 className="font-semibold mb-2">Bill balances as of {ledgerData.period?.toDate}</h2>
                <table className="w-full text-sm text-left"><thead><tr><th className="p-2">Bill</th><th className="p-2">Supplier bill</th><th className="p-2 text-right">Payable / credit</th></tr></thead>
                  <tbody>{(ledgerData.bills || []).map((bill: any) => <tr key={bill.purchaseId} className="border-t border-ac-border"><td className="p-2"><a className="underline" href={`/autocityPro/purchases/${bill.purchaseId}`}>{bill.purchaseNumber}</a></td><td className="p-2">{bill.supplierBillNumber || '—'}</td><td className="p-2 text-right">QAR {Number(bill.balance).toFixed(2)}</td></tr>)}
                    {(ledgerData.expenseBills || []).map((bill: any) => <tr key={bill.expenseId} className="border-t border-ac-border"><td className="p-2"><a className="underline" href={`/autocityPro/expenses/${bill.expenseId}`}>{bill.expenseNumber}</a></td><td className="p-2">{bill.referenceNumber || '—'}</td><td className="p-2 text-right">QAR {Number(bill.balance).toFixed(2)}</td></tr>)}</tbody>
                </table>
                <p className="mt-3 text-sm text-ac-muted">Opening balances, sales offsets, journals and unallocated payments QAR {Number(ledgerData.unallocatedBalance || 0).toFixed(2)}</p>
              </section>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Total Debit</p>
                  <p className="text-lg md:text-xl font-bold text-ac-positive break-words">
                    {formatCurrency(ledgerData.summary.totalDebit)}
                  </p>
                </div>
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Total Credit</p>
                  <p className="text-lg md:text-xl font-bold text-ac-text break-words">
                    {formatCurrency(ledgerData.summary.totalCredit)}
                  </p>
                </div>
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Payable Balance</p>
                  <p className={`text-lg md:text-xl font-bold break-words tabular-nums ${ledgerData.summary.closingBalance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                    {formatCurrency(ledgerData.summary.closingBalance)}
                  </p>
                </div>
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Transactions</p>
                  <p className="text-lg md:text-xl font-bold text-ac-link">{ledgerData.summary.transactionsCount}</p>
                </div>
              </div>

              <div className="md:hidden space-y-3">
                {ledgerData.ledgerEntries.length === 0 ? (
                  <div className="text-center py-12 bg-ac-panel rounded-xl border border-ac-border">
                    <FileText className="h-12 w-12 mx-auto mb-2 text-ac-muted" />
                    <p className="text-ac-muted">No transactions found</p>
                  </div>
                ) : (
                  ledgerData.ledgerEntries.map((entry: any, index: number) => (
                    <div key={`${entry.reference}-${entry.date}-${index}`} className="bg-ac-panel rounded-xl p-3 border border-ac-border">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-xs font-medium text-ac-text">{entry.reference}</p>
                          <p className="text-[10px] text-ac-muted">{new Date(entry.date).toLocaleDateString()}</p>
                        </div>
                        <span className={`text-xs font-semibold ${entry.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                          {formatCurrency(Math.abs(entry.balance))} {entry.balance > 0 ? 'Cr' : 'Dr'}
                        </span>
                      </div>
                      <p className="text-xs text-ac-text mb-2 break-words">{entry.description}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="text-ac-muted mb-1">Debit</p>
                          <p className="text-ac-positive font-medium">{entry.debit > 0 ? formatCurrency(entry.debit) : '-'}</p>
                        </div>
                        <div>
                          <p className="text-ac-muted mb-1">Credit</p>
                          <p className="text-ac-text font-medium">{entry.credit > 0 ? formatCurrency(entry.credit) : '-'}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden md:block bg-ac-panel rounded-xl shadow-lg border border-ac-border overflow-x-auto">
                <div className="px-6 py-4 bg-ac-raised border-b border-ac-border">
                  <h2 className="text-xl font-bold text-ac-text">Ledger Entries</h2>
                </div>
                <table className="min-w-full divide-y divide-ac-border">
                  <thead className="bg-ac-raised">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-ac-muted uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-ac-muted uppercase">Reference</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-ac-muted uppercase">Description</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Debit</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Credit</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ac-border">
                    {ledgerData.ledgerEntries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-ac-muted">No transactions found for this period</td>
                      </tr>
                    ) : (
                      ledgerData.ledgerEntries.map((entry: any, index: number) => (
                        <tr key={`${entry.reference}-${entry.date}-${index}`} className="hover:bg-ac-raised transition-colors">
                          <td className="px-6 py-4 text-sm text-ac-text">{new Date(entry.date).toLocaleDateString()}</td>
                          <td className="px-6 py-4 text-sm font-medium text-ac-text">{entry.reference}</td>
                          <td className="px-6 py-4 text-sm text-ac-text">{entry.description}</td>
                          <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-positive">{entry.debit > 0 ? `QAR ${entry.debit.toFixed(2)}` : '-'}</td>
                          <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-text">{entry.credit > 0 ? `QAR ${entry.credit.toFixed(2)}` : '-'}</td>
                          <td className="px-6 py-4 text-sm text-right font-semibold">
                            <span className={entry.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}>
                              QAR {Math.abs(entry.balance).toFixed(2)} {entry.balance > 0 ? 'Cr' : 'Dr'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="md:hidden h-6"></div>
      </div>

      {showMobileMenu && (
        <div className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-md z-[60] animate-in fade-in duration-200">
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-b from-ac-panel to-ac-page rounded-t-3xl border-t border-ac-border p-6 animate-in slide-in-from-bottom duration-300 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-ac-text">Actions</h2>
              <button aria-label="Close" onClick={() => setShowMobileMenu(false)} className="p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-raised active:scale-95 transition-all">
                <X className="h-5 w-5" />
              </button>
            </div>
            <button
              onClick={() => {
                window.print();
                setShowMobileMenu(false);
              }}
              className="w-full p-4 bg-ac-panel border border-ac-border rounded-2xl text-ac-text font-semibold hover:bg-ac-raised transition-all flex items-center justify-between active:scale-[0.98]"
            >
              <span>Print Ledger</span>
              <Printer className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
