'use client';

import {
  useState,
  useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { 
  ArrowLeft,
  Save,
  Send,
  Plus,
  Trash2,
  ArrowLeftRight,
  AlertCircle,
  DollarSign,
  Zap,
  Building2,
  Wallet,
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

export default function ContraVoucherPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [cashBankAccounts, setCashBankAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [pendingVoucherKey] = useState(() => crypto.randomUUID());
  const [isMobile, setIsMobile] = useState(false);
  const [showDynamicIsland, setShowDynamicIsland] = useState(true);
  const [showQuickVoucher, setShowQuickVoucher] = useState(true);
  
  // Quick Voucher State
  const [quickVoucherType, setQuickVoucherType] = useState<'withdrawal' | 'deposit'>('withdrawal');
  const [quickAmount, setQuickAmount] = useState('');
  const [selectedBankAccount, setSelectedBankAccount] = useState('');
  const [selectedCashAccount, setSelectedCashAccount] = useState('');
  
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
    
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);
  
  const formatCompactCurrency = (amount: number) => {
    if (amount >= 1000000) return `QR${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 10000) return `QR${(amount / 1000).toFixed(1)}K`;
    return `QR${amount.toFixed(0)}`;
  };
  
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
      const res = await fetch('/api/accounts', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const allAccounts = data.accounts || [];
        setAccounts(allAccounts);
        
        // Filter cash/bank accounts for contra vouchers
        const cashBank = allAccounts.filter((a: any) => 
          a.accountGroup === 'Cash & Bank' || 
          a.accountName.toLowerCase().includes('cash') ||
          a.accountName.toLowerCase().includes('bank')
        );
        setCashBankAccounts(cashBank);
        
        // Auto-select first bank and cash account
        const bankAcc = cashBank.find((a: any) => a.accountName.toLowerCase().includes('bank'));
        const cashAcc = cashBank.find((a: any) => a.accountName.toLowerCase().includes('cash') && !a.accountName.toLowerCase().includes('bank'));
        
        if (bankAcc) setSelectedBankAccount(bankAcc._id);
        if (cashAcc) setSelectedCashAccount(cashAcc._id);
      }
    } catch (error) {
      console.error('Failed to fetch accounts');
      toast.error('Failed to load accounts');
    }
  };
  
  const handleQuickVoucher = () => {
    if (!quickAmount || parseFloat(quickAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    if (!selectedBankAccount || !selectedCashAccount) {
      toast.error('Please select both bank and cash accounts');
      return;
    }
    
    const amount = parseFloat(quickAmount);
    const bankAccount = cashBankAccounts.find(a => a._id === selectedBankAccount);
    const cashAccount = cashBankAccounts.find(a => a._id === selectedCashAccount);
    
    if (!bankAccount || !cashAccount) {
      toast.error('Invalid accounts selected');
      return;
    }
    
    let newEntries: VoucherEntry[];
    let narration: string;
    
    if (quickVoucherType === 'withdrawal') {
      // Withdrawal from bank = Cash debit, Bank credit
      narration = 'Withdrawal from bank';
      newEntries = [
        {
          id: crypto.randomUUID(),
          accountId: cashAccount._id,
          accountName: cashAccount.accountName,
          debit: amount,
          credit: 0,
          narration: narration,
        },
        {
          id: crypto.randomUUID(),
          accountId: bankAccount._id,
          accountName: bankAccount.accountName,
          debit: 0,
          credit: amount,
          narration: narration,
        },
      ];
    } else {
      // Deposit to bank = Bank debit, Cash credit
      narration = 'Deposit to bank';
      newEntries = [
        {
          id: crypto.randomUUID(),
          accountId: bankAccount._id,
          accountName: bankAccount.accountName,
          debit: amount,
          credit: 0,
          narration: narration,
        },
        {
          id: crypto.randomUUID(),
          accountId: cashAccount._id,
          accountName: cashAccount.accountName,
          debit: 0,
          credit: amount,
          narration: narration,
        },
      ];
    }
    
    setEntries(newEntries);
    setFormData({ ...formData, narration });
    setShowQuickVoucher(false);
    toast.success('Quick Entry created! Review and post.');
  };
  
  const updateEntry = (index: number, field: keyof VoucherEntry, value: any) => {
    const newEntries = [...entries];
    
    if (field === 'accountId') {
      const account = cashBankAccounts.find(a => a._id === value);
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
      toast.error('At least 2 entries required for contra voucher');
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
    
    // Check for cash/bank accounts
    const invalidAccounts = entries.filter(e => {
      const account = cashBankAccounts.find(a => a._id === e.accountId);
      return !account;
    });
    
    if (invalidAccounts.length > 0) {
      toast.error('Only cash and bank accounts can be used in contra vouchers');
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
          voucherType: 'contra',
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
        toast.success(`Voucher ${status === 'draft' ? 'saved' : 'posted'} successfully!`);
        router.push(`/autocityPro/vouchers/${data.voucher._id}`);
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to create voucher');
      }
    } catch (error) {
      console.error('Error creating voucher:', error);
      toast.error('Failed to create voucher');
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
  
  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen bg-ac-page">
        {/* Dynamic Island - Mobile Only */}
        {isMobile && showDynamicIsland && (
          <div className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-2 px-4 pointer-events-none">
            <div className="bg-ac-panel rounded-[28px] px-6 py-3 shadow-2xl border border-ac-border backdrop-blur-xl pointer-events-auto animate-in slide-in-from-top duration-500">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight className="h-3 w-3 text-ac-link" />
                  <span className="text-ac-text text-xs font-semibold">Contra</span>
                </div>
                <div className="h-3 w-px bg-ac-border"></div>
                <div className="flex items-center gap-1.5">
                  <span className="text-ac-text text-xs font-medium">{entries.length} entries</span>
                </div>
                <div className="h-3 w-px bg-ac-border"></div>
                <div className="flex items-center gap-1">
                  {isBalanced ? (
                    <>
                      <div className="h-2 w-2 rounded-full bg-green-500"></div>
                      <span className="text-ac-positive text-xs font-medium">Balanced</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3 w-3 text-ac-link" />
                      <span className="text-ac-link text-xs font-medium">Unbalanced</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Header */}
        <div className="md:hidden fixed top-16 left-0 right-0 z-40 bg-ac-panel border-b border-ac-border backdrop-blur-xl">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <button aria-label="Go back"
                  onClick={() => router.back()}
                  className="p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-xl font-bold text-ac-text">Contra Voucher</h1>
                  <p className="text-xs text-ac-muted">Cash & Bank Transfer</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center justify-between pt-3 border-t border-ac-border">
              <div>
                <p className="text-xs text-ac-muted mb-1">Total Amount</p>
                <p className="text-sm font-semibold text-ac-link">
                  {formatCompactCurrency(totals.totalDebit)}
                </p>
              </div>
              <div className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 ${
                isBalanced 
                  ? 'bg-green-500/10 text-ac-positive border border-green-500/30'
                  : 'bg-red-500/10 text-ac-negative border border-red-500/30'
              }`}>
                {isBalanced ? 'Balanced' : 'Unbalanced'}
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden md:block py-12 bg-gradient-to-br from-[var(--autocity-header-from-light)] dark:from-[var(--autocity-header-from-dark)] via-[var(--autocity-header-via-light)] dark:via-[var(--autocity-header-via-dark)] to-[var(--autocity-header-to-light)] dark:to-[var(--autocity-header-to-dark)] border-b border-ac-border shadow-lg">
          <div className="px-8">
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-4">
                <button aria-label="Go back"
                  onClick={() => router.push('/autocityPro/vouchers')}
                  className="text-ac-text hover:text-ac-text p-2 rounded-xl hover:bg-ac-raised transition-all"
                >
                  <ArrowLeft className="h-6 w-6" />
                </button>
                <div className="flex items-center space-x-3">
                  <ArrowLeftRight className="h-8 w-8 text-ac-text" />
                  <div>
                    <h1 className="text-3xl font-bold text-ac-text">Contra Voucher</h1>
                    <p className="text-ac-muted mt-1">Transfer between cash & bank accounts</p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                {isBalanced ? (
                  <div className="flex items-center text-ac-positive bg-green-500/10 px-4 py-2 rounded-full border border-green-500/30">
                    <div className="h-2 w-2 rounded-full bg-green-500 mr-2"></div>
                    <span className="text-sm">Balanced</span>
                  </div>
                ) : (
                  <div className="flex items-center text-ac-negative bg-red-500/10 px-4 py-2 rounded-full border border-red-500/30">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    <span className="text-sm">Unbalanced</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-8 pt-[180px] md:pt-6 pb-6">
          {/* Stats Cards - Mobile Optimized */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
            <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-[color:var(--autocity-accent-10)] rounded-xl">
                  <ArrowLeftRight className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Entries</p>
              <p className="text-lg md:text-xl font-bold text-ac-text">{entries.length}</p>
            </div>

            <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-[color:var(--autocity-accent-10)] rounded-xl">
                  <DollarSign className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Total Debit</p>
              <p className="text-lg md:text-xl font-bold text-ac-link truncate">
                {formatCompactCurrency(totals.totalDebit)}
              </p>
            </div>

            <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-[color:var(--autocity-accent-10)] rounded-xl">
                  <DollarSign className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Total Credit</p>
              <p className="text-lg md:text-xl font-bold text-ac-link truncate">
                {formatCompactCurrency(totals.totalCredit)}
              </p>
            </div>

            <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-[color:var(--autocity-accent-10)] rounded-xl">
                  {isBalanced ? (
                    <div className="h-4 w-4 md:h-5 md:w-5 rounded-full bg-green-500"></div>
                  ) : (
                    <AlertCircle className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                  )}
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Status</p>
              <p className={`text-lg md:text-xl font-bold ${
                isBalanced ? 'text-ac-positive' : 'text-ac-negative'
              }`}>
                {isBalanced ? '✓ OK' : '✗ Error'}
              </p>
            </div>
          </div>

          {/* Quick Voucher Section */}
          {showQuickVoucher && (
            <div className="bg-gradient-to-br from-[var(--autocity-accent-10)] via-ac-panel to-ac-panel border border-[color:var(--autocity-accent-30)] rounded-2xl p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-ac-action rounded-xl">
                    <Zap className="h-5 w-5 text-ac-on-accent" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-ac-text">Quick Voucher</h2>
                    <p className="text-xs text-ac-muted">Fast cash/bank transfer</p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Type Selection */}
                <div className="col-span-full">
                  <span className="block text-sm font-medium text-ac-text mb-2">Transaction Type</span>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setQuickVoucherType('withdrawal')}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                        quickVoucherType === 'withdrawal'
                          ? 'border-ac-link bg-[color:var(--autocity-accent-10)]'
                          : 'border-ac-border bg-ac-raised hover:border-ac-border'
                      }`}
                    >
                      <Wallet className="h-5 w-5 text-ac-link" />
                      <div className="text-left">
                        <p className="text-sm font-semibold text-ac-text">Withdrawal</p>
                        <p className="text-xs text-ac-muted">From Bank</p>
                      </div>
                    </button>
                    
                    <button
                      onClick={() => setQuickVoucherType('deposit')}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                        quickVoucherType === 'deposit'
                          ? 'border-ac-link bg-[color:var(--autocity-accent-10)]'
                          : 'border-ac-border bg-ac-raised hover:border-ac-border'
                      }`}
                    >
                      <Building2 className="h-5 w-5 text-ac-link" />
                      <div className="text-left">
                        <p className="text-sm font-semibold text-ac-text">Deposit</p>
                        <p className="text-xs text-ac-muted">To Bank</p>
                      </div>
                    </button>
                  </div>
                </div>
                
                {/* Bank Account */}
                <div>
                  <label className="block text-sm font-medium text-ac-text mb-1">Bank Account
                  <select
                    value={selectedBankAccount}
                    onChange={(e) => setSelectedBankAccount(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                  >
                    <option value="" className="text-ac-text">Select Bank Account</option>
                    {cashBankAccounts
                      .filter(a => a.accountName.toLowerCase().includes('bank'))
                      .map(acc => (
                        <option key={acc._id} value={acc._id} className="text-ac-text">
                          {acc.accountCode} - {acc.accountName}
                        </option>
                      ))}
                  </select>
                  </label>
                </div>
                
                {/* Cash Account */}
                <div>
                  <label className="block text-sm font-medium text-ac-text mb-1">Cash Account
                  <select
                    value={selectedCashAccount}
                    onChange={(e) => setSelectedCashAccount(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                  >
                    <option value="" className="text-ac-text">Select Cash Account</option>
                    {cashBankAccounts
                      .filter(a => a.accountName.toLowerCase().includes('cash') && !a.accountName.toLowerCase().includes('bank'))
                      .map(acc => (
                        <option key={acc._id} value={acc._id} className="text-ac-text">
                          {acc.accountCode} - {acc.accountName}
                        </option>
                      ))}
                  </select>
                  </label>
                </div>
                
                {/* Amount */}
                <div>
                  <label className="block text-sm font-medium text-ac-text mb-1">Amount (QAR)
                  <input
                    type="number"
                    value={quickAmount}
                    onChange={(e) => setQuickAmount(e.target.value)}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text text-right text-lg font-semibold"
                  />
                  </label>
                </div>
                
                {/* Create Button */}
                <div className="flex items-end">
                  <button
                    onClick={handleQuickVoucher}
                    className="w-full px-4 py-2.5 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 transition-all active:scale-95 font-semibold"
                  >
                    Create Quick Voucher
                  </button>
                </div>
              </div>
            </div>
          )}

          {!showQuickVoucher && (
            <button
              onClick={() => setShowQuickVoucher(true)}
              className="w-full mb-6 px-4 py-3 bg-gradient-to-r from-[var(--autocity-accent-20)] to-[var(--autocity-accent-20)] border border-[color:var(--autocity-accent-30)] text-ac-text rounded-xl hover:from-[var(--autocity-accent)]/30 hover:to-[var(--autocity-accent-strong)]/30 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Zap className="h-5 w-5" />
              <span className="font-semibold">Show Quick Voucher</span>
            </button>
          )}
          
          {/* Basic Information */}
          <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 md:p-6 mb-6">
            <h2 className="text-lg font-semibold text-ac-text mb-4">Voucher Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-ac-text mb-1">
                  Date <span className="text-ac-link">*</span>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                />
                </label>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-ac-text mb-1">Reference Number
                <input
                  type="text"
                  value={formData.referenceNumber}
                  onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                />
                </label>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-ac-text mb-1">
                  Narration <span className="text-ac-link">*</span>
                <input
                  type="text"
                  value={formData.narration}
                  onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                  placeholder="e.g., Withdrawal from bank"
                  className="w-full px-3 py-2.5 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                />
                </label>
              </div>
            </div>
          </div>
          
          {/* Entries - Mobile */}
          <div className="md:hidden bg-ac-panel border border-ac-border rounded-2xl overflow-hidden mb-6">
            <div className="px-4 py-4 border-b border-ac-border flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold text-ac-text">Entries</h2>
                <p className="text-xs text-ac-muted mt-1">Cash & Bank Only</p>
              </div>
              <button aria-label="Add entry"
                onClick={addEntry}
                className="p-2 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 active:scale-95 transition-all"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            
            <div className="divide-y divide-ac-border p-4 space-y-4">
              {entries.map((entry, index) => (
                <div key={entry.id} className="pb-4 pt-4 first:pt-0 border-b border-ac-border last:border-0 last:pb-0">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-sm font-medium text-ac-text">Entry #{index + 1}</h3>
                    <button aria-label="Remove entry"
                      onClick={() => removeEntry(index)}
                      className="p-1.5 text-ac-negative hover:text-ac-negative hover:bg-red-500/10 rounded-lg transition-colors"
                      disabled={entries.length <= 2}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-ac-text mb-1">Account
                      <select
                        value={entry.accountId}
                        onChange={(e) => updateEntry(index, 'accountId', e.target.value)}
                        className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm"
                      >
                        <option value="" className="text-ac-text">Select Account</option>
                        {cashBankAccounts.map(acc => (
                          <option key={acc._id} value={acc._id} className="text-ac-text">
                            {acc.accountCode} - {acc.accountName}
                          </option>
                        ))}
                      </select>
                      </label>
                    </div>
                    
                    <div>
                      <label className="block text-xs font-medium text-ac-text mb-1">Narration
                      <input
                        type="text"
                        value={entry.narration}
                        onChange={(e) => updateEntry(index, 'narration', e.target.value)}
                        placeholder="Entry description"
                        className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm"
                      />
                      </label>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-ac-text mb-1">Debit (QAR)
                        <input
                          type="number"
                          value={entry.debit || ''}
                          onChange={(e) => updateEntry(index, 'debit', e.target.value)}
                          min="0"
                          step="0.01"
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm text-right"
                          placeholder="0.00"
                        />
                        </label>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-ac-text mb-1">Credit (QAR)
                        <input
                          type="number"
                          value={entry.credit || ''}
                          onChange={(e) => updateEntry(index, 'credit', e.target.value)}
                          min="0"
                          step="0.01"
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text text-sm text-right"
                          placeholder="0.00"
                        />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Totals */}
              <div className="pt-4 border-t border-ac-border">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-ac-text">Total Debit:</span>
                  <span className="text-sm font-semibold text-ac-text">QAR {totals.totalDebit.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-ac-text">Total Credit:</span>
                  <span className="text-sm font-semibold text-ac-text">QAR {totals.totalCredit.toFixed(2)}</span>
                </div>
                <div className={`flex justify-between items-center pt-3 border-t border-ac-border ${
                  isBalanced ? 'text-ac-positive' : 'text-ac-negative'
                }`}>
                  <span className="text-sm font-medium">Difference:</span>
                  <span className="text-sm font-bold">
                    QAR {Math.abs(totals.difference).toFixed(2)}
                    {!isBalanced && ' (Must be zero)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Entries - Desktop */}
          <div className="hidden md:block bg-ac-panel border border-ac-border rounded-2xl overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-ac-border flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold text-ac-text">Entries</h2>
                <p className="text-sm text-ac-muted mt-1">Cash & Bank Accounts Only</p>
              </div>
              <button
                onClick={addEntry}
                className="flex items-center space-x-2 px-4 py-2.5 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 transition-opacity active:scale-95"
              >
                <Plus className="h-5 w-5" />
                <span>Add Entry</span>
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-ac-border text-sm">
                <thead className="bg-ac-panel">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Account</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Narration</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-ac-text uppercase tracking-wider">Debit (QAR)</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-ac-text uppercase tracking-wider">Credit (QAR)</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-ac-text uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ac-border">
                  {entries.map((entry, index) => (
                    <tr key={entry.id} className="hover:bg-ac-raised transition-colors">
                      <td className="px-4 py-4">
                        <select
                          value={entry.accountId}
                          onChange={(e) => updateEntry(index, 'accountId', e.target.value)}
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                        >
                          <option value="" className="text-ac-text">Select Account</option>
                          {cashBankAccounts.map(acc => (
                            <option key={acc._id} value={acc._id} className="text-ac-text">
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
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <input
                          type="number"
                          value={entry.debit || ''}
                          onChange={(e) => updateEntry(index, 'debit', e.target.value)}
                          min="0"
                          step="0.01"
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text text-right"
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
                          className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text text-right"
                          placeholder="0.00"
                        />
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button aria-label="Remove entry"
                          onClick={() => removeEntry(index)}
                          className="p-2 text-ac-negative hover:text-ac-negative hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={entries.length <= 2}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-ac-panel">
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
          <div className="flex flex-col md:flex-row justify-end space-y-3 md:space-y-0 md:space-x-3">
            <button
              onClick={() => handleSubmit('draft')}
              disabled={loading}
              className="w-full md:w-auto flex items-center justify-center space-x-2 px-6 py-3.5 bg-ac-panel border border-ac-border text-ac-text rounded-xl hover:bg-ac-raised disabled:opacity-50 transition-colors active:scale-[0.98]"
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
              className="w-full md:w-auto flex items-center justify-center space-x-2 px-6 py-3.5 bg-ac-action text-ac-on-accent rounded-xl hover:opacity-90 disabled:opacity-50 transition-all active:scale-[0.98]"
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

        {/* Mobile Safe Area Bottom Padding */}
        <div className="md:hidden h-24"></div>
      </div>
    </MainLayout>
  );
}
