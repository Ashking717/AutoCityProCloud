'use client';

import {
  useState,
  useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils/helpers';
import { reportDateRange } from '../reportDates';
import MainLayout from '@/components/layout/MainLayout';
import { 
  Download,
  Printer,
  Users,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  MoreVertical,
  X,
  DollarSign,
  FileText,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function CustomerLedgerPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [ledgerData, setLedgerData] = useState<any>(null);
  const [dateRange, setDateRange] = useState(() => reportDateRange('month'));
  
  useEffect(() => {
    fetchUser();
    fetchCustomers();

  }, []);
  
  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch (error) {
      console.error('Failed to fetch user');
    }
  };
  
  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/reports/customer-ledger', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
      }
    } catch (error) {
      toast.error('Failed to fetch customers');
    } finally {
      setLoading(false);
    }
  };
  
  const fetchLedger = async (customerId: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/reports/customer-ledger?customerId=${customerId}&fromDate=${dateRange.fromDate}&toDate=${dateRange.toDate}`,
        { credentials: 'include' }
      );
      if (res.ok) {
        const data = await res.json();
        setLedgerData(data);
        setSelectedCustomer(data.customer);
      }
    } catch (error) {
      toast.error('Failed to fetch ledger');
    } finally {
      setLoading(false);
    }
  };
  
  const handleBack = () => {
    setSelectedCustomer(null);
    setLedgerData(null);
  };
  
  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/autocityPro/login';
  };

  
  // Customer List View
  if (!selectedCustomer) {
    return (
      <MainLayout user={user} onLogout={handleLogout}>
        <div className="min-h-screen bg-ac-page text-ac-text">

          {/* Mobile Header */}
          <div className="md:hidden bg-gradient-to-br from-ac-panel via-ac-page to-ac-panel border-b border-ac-border backdrop-blur-xl">
            <div className="px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button aria-label="Go back"
                    onClick={() => router.back()}
                    className="p-2 rounded-xl bg-ac-raised text-ac-text hover:text-ac-text hover:bg-ac-raised active:scale-95 transition-all"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <div>
                    <h1 className="text-xl font-bold text-ac-text">Customer Ledger</h1>
                    <p className="text-xs text-ac-muted">{customers.length} customers</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Header */}
          <div className="hidden md:block py-4 md:py-5 bg-gradient-to-r from-ac-panel via-ac-panel to-[color:var(--autocity-accent-10)] bg-ac-panel border border-[color:var(--autocity-accent-30)] shadow-lg overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjRjg0NTQ1IiBmaWxsLW9wYWNpdHk9IjAuMSIgZmlsbC1ydWxlPSJldmVub2RkIj48Y2lyY2xlIGN4PSIzIiBjeT0iMyIgcj0iMyIvPjxjaXJjbGUgY3g9IjEzIiBjeT0iMTMiIHI9IjMiLz48L2c+PC9zdmc+')] opacity-20"></div>
            
            <div className="px-8 relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => router.back()}
                    className="flex items-center space-x-2 text-ac-text hover:text-ac-text transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                    <span>Back</span>
                  </button>
                  <div className="h-8 w-0.5 bg-ac-border"></div>
                  <Users className="h-8 w-8 text-ac-text" />
                  <div>
                    <h1 className="text-3xl font-bold text-ac-text">Customer Ledger</h1>
                    <p className="text-ac-text mt-1">Select a customer to view their account statement</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Customer List */}
          <div className="px-4 md:px-8 pt-4 md:pt-6 pb-6">
            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[color:var(--autocity-accent)] mx-auto mb-4"></div>
                  <p className="text-ac-muted">Loading customers...</p>
                </div>
              ) : customers.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 mx-auto mb-2 text-ac-muted" />
                  <p className="text-ac-muted">No customers found</p>
                </div>
              ) : (
                customers.map((customer) => (
                  <div
                    key={customer._id}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fetchLedger(customer._id); } }}
                    onClick={() => fetchLedger(customer._id)}
                    className="bg-ac-panel rounded-xl p-4 border border-ac-border active:scale-[0.98] transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-ac-text break-words">{customer.name}</p>
                        <p className="text-xs text-ac-muted">{customer.phone}</p>
                        {customer.advanceBalance > 0 && <p className="text-xs text-ac-link">Available advance · {formatCurrency(customer.advanceBalance)}</p>}
                      </div>
                      <ArrowRight className="h-5 w-5 text-ac-link flex-shrink-0" />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-ac-muted mb-1">Sales</p>
                        <p className="text-ac-text font-medium break-words tabular-nums">{formatCurrency(customer.totalSales)}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted mb-1">Paid</p>
                        <p className="text-ac-positive font-medium break-words tabular-nums">{formatCurrency(customer.totalPaid)}</p>
                      </div>
                      <div>
                        <p className="text-ac-muted mb-1">Net balance</p>
                        <p className={`font-semibold break-words tabular-nums ${customer.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                          {formatCurrency(customer.balance)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block bg-ac-panel rounded-xl shadow-lg border border-ac-border overflow-x-auto">
              <table className="min-w-full divide-y divide-ac-border">
                <thead className="bg-ac-raised">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-ac-muted uppercase">Customer</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Total Sales</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Total Paid</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Net balance</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ac-border">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-ac-muted">
                        Loading customers...
                      </td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center">
                        <Users className="h-12 w-12 mx-auto mb-2 text-ac-muted" />
                        <p className="text-ac-muted">No customers found</p>
                      </td>
                    </tr>
                  ) : (
                    customers.map((customer) => (
                      <tr key={customer._id} className="hover:bg-ac-raised transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-medium text-ac-text">{customer.name}</p>
                            <p className="text-xs text-ac-muted">{customer.phone}</p>
                        {customer.advanceBalance > 0 && <p className="text-xs text-ac-link">Available advance · {formatCurrency(customer.advanceBalance)}</p>}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-text">QAR {customer.totalSales.toFixed(2)}</td>
                        <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-positive">QAR {customer.totalPaid.toFixed(2)}</td>
                        <td className="px-6 py-4 text-sm text-right">
                          <span className={`font-semibold ${customer.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                            QAR {customer.balance.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => fetchLedger(customer._id)}
                            className="inline-flex items-center space-x-1 text-ac-link hover:text-ac-link transition-colors"
                          >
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

          <div className="md:hidden h-6"></div>
        </div>
      </MainLayout>
    );
  }
  
  // Ledger Detail View
  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen bg-ac-page text-ac-text">

        {/* Mobile Header */}
        <div className="md:hidden bg-gradient-to-br from-ac-panel via-ac-page to-ac-panel border-b border-ac-border backdrop-blur-xl">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <button aria-label="Go back"
                  onClick={handleBack}
                  className="p-2 rounded-xl bg-ac-raised text-ac-text hover:text-ac-text hover:bg-ac-raised active:scale-95 transition-all"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-bold text-ac-text break-words">{selectedCustomer.name}</h1>
                  <p className="text-xs text-ac-muted truncate">{selectedCustomer.phone}</p>
                </div>
              </div>
              <button aria-label="Report actions"
                onClick={() => setShowMobileMenu(true)}
                className="p-2 rounded-xl bg-ac-raised text-ac-text hover:text-ac-text hover:bg-ac-raised active:scale-95 transition-all flex-shrink-0"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-2 mb-2">
              <label className="min-w-0 text-xs font-medium text-ac-muted">
                From date
                <input
                type="date"
                value={dateRange.fromDate}
                onChange={(e) => setDateRange({ ...dateRange, fromDate: e.target.value })}
                className="mt-1 block w-full min-w-0 px-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-xl text-ac-text text-xs focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-transparent"
              />
              </label>
              <label className="min-w-0 text-xs font-medium text-ac-muted">
                To date
                <input
                type="date"
                value={dateRange.toDate}
                onChange={(e) => setDateRange({ ...dateRange, toDate: e.target.value })}
                className="mt-1 block w-full min-w-0 px-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-xl text-ac-text text-xs focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-transparent"
              />
              </label>
            </div>

            <button
              onClick={() => fetchLedger(selectedCustomer._id)}
              disabled={loading}
              className="w-full px-4 py-2 bg-ac-action text-ac-on-accent rounded-xl font-medium disabled:opacity-50 text-sm active:scale-95 transition-all"
            >
              Generate
            </button>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden md:block py-4 md:py-12 bg-gradient-to-r from-ac-panel via-ac-panel to-[color:var(--autocity-accent-10)] bg-ac-panel border border-[color:var(--autocity-accent-30)] shadow-lg overflow-hidden ">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjRjg0NTQ1IiBmaWxsLW9wYWNpdHk9IjAuMSIgZmlsbC1ydWxlPSJldmVub2RkIj48Y2lyY2xlIGN4PSIzIiBjeT0iMyIgcj0iMyIvPjxjaXJjbGUgY3g9IjEzIiBjeT0iMTMiIHI9IjMiLz48L2c+PC9zdmc+')] opacity-20"></div>
          
          <div className="px-8 relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <button aria-label="Go back" onClick={handleBack} className="p-2 hover:bg-ac-raised rounded-lg transition-colors">
                  <ArrowLeft className="h-6 w-6 text-ac-text" />
                </button>
                <div>
                  <h1 className="text-3xl font-bold text-ac-text">{selectedCustomer.name}</h1>
                  <p className="text-ac-text mt-1">{selectedCustomer.phone} | {selectedCustomer.email}</p>
                </div>
              </div>
              <button aria-label="Print report"
                onClick={() => window.print()}
                className="px-4 py-2 bg-ac-raised border border-ac-border rounded-lg hover:bg-ac-border transition-colors"
              >
                <Printer className="h-5 w-5 text-ac-text" />
              </button>
            </div>
          </div>
        </div>
        
        {/* Date Range - Desktop Only */}
        <div className="hidden md:block px-8 py-6">
          <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="cl-from-date" className="block text-sm font-medium text-ac-text mb-1">From Date</label>
                <input
                  id="cl-from-date"
                  type="date"
                  value={dateRange.fromDate}
                  onChange={(e) => setDateRange({ ...dateRange, fromDate: e.target.value })}
                  className="min-w-0 w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg text-ac-text focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="cl-to-date" className="block text-sm font-medium text-ac-text mb-1">To Date</label>
                <input
                  id="cl-to-date"
                  type="date"
                  value={dateRange.toDate}
                  onChange={(e) => setDateRange({ ...dateRange, toDate: e.target.value })}
                  className="min-w-0 w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg text-ac-text focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-transparent"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => fetchLedger(selectedCustomer._id)}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  Generate Report
                </button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Summary & Ledger */}
        <div className="px-4 md:px-8 pt-4 md:pt-0 pb-6">
          {ledgerData && (
            <>
              {ledgerData.customer?.advanceBalance > 0 && <p className="mb-4 text-sm text-ac-link">
                Available advance today · {formatCurrency(ledgerData.customer.advanceBalance)}. Ledger balances include advance credits.
              </p>}
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4 active:scale-[0.98] transition-all">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Total Debit</p>
                  <p className="text-lg md:text-xl font-bold text-ac-text break-words">
                    {formatCurrency(ledgerData.summary.totalDebit)}
                  </p>
                </div>
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4 active:scale-[0.98] transition-all">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Total Credit</p>
                  <p className="text-lg md:text-xl font-bold text-ac-positive break-words">
                    {formatCurrency(ledgerData.summary.totalCredit)}
                  </p>
                </div>
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4 active:scale-[0.98] transition-all">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Closing Balance</p>
                  <p className={`text-lg md:text-xl font-bold break-words tabular-nums ${ledgerData.summary.closingBalance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                    {formatCurrency(ledgerData.summary.closingBalance)}
                  </p>
                </div>
                <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-3 md:p-4 active:scale-[0.98] transition-all">
                  <p className="text-xs md:text-sm text-ac-muted mb-1">Transactions</p>
                  <p className="text-lg md:text-xl font-bold text-ac-link">{ledgerData.summary.salesCount}</p>
                </div>
              </div>

              {/* Ledger Entries - Mobile Card View */}
              <div className="md:hidden space-y-3">
                {ledgerData.ledgerEntries.length === 0 ? (
                  <div className="text-center py-12 bg-ac-panel rounded-xl border border-ac-border">
                    <FileText className="h-12 w-12 mx-auto mb-2 text-ac-muted" />
                    <p className="text-ac-muted">No transactions found</p>
                  </div>
                ) : (
                  ledgerData.ledgerEntries.map((entry: any) => (
                    <div key={`${entry.reference}-${entry.date}`} className="bg-ac-panel rounded-xl p-3 border border-ac-border">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-xs font-medium text-ac-text">{entry.reference}</p>
                          <p className="text-[10px] text-ac-muted">{new Date(entry.date).toLocaleDateString()}</p>
                        </div>
                        <span className={`text-xs font-semibold ${entry.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}`}>
                          {formatCurrency(Math.abs(entry.balance))} {entry.balance > 0 ? 'Dr' : 'Cr'}
                        </span>
                      </div>
                      <p className="text-xs text-ac-text mb-2 break-words">{entry.description}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="text-ac-muted mb-1">Debit</p>
                          <p className="text-ac-text font-medium">
                            {entry.debit > 0 ? formatCurrency(entry.debit) : '-'}
                          </p>
                        </div>
                        <div>
                          <p className="text-ac-muted mb-1">Credit</p>
                          <p className="text-ac-positive font-medium">
                            {entry.credit > 0 ? formatCurrency(entry.credit) : '-'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Ledger Entries - Desktop Table View */}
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
                      <th className="px-6 py-3 text-right text-xs font-medium text-ac-muted uppercase">Net balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ac-border">
                    {ledgerData.ledgerEntries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-ac-muted">
                          No transactions found for this period
                        </td>
                      </tr>
                    ) : (
                      ledgerData.ledgerEntries.map((entry: any) => (
                        <tr key={`${entry.reference}-${entry.date}`} className="hover:bg-ac-raised transition-colors">
                          <td className="px-6 py-4 text-sm text-ac-text">
                            {new Date(entry.date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-ac-text">{entry.reference}</td>
                          <td className="px-6 py-4 text-sm text-ac-text">{entry.description}</td>
                          <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-text">
                            {entry.debit > 0 ? `QAR ${entry.debit.toFixed(2)}` : '-'}
                          </td>
                          <td className="px-6 py-4 text-sm text-right tabular-nums text-ac-positive">
                            {entry.credit > 0 ? `QAR ${entry.credit.toFixed(2)}` : '-'}
                          </td>
                          <td className="px-6 py-4 text-sm text-right font-semibold">
                            <span className={entry.balance > 0 ? 'text-ac-negative' : 'text-ac-positive'}>
                              QAR {Math.abs(entry.balance).toFixed(2)} {entry.balance > 0 ? 'Dr' : 'Cr'}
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

      {/* Mobile Action Menu */}
      {showMobileMenu && (
        <div className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-md z-[60] animate-in fade-in duration-200">
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-b from-ac-panel to-ac-page rounded-t-3xl border-t border-ac-border p-6 animate-in slide-in-from-bottom duration-300 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-ac-text">Actions</h2>
              <button aria-label="Close"
                onClick={() => setShowMobileMenu(false)}
                className="p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-raised active:scale-95 transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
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
        </div>
      )}
    </MainLayout>
  );
}
