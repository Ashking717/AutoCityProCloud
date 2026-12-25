'use client';

import {
  useState,
  useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { 
  Plus,
  Trash2,
  Save,
  Send,
  ChevronLeft,
  Calendar,
  FileText,
  DollarSign,
  AlertCircle,
  BookOpen,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface JournalEntry {
  id: string;
  accountId: string;
  accountNumber: string;
  accountName: string;
  debit: number;
  credit: number;
  narration: string;
}

export default function NewJournalVoucherPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [pendingVoucherKey] = useState(() => crypto.randomUUID());
  const [accounts, setAccounts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [supplierMode, setSupplierMode] = useState('PAYABLE');
  const [supplierId, setSupplierId] = useState('');
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  
  // Form fields
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [narration, setNarration] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [entries, setEntries] = useState<JournalEntry[]>([
    {
      id: '1',
      accountId: '',
      accountNumber: '',
      accountName: '',
      debit: 0,
      credit: 0,
      narration: '',
    },
    {
      id: '2',
      accountId: '',
      accountNumber: '',
      accountName: '',
      debit: 0,
      credit: 0,
      narration: '',
    },
  ]);

  useEffect(() => {
    fetchUser();
    fetchAccounts();
    fetch('/api/suppliers').then(r => r.json()).then(data => setSuppliers(data.suppliers || [])).catch(() => toast.error('Failed to load suppliers'));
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

  const fetchAccounts = async () => {
    try {
      setLoadingAccounts(true);
      const res = await fetch('/api/accounts', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.accounts || []);
      }
    } catch (error) {
      console.error('Failed to fetch accounts');
      toast.error('Failed to load accounts');
    } finally {
      setLoadingAccounts(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/autocityPro/login';
  };

  const addEntry = () => {
    const newEntry: JournalEntry = {
      id: Date.now().toString(),
      accountId: '',
      accountNumber: '',
      accountName: '',
      debit: 0,
      credit: 0,
      narration: '',
    };
    setEntries([...entries, newEntry]);
  };

  const removeEntry = (id: string) => {
    if (entries.length <= 2) {
      toast.error('Journal must have at least 2 entries');
      return;
    }
    setEntries(entries.filter(e => e.id !== id));
  };

  const updateEntry = (id: string, field: string, value: any) => {
    setEntries(entries.map(entry => {
      if (entry.id === id) {
        const updated = { ...entry, [field]: value };
        
        // If account is selected, populate account details
        if (field === 'accountId' && value) {
          const account = accounts.find(a => a._id === value);
          if (account) {
            updated.accountNumber = account.code || account.accountNumber || '';
            updated.accountName = account.name || account.accountName || '';
          }
        }
        
        return updated;
      }
      return entry;
    }));
  };

  const calculateTotals = () => {
    const totalDebit = entries.reduce((sum, e) => sum + (parseFloat(e.debit.toString()) || 0), 0);
    const totalCredit = entries.reduce((sum, e) => sum + (parseFloat(e.credit.toString()) || 0), 0);
    const difference = totalDebit - totalCredit;
    return { totalDebit, totalCredit, difference };
  };

  const validateForm = () => {
    if (!date) {
      toast.error('Please select a date');
      return false;
    }

    if (!narration.trim()) {
      toast.error('Please enter a narration');
      return false;
    }

    const validEntries = entries.filter(e => e.accountId && (e.debit > 0 || e.credit > 0));
    
    if (validEntries.length < 2) {
      toast.error('Journal must have at least 2 valid entries');
      return false;
    }

    const { totalDebit, totalCredit, difference } = calculateTotals();
    
    if (Math.abs(difference) > 0.01) {
      toast.error(`Debits and Credits must balance. Difference: QAR ${difference.toFixed(2)}`);
      return false;
    }

    // Check for entries with both debit and credit
    const invalidEntries = validEntries.filter(e => e.debit > 0 && e.credit > 0);
    if (invalidEntries.length > 0) {
      toast.error('An entry cannot have both debit and credit amounts');
      return false;
    }

    return true;
  };

  const handleSubmit = async (status: 'draft' | 'posted') => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const validEntries = entries.filter(e => e.accountId && (e.debit > 0 || e.credit > 0));
      
      const payload: any = {
        voucherType: 'journal',
        date,
        narration,
        supplierId: supplierId || undefined,
        supplierMode: supplierId ? supplierMode : undefined,
        referenceNumber: referenceNumber || undefined,
        referenceType: 'ADJUSTMENT',
        entries: validEntries.map(e => ({
          accountId: e.accountId,
          debit: parseFloat(e.debit.toString()) || 0,
          credit: parseFloat(e.credit.toString()) || 0,
          narration: e.narration || narration,
        })),
        status,
      };

      const idempotencyKey = pendingVoucherKey;
      payload.idempotencyKey = idempotencyKey;
      const res = await fetch('/api/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(
          status === 'draft' 
            ? 'Journal voucher saved as draft' 
            : 'Journal voucher posted successfully'
        );
        router.push('/autocityPro/vouchers/journal');
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to create voucher');
      }
    } catch (error) {
      toast.error('Failed to create voucher');
    } finally {
      setLoading(false);
    }
  };

  const { totalDebit, totalCredit, difference } = calculateTotals();
  const isBalanced = Math.abs(difference) < 0.01;

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen bg-ac-page">
        {/* Header */}
        <div className="bg-gradient-to-br from-[var(--autocity-header-from-light)] dark:from-[var(--autocity-header-from-dark)] via-[var(--autocity-header-via-light)] dark:via-[var(--autocity-header-via-dark)] to-[var(--autocity-header-to-light)] dark:to-[var(--autocity-header-to-dark)] border-b border-ac-border shadow-lg">
          <div className="px-4 md:px-8 py-6 md:py-12">
            <div className="flex items-center gap-4 mb-4">
              <button aria-label="Go back"
                onClick={() => router.back()}
                className="p-2 rounded-xl bg-ac-raised backdrop-blur-sm border border-ac-border text-ac-text hover:bg-ac-panel transition-all"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-ac-text">New Journal Voucher</h1>
                <p className="text-ac-muted mt-1">Create a new journal entry</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto">
          {/* Voucher Details Card */}
          <div className="bg-ac-panel border border-ac-border rounded-2xl shadow-xl p-6 mb-6">
            <div className="flex items-center gap-2 mb-6">
              <FileText className="h-5 w-5 text-ac-link" />
              <h2 className="text-xl font-bold text-ac-text">Voucher Details</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="journal-date" className="block text-sm font-medium text-ac-text mb-2">
                  Date <span className="text-ac-negative">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-ac-muted" />
                  <input
                    id="journal-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg text-ac-text focus:ring-2 focus:ring-ac-link focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="journal-ref" className="block text-sm font-medium text-ac-text mb-2">
                  Reference Number
                </label>
                <input
                  id="journal-ref"
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="Optional reference"
                  className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg text-ac-text placeholder-ac-muted focus:ring-2 focus:ring-ac-link focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="journal-type" className="block text-sm font-medium text-ac-text mb-2">
                  Voucher Type
                </label>
                <input
                  id="journal-type"
                  type="text"
                  value="Journal Entry"
                  disabled
                  className="w-full px-3 py-2.5 bg-ac-raised border border-ac-border rounded-lg text-ac-muted cursor-not-allowed"
                />
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="journal-narration" className="block text-sm font-medium text-ac-text mb-2">
                Narration <span className="text-ac-negative">*</span>
              </label>
              <textarea
                id="journal-narration"
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder="Enter voucher narration..."
                rows={3}
                className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg text-ac-text placeholder-ac-muted focus:ring-2 focus:ring-ac-link focus:border-transparent resize-none"
              />
            </div>
          </div>

          <label className="block mb-6 text-ac-text">Supplier (optional)
            <select className="block w-full bg-ac-panel rounded p-3 mt-2" value={supplierId} onChange={e => setSupplierId(e.target.value)}>
              <option value="">No supplier</option>
              {suppliers.map(supplier => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
            </select>
          </label>
          {supplierId && <label className="block mb-6 text-ac-text">Supplier transaction
            <select className="block w-full bg-ac-panel rounded p-3 mt-2" value={supplierMode} onChange={e => setSupplierMode(e.target.value)}>
              <option value="PAYABLE">Adjust supplier payable</option>
              <option value="INCOME">Income received from supplier</option>
            </select>
            <span className="text-sm text-ac-muted">{supplierMode === 'INCOME'
              ? 'Debit cash or bank and credit revenue. This leaves the supplier payable unchanged.'
              : 'Include Accounts Payable to debit or credit this supplier’s ledger.'}</span>
          </label>}
          {/* Journal Entries Card */}
          <div className="bg-ac-panel border border-ac-border rounded-2xl shadow-xl p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-ac-link" />
                <h2 className="text-xl font-bold text-ac-text">Journal Entries</h2>
              </div>
              <button
                onClick={addEntry}
                className="flex items-center gap-2 px-4 py-2 bg-ac-action hover:opacity-90 text-ac-on-accent rounded-lg transition-all active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden md:inline">Add Entry</span>
              </button>
            </div>

            {loadingAccounts ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-ac-link" />
              </div>
            ) : (
              <div className="space-y-4">
                {entries.map((entry, index) => (
                  <div
                    key={entry.id}
                    className="bg-ac-panel border border-ac-border rounded-xl p-4"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <span className="text-sm font-semibold text-ac-muted">
                        Entry {index + 1}
                      </span>
                      {entries.length > 2 && (
                        <button aria-label="Remove entry"
                          onClick={() => removeEntry(entry.id)}
                          className="p-1.5 rounded-lg bg-red-500/10 text-ac-negative hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <div className="lg:col-span-2">
                        <label htmlFor={`journal-account-${entry.id}`} className="block text-xs font-medium text-ac-muted mb-2">
                          Account <span className="text-ac-negative">*</span>
                        </label>
                        <select
                          id={`journal-account-${entry.id}`}
                          value={entry.accountId}
                          onChange={(e) => updateEntry(entry.id, 'accountId', e.target.value)}
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm focus:ring-2 focus:ring-ac-link focus:border-transparent"
                        >
                          <option value="">Select account...</option>
                          {accounts.map((account) => (
                            <option key={account._id} value={account._id}>
                              {account.code || account.accountNumber} - {account.name || account.accountName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor={`journal-debit-${entry.id}`} className="block text-xs font-medium text-ac-muted mb-2">
                          Debit (QAR)
                        </label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-2 h-4 w-4 text-ac-muted" />
                          <input
                            id={`journal-debit-${entry.id}`}
                            type="number"
                            step="0.01"
                            min="0"
                            value={entry.debit || ''}
                            onChange={(e) => updateEntry(entry.id, 'debit', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="w-full pl-9 pr-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm focus:ring-2 focus:ring-ac-link focus:border-transparent"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor={`journal-credit-${entry.id}`} className="block text-xs font-medium text-ac-muted mb-2">
                          Credit (QAR)
                        </label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-2 h-4 w-4 text-ac-muted" />
                          <input
                            id={`journal-credit-${entry.id}`}
                            type="number"
                            step="0.01"
                            min="0"
                            value={entry.credit || ''}
                            onChange={(e) => updateEntry(entry.id, 'credit', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="w-full pl-9 pr-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm focus:ring-2 focus:ring-ac-link focus:border-transparent"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor={`journal-entry-narration-${entry.id}`} className="block text-xs font-medium text-ac-muted mb-2">
                          Entry Narration
                        </label>
                        <input
                          id={`journal-entry-narration-${entry.id}`}
                          type="text"
                          value={entry.narration}
                          onChange={(e) => updateEntry(entry.id, 'narration', e.target.value)}
                          placeholder="Optional"
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm placeholder-ac-muted focus:ring-2 focus:ring-ac-link focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totals Summary */}
          <div className="bg-ac-panel border border-ac-border rounded-2xl shadow-xl p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-ac-panel rounded-xl border border-ac-border">
                <p className="text-sm text-ac-muted mb-2">Total Debit</p>
                <p className="text-2xl font-bold text-ac-positive">
                  QAR {totalDebit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>

              <div className="text-center p-4 bg-ac-panel rounded-xl border border-ac-border">
                <p className="text-sm text-ac-muted mb-2">Total Credit</p>
                <p className="text-2xl font-bold text-ac-info">
                  QAR {totalCredit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>

              <div className={`text-center p-4 rounded-xl border ${isBalanced ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                <p className="text-sm text-ac-muted mb-2">Difference</p>
                <div className="flex items-center justify-center gap-2">
                  {isBalanced ? (
                    <AlertCircle className="h-5 w-5 text-ac-positive" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-ac-negative" />
                  )}
                  <p className={`text-2xl font-bold ${isBalanced ? 'text-ac-positive' : 'text-ac-negative'}`}>
                    QAR {Math.abs(difference).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                {isBalanced && (
                  <p className="text-xs text-ac-positive mt-1">✓ Balanced</p>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col md:flex-row gap-3 justify-end">
            <button
              onClick={() => router.back()}
              disabled={loading}
              className="px-6 py-3 bg-ac-panel border border-ac-border text-ac-text rounded-lg hover:bg-ac-raised transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={() => handleSubmit('draft')}
              disabled={loading}
              className="px-6 py-3 bg-ac-raised hover:bg-ac-panel text-ac-text rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  <span>Save as Draft</span>
                </>
              )}
            </button>
            <button
              onClick={() => handleSubmit('posted')}
              disabled={loading || !isBalanced}
              className="px-6 py-3 bg-ac-action text-ac-on-accent rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  <span>Post Voucher</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
