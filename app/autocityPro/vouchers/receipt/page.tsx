'use client';

import {
  useState,
  useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { ArrowLeft,
  Save,
  Send,
  Plus,
  Trash2,
  DollarSign,
  AlertCircle,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface VoucherEntry {
  id: string;
  accountId: string;
  accountName: string;
  debit: number;
  credit: number;
  narration: string;
}

export default function ReceiptVoucherPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [pendingVoucherKey] = useState(() => crypto.randomUUID());
  
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    narration: '',
    referenceNumber: '',
  });
  
  const [entries, setEntries] = useState<VoucherEntry[]>([
    { id: 'init-0', accountId: '', accountName: '', debit: 0, credit: 0, narration: '' },
    { id: 'init-1', accountId: '', accountName: '', debit: 0, credit: 0, narration: '' },
  ]);
  
  useEffect(() => {
    fetchUser();
    fetchAccounts();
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
      const res = await fetch('/api/accounts?active=true', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.accounts || []);
      }
    } catch (error) {
      console.error('Failed to fetch accounts');
      toast.error('Failed to load accounts');
    }
  };
  
  const updateEntry = (index: number, field: keyof VoucherEntry, value: any) => {
    const newEntries = [...entries];
    
    if (field === 'accountId') {
      const account = accounts.find(a => a._id === value);
      if (account) {
        newEntries[index].accountId = value;
        newEntries[index].accountName = account.accountName;
      }
    } else if (field === 'debit' || field === 'credit') {
      const numValue = parseFloat(value) || 0;
      newEntries[index][field] = numValue as never;
      
      // If setting debit, set credit to 0 and vice versa
      if (field === 'debit' && numValue > 0) {
        newEntries[index].credit = 0;
      } else if (field === 'credit' && numValue > 0) {
        newEntries[index].debit = 0;
      }
    } else {
      newEntries[index][field] = value as never;
    }
    
    setEntries(newEntries);
  };
  
  const addEntry = () => {
    setEntries([...entries, { id: crypto.randomUUID(), accountId: '', accountName: '', debit: 0, credit: 0, narration: '' }]);
  };
  
  const removeEntry = (index: number) => {
    if (entries.length <= 2) {
      toast.error('At least 2 entries required for receipt voucher');
      return;
    }
    setEntries(entries.filter((_, i) => i !== index));
  };
  
  const calculateTotals = () => {
    const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
    const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);
    return { totalDebit, totalCredit, difference: totalDebit - totalCredit };
  };
  
  const validateForm = () => {
    const totals = calculateTotals();
    
    if (Math.abs(totals.difference) > 0.01) {
      toast.error('Total debits must equal total credits');
      return false;
    }
    
    if (!formData.narration.trim()) {
      toast.error('Narration is required');
      return false;
    }
    
    // Check for empty accounts
    const emptyAccounts = entries.filter(e => !e.accountId);
    if (emptyAccounts.length > 0) {
      toast.error('Please select an account for all entries');
      return false;
    }
    
    // Check for amounts
    const zeroAmounts = entries.filter(e => e.debit === 0 && e.credit === 0);
    if (zeroAmounts.length > 0) {
      toast.error('All entries must have an amount');
      return false;
    }
    
    return true;
  };
  
  const handleSubmit = async (status: 'draft' | 'posted') => {
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    const idempotencyKey = pendingVoucherKey;
    
    try {
      const res = await fetch('/api/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
        credentials: 'include',
        body: JSON.stringify({
          voucherType: 'receipt',
          date: formData.date,
          entries: entries.map(e => ({
            accountId: e.accountId,
            debit: e.debit,
            credit: e.credit,
            narration: e.narration,
          })),
          narration: formData.narration,
          referenceNumber: formData.referenceNumber,
          status,
          idempotencyKey,
        }),
      });
      
      if (res.ok) {
        const data = await res.json();
        toast.success(`Receipt voucher ${status === 'draft' ? 'saved' : 'posted'} successfully!`);
        router.push(`/autocityPro/vouchers/${data.voucher._id}`);
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to create receipt voucher');
      }
    } catch (error) {
      console.error('Error creating receipt voucher:', error);
      toast.error('Failed to create receipt voucher');
    } finally {
      setLoading(false);
    }
  };
  
  const totals = calculateTotals();
  const isBalanced = Math.abs(totals.difference) <= 0.01;
  
  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/autocityPro/login';
  };
  
  // Example transactions for the help section
  const exampleTransactions = [
    {
      description: 'Cash received from customer',
      debit: 'Cash Account',
      credit: 'Sales Account',
      amount: 'QAR 1,000'
    },
    {
      description: 'Bank deposit from client',
      debit: 'Bank Account',
      credit: 'Accounts Receivable',
      amount: 'QAR 5,000'
    },
    {
      description: 'Loan received',
      debit: 'Cash Account',
      credit: 'Loan Payable',
      amount: 'QAR 10,000'
    }
  ];
  
  return (
    <MainLayout user={user} onLogout={handleLogout}>
      {/* Header Section */}
      <div className="bg-gradient-to-br from-[var(--autocity-header-from-light)] via-[var(--autocity-header-via-light)] to-[var(--autocity-header-to-light)] dark:from-[var(--autocity-header-from-dark)] dark:via-[var(--autocity-header-via-dark)] dark:to-[var(--autocity-header-to-dark)] border-b border-ac-border shadow-lg overflow-hidden">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-4">
              <button aria-label="Go back"
                onClick={() => router.push('/autocityPro/vouchers')}
                className="text-ac-text hover:text-ac-text"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center space-x-3">
                <DollarSign className="h-8 w-8 text-ac-text" />
                <div>
                  <h1 className="text-2xl font-bold text-ac-text">Receipt Voucher</h1>
                  <p className="text-ac-text">Record receipts received</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {isBalanced ? (
                <div className="flex items-center text-ac-positive bg-ac-panel px-3 py-1.5 rounded-full border border-green-500/30">
                  <span className="text-sm">Balanced</span>
                </div>
              ) : (
                <div className="flex items-center text-ac-negative bg-ac-panel px-3 py-1.5 rounded-full border border-red-500/30">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  <span className="text-sm">Unbalanced</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="p-4 sm:p-6 lg:p-8 bg-ac-page min-h-screen">
        <div className="max-w-6xl mx-auto">
          {/* How it works section */}
          <div className="mb-6">
            <button
              onClick={() => setShowHelp(!showHelp)}
              className="w-full flex items-center justify-between p-4 bg-ac-panel border border-ac-border rounded-lg hover:bg-ac-raised transition-colors"
            >
              <div className="flex items-center space-x-3">
                <Info className="h-5 w-5 text-ac-positive" />
                <span className="text-ac-text font-medium">How it works?</span>
              </div>
              {showHelp ? (
                <ChevronUp className="h-5 w-5 text-ac-muted" />
              ) : (
                <ChevronDown className="h-5 w-5 text-ac-muted" />
              )}
            </button>
            
            {showHelp && (
              <div className="mt-2 bg-ac-panel border border-ac-border rounded-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-ac-text mb-3">Receipt Voucher Basics</h3>
                    <p className="text-ac-text mb-4">
                      A <strong>Receipt Voucher</strong> documents money received by the business. 
                      It's used to record income, customer payments, loans received, and other receipts.
                    </p>
                    
                    <div className="space-y-3">
                      <div className="flex items-start space-x-3">
                        <div className="bg-green-500/10 p-2 rounded-lg">
                          <DollarSign className="h-4 w-4 text-ac-positive" />
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-ac-text">Debit Side</h4>
                          <p className="text-sm text-ac-muted">Cash or Bank account receives the money</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start space-x-3">
                        <div className="bg-ac-raised p-2 rounded-lg">
                          <DollarSign className="h-4 w-4 text-ac-muted" />
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-ac-text">Credit Side</h4>
                          <p className="text-sm text-ac-muted">Income source (Sales, Loans, etc.)</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-4 p-3 bg-ac-raised rounded-lg border border-ac-border">
                      <p className="text-sm text-ac-text italic">
                        <strong>Remember:</strong> Total Debit must equal Total Credit (Double-entry system)
                      </p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold text-ac-text mb-3">Example Transactions</h3>
                    <div className="space-y-3">
                      {exampleTransactions.map((example, index) => (
                        <div key={example.description} className="p-3 bg-ac-raised rounded-lg border border-ac-border">
                          <p className="text-sm text-ac-text mb-1">{example.description}</p>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="text-ac-positive">
                              Debit: {example.debit}
                            </div>
                            <div className="text-ac-muted">
                              Credit: {example.credit}
                            </div>
                            <div className="text-ac-text text-right">
                              {example.amount}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <div className="mt-4 p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                      <p className="text-sm text-ac-positive">
                        <strong>Tip:</strong> Start with Cash/Bank account on Debit side when receiving money
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-ac-border">
                  <h4 className="text-sm font-semibold text-ac-text mb-2">Quick Steps:</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-ac-text">
                    <li>Select date and add narration</li>
                    <li>Add at least 2 entries (one debit, one credit)</li>
                    <li>Debit Cash/Bank account (money received)</li>
                    <li>Credit appropriate income/receivable account</li>
                    <li>Ensure total debits = total credits</li>
                    <li>Save as draft or post immediately</li>
                  </ol>
                </div>
              </div>
            )}
          </div>
          
          {/* Information Banner */}
          <div className="bg-green-500/10 border-l-4 border-green-500 p-4 mb-6 rounded-lg border border-green-500/30">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-ac-positive mr-3 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm text-ac-positive">
                  <strong>Receipt Voucher</strong> is used to record receipts from customers, debtors, 
                  or other income. Typically includes debit to Cash/Bank account.
                </p>
              </div>
            </div>
          </div>
          
          {/* Basic Information */}
          <div className="bg-ac-panel rounded-lg border border-ac-border p-6 mb-6">
            <h2 className="text-lg font-semibold text-ac-text mb-4">Basic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="receipt-date" className="block text-sm font-medium text-ac-text mb-1">
                  Date <span className="text-ac-negative">*</span>
                </label>
                <input
                  id="receipt-date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                />
              </div>
              
              <div>
                <label htmlFor="receipt-ref" className="block text-sm font-medium text-ac-text mb-1">Reference Number</label>
                <input
                  id="receipt-ref"
                  type="text"
                  value={formData.referenceNumber}
                  onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                  placeholder="Optional (e.g., Invoice #)"
                  className="w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                />
              </div>
              
              <div>
                <label htmlFor="receipt-narration" className="block text-sm font-medium text-ac-text mb-1">
                  Narration <span className="text-ac-negative">*</span>
                </label>
                <input
                  id="receipt-narration"
                  type="text"
                  value={formData.narration}
                  onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                  placeholder="Receipt description (e.g., Payment from customer)"
                  className="w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                />
              </div>
            </div>
          </div>
          
          {/* Entries */}
          <div className="bg-ac-panel rounded-lg border border-ac-border overflow-hidden mb-6">
            <div className="px-4 sm:px-6 py-4 border-b border-ac-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ac-text">Entries</h2>
                <p className="text-sm text-ac-muted mt-1">At least one debit and one credit required</p>
              </div>
              <button
                onClick={addEntry}
                className="flex items-center space-x-2 px-4 py-2 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 transition-opacity"
              >
                <Plus className="h-5 w-5" />
                <span>Add Entry</span>
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] divide-y divide-ac-border">
                <thead className="bg-ac-raised">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-ac-text uppercase tracking-wider">Account</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-ac-text uppercase tracking-wider">Narration</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-ac-text uppercase tracking-wider">Debit (QAR)</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-ac-text uppercase tracking-wider">Credit (QAR)</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-ac-text uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-ac-panel divide-y divide-ac-border">
                  {entries.map((entry, index) => (
                    <tr key={entry.id} className="hover:bg-ac-raised transition-colors">
                      <td className="px-4 py-4">
                        <select
                          value={entry.accountId}
                          onChange={(e) => updateEntry(index, 'accountId', e.target.value)}
                          className="w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                        >
                          <option value="" className="bg-ac-panel text-ac-text">Select Account</option>
                          {accounts.map(acc => (
                            <option key={acc._id} value={acc._id} className="bg-ac-panel text-ac-text">
                              {acc.accountCode} - {acc.accountName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <input
                          type="text"
                          value={entry.narration}
                          onChange={(e) => updateEntry(index, 'narration', e.target.value)}
                          placeholder="Entry description"
                          className="w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <input
                          type="number"
                          value={entry.debit || ''}
                          onChange={(e) => updateEntry(index, 'debit', e.target.value)}
                          min="0"
                          step="0.01"
                          className="w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text text-right"
                          placeholder="0.00"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <input
                          type="number"
                          value={entry.credit || ''}
                          onChange={(e) => updateEntry(index, 'credit', e.target.value)}
                          min="0"
                          step="0.01"
                          className="w-full px-3 py-2 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text text-right"
                          placeholder="0.00"
                        />
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => removeEntry(index)}
                          className="text-ac-negative hover:text-ac-negative hover:bg-red-500/10 p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={entries.length <= 2}
                          title={entries.length <= 2 ? "At least 2 entries required" : "Remove entry"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-ac-raised">
                    <td colSpan={2} className="px-4 py-4 text-right text-sm font-semibold text-ac-text">
                      Total:
                    </td>
                    <td className="px-4 py-4 text-right">
                      <p className="text-sm font-bold text-ac-text">
                        QAR {totals.totalDebit.toFixed(2)}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <p className="text-sm font-bold text-ac-text">
                        QAR {totals.totalCredit.toFixed(2)}
                      </p>
                    </td>
                    <td className="px-4 py-4"></td>
                  </tr>
                  <tr className={`${isBalanced ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                    <td colSpan={2} className="px-4 py-4 text-right text-sm font-semibold text-ac-text">
                      Difference:
                    </td>
                    <td colSpan={2} className="px-4 py-4 text-right">
                      <p className={`text-sm font-bold ${isBalanced ? 'text-ac-positive' : 'text-ac-negative'}`}>
                        QAR {Math.abs(totals.difference).toFixed(2)}
                        {!isBalanced && ' (Must be zero)'}
                      </p>
                    </td>
                    <td className="px-4 py-4"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              onClick={() => handleSubmit('draft')}
              disabled={loading}
              className="flex items-center space-x-2 px-6 py-3 border border-ac-border text-ac-text rounded-lg hover:bg-ac-raised disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-ac-border"></div>
                  <span>Saving...</span>
                </>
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
              className="flex items-center space-x-2 px-6 py-3 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-ac-border"></div>
                  <span>Posting...</span>
                </>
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
