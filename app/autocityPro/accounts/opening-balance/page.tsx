"use client";

import {
  useState,
  useEffect } from "react";
import { useRouter } from "next/navigation";
import MainLayout from "@/components/layout/MainLayout";
import { 
  Wallet,
  Save,
  Plus,
  Trash2,
  AlertTriangle,
  RefreshCw,
  RotateCcw,
  ArrowLeft,
  Calculator,
  TrendingUp,
  TrendingDown,
  DollarSign,
  CreditCard,
  BarChart3,
  X,
  MoreVertical,
  ChevronLeft,
  FileDown,
  CheckCircle,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";

interface BalanceEntry {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  balance: number;
}

interface OpeningBalanceStatus {
  hasOpeningBalance: boolean;
  voucherNumber: string | null;
  voucherDate: string | null;
  accountsWithBalance: any[];
}

export default function OpeningBalancePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [entries, setEntries] = useState<BalanceEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [pendingPostKey, setPendingPostKey] = useState(() => crypto.randomUUID());
  const [pendingResetKey, setPendingResetKey] = useState(() => crypto.randomUUID());
  const [existingStatus, setExistingStatus] = useState<OpeningBalanceStatus | null>(null);
  const [balanceDate, setBalanceDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  useEffect(() => {
    fetchUser();
    fetchAccounts();
    checkExistingOpeningBalance();

    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);

    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  const fetchUser = async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch (error) {
      console.error("Failed to fetch user");
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await fetch("/api/accounts", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.accounts || []);
      }
    } catch (error) {
      console.error("Failed to fetch accounts");
    }
  };

  const checkExistingOpeningBalance = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/accounts/opening-balance", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setExistingStatus(data);
      }
    } catch (error) {
      console.error("Failed to check opening balance status");
    } finally {
      setChecking(false);
    }
  };

  const handleReset = async () => {
    if (!confirm("Reverse the current opening balance? The original voucher will remain in the audit trail.")) {
      return;
    }

    setResetting(true);
    try {
      const res = await fetch("/api/accounts/opening-balance/reset", {
        method: "DELETE",
        headers: { "Idempotency-Key": pendingResetKey },
        credentials: "include",
      });

      if (res.ok) {
        const data = await res.json();
        toast.success("Opening balance reset successfully!");
        setPendingResetKey(crypto.randomUUID());
        setExistingStatus(null);
        setEntries([]);
        fetchAccounts();
        checkExistingOpeningBalance();
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to reset opening balance");
      }
    } catch (error) {
      console.error("Error resetting opening balance:", error);
      toast.error("Failed to reset opening balance");
    } finally {
      setResetting(false);
    }
  };

  const addEntry = () => {
    setEntries([
      ...entries,
      { id: crypto.randomUUID(), accountId: "", accountCode: "", accountName: "", accountType: "", balance: 0 },
    ]);
  };

  const removeEntry = (index: number) => {
    setEntries(entries.filter((_, i) => i !== index));
  };

  const updateEntry = (index: number, field: string, value: any) => {
    const updated = [...entries];
    if (field === "accountId") {
      const account = accounts.find((a) => a._id === value);
      if (account) {
        // Handle both old and new field names
        const accountType = account.type || account.accountType || '';
        const accountCode = account.code || account.accountNumber || '';
        const accountName = account.name || account.accountName || '';
        
        updated[index] = {
          ...updated[index],
          accountId: value,
          accountCode: accountCode,
          accountName: accountName,
          accountType: accountType,
        };
      }
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    setEntries(updated);
  };

  const calculateTotals = () => {
    const assets = entries
      .filter((e) => e.accountType === "asset")
      .reduce((sum, e) => sum + (e.balance || 0), 0);
    const expenses = entries
      .filter((e) => e.accountType === "expense")
      .reduce((sum, e) => sum + (e.balance || 0), 0);
    const liabilities = entries
      .filter((e) => e.accountType === "liability")
      .reduce((sum, e) => sum + (e.balance || 0), 0);
    const equity = entries
      .filter((e) => e.accountType === "equity")
      .reduce((sum, e) => sum + (e.balance || 0), 0);
    const revenue = entries
      .filter((e) => e.accountType === "revenue")
      .reduce((sum, e) => sum + (e.balance || 0), 0);

    // Debits (Assets + Expenses) should equal Credits (Liabilities + Equity + Revenue)
    const totalDebits = assets + expenses;
    const totalCredits = liabilities + equity + revenue;
    const difference = totalDebits - totalCredits;

    return { assets, expenses, liabilities, equity, revenue, totalDebits, totalCredits, difference };
  };

  const handleSubmit = async () => {
    if (entries.length === 0) {
      toast.error("Please add at least one account");
      return;
    }

    const invalidEntries = entries.filter(
      (e) => !e.accountId || e.balance === 0
    );
    if (invalidEntries.length > 0) {
      toast.error("Please fill all entries with valid balances (non-zero)");
      return;
    }

    // Check for duplicate accounts
    const accountIds = entries.map(e => e.accountId);
    const uniqueIds = new Set(accountIds);
    if (accountIds.length !== uniqueIds.size) {
      toast.error("Duplicate accounts detected. Each account can only appear once.");
      return;
    }

    const totals = calculateTotals();
    if (Math.abs(totals.difference) > 0.01) {
      toast.success(`An Opening Balance Equity account will be created with QAR ${Math.abs(totals.difference).toFixed(2)}`);
    }

    setLoading(true);

    try {
      const res = await fetch("/api/accounts/opening-balance", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": pendingPostKey },
        credentials: "include",
        body: JSON.stringify({
          entries: entries.map((e) => ({
            accountId: e.accountId,
            balance: e.balance,
          })),
          date: balanceDate,
          allowUpdate: existingStatus?.hasOpeningBalance || false,
          operationKey: pendingPostKey,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Opening balances posted successfully! Voucher: ${data.voucherNumber}`);
        setPendingPostKey(crypto.randomUUID());
        router.push("/autocityPro/accounts");
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to post opening balances");
      }
    } catch (error) {
      console.error("Error posting opening balances:", error);
      toast.error("Failed to post opening balances");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    window.location.href = "/autocityPro/login";
  };

  // Get accounts not already added
  const availableAccounts = accounts.filter(
    (a) => !entries.some((e) => e.accountId === a._id) && a.code !== 'OB-EQUITY'
  );

  const totals = calculateTotals();
  const isBalanced = Math.abs(totals.difference) < 0.01;

  const getAccountTypeIcon = (type: string) => {
    switch (type) {
      case 'asset': return <TrendingUp className="h-4 w-4 text-ac-positive" />;
      case 'liability': return <TrendingDown className="h-4 w-4 text-ac-negative" />;
      case 'revenue': return <DollarSign className="h-4 w-4 text-ac-info" />;
      case 'expense': return <CreditCard className="h-4 w-4 text-ac-warning" />;
      case 'equity': return <BarChart3 className="h-4 w-4 text-ac-info" />;
      default: return <Wallet className="h-4 w-4 text-ac-muted" />;
    }
  };

  if (checking) {
    return (
      <MainLayout user={user} onLogout={handleLogout}>
        <div className="min-h-screen bg-ac-page flex items-center justify-center">
          <div className="text-center">
            <RefreshCw className="h-16 w-16 animate-spin text-ac-link mx-auto mb-4" />
            <p className="text-ac-muted">Checking opening balance status...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen bg-ac-page">
        {/* Mobile Header */}
        <div className="md:hidden fixed top-16 left-0 right-0 z-40 bg-ac-panel border-b border-ac-border backdrop-blur-xl">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <button aria-label="Go back"
                  onClick={() => router.push('/autocityPro/accounts')}
                  className="p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-xl font-bold text-ac-text">Opening Balance</h1>
                  <p className="text-xs text-ac-muted">{entries.length} accounts</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button aria-label="Add entry"
                  onClick={addEntry}
                  disabled={availableAccounts.length === 0}
                  className="p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button aria-label="More actions"
                  onClick={() => setShowMobileMenu(true)}
                  className="p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="mobile-balance-date" className="block text-xs text-ac-muted mb-1">As of Date</label>
                <input
                  id="mobile-balance-date"
                  type="date"
                  value={balanceDate}
                  onChange={(e) => setBalanceDate(e.target.value)}
                  className="w-full px-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-lg text-ac-text text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => setShowMobileMenu(true)}
                  className="w-full px-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-lg text-ac-text text-sm hover:bg-ac-panel"
                >
                  Actions
                </button>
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
                  onClick={() => router.push('/autocityPro/accounts')}
                  className="p-2 rounded-xl bg-ac-raised hover:bg-ac-panel transition-all"
                >
                  <ArrowLeft className="h-5 w-5 text-ac-text" />
                </button>
                <div className="flex items-center space-x-3">
                  <Wallet className="h-8 w-8 text-ac-text" />
                  <div>
                    <h1 className="text-3xl font-bold text-ac-text">
                      Opening Balance Entry
                    </h1>
                    <p className="text-ac-muted mt-1">
                      Enter opening balances for all accounts with existing balances
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex space-x-3">
                {existingStatus?.hasOpeningBalance && (
                  <button
                    onClick={handleReset}
                    disabled={resetting}
                    className="flex items-center space-x-2 px-4 py-2.5 bg-red-500/10 border border-red-500/30 text-ac-negative rounded-lg hover:bg-red-500/10 hover:text-ac-negative disabled:opacity-50 group"
                  >
                    <RotateCcw className={`h-4 w-4 ${resetting ? 'animate-spin' : 'group-hover:rotate-180 transition-transform'}`} />
                    <span>{resetting ? 'Resetting...' : 'Reset'}</span>
                  </button>
                )}
                <button
                  onClick={() => router.push("/autocityPro/accounts")}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-ac-raised backdrop-blur-sm border border-ac-border text-ac-text rounded-lg hover:bg-ac-panel transition-all group"
                >
                  <span>Cancel</span>
                </button>
              </div>
            </div>

            {/* Date Selection - Desktop */}
            <div className="mt-6 max-w-md">
              <label htmlFor="desktop-balance-date" className="block text-sm font-medium text-ac-text mb-2">
                As of Date
              </label>
              <input
                id="desktop-balance-date"
                type="date"
                value={balanceDate}
                onChange={(e) => setBalanceDate(e.target.value)}
                className="w-full px-4 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-lg text-ac-text focus:ring-2 focus:ring-ac-link focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div className="px-4 md:px-8 pt-[180px] md:pt-6 pb-6">
          <div className="max-w-6xl mx-auto">
            {/* Existing Opening Balance Warning */}
            {existingStatus?.hasOpeningBalance && (
              <div className="bg-gradient-to-br from-yellow-500/10 to-ac-panel border border-yellow-500/30 rounded-xl p-6 mb-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-6 w-6 text-ac-warning flex-shrink-0" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-ac-warning">
                      Opening Balance Already Posted
                    </h3>
                    <p className="text-sm text-ac-warning mt-1">
                      Voucher <strong className="text-ac-text">{existingStatus.voucherNumber}</strong> was posted on{' '}
                      {new Date(existingStatus.voucherDate || '').toLocaleDateString()}.
                    </p>
                    <p className="text-sm text-ac-warning mt-2">
                      You can <strong className="text-ac-text">reverse</strong> it to start over, or add all balances below to replace it through an audited reversal.
                    </p>
                    
                    {existingStatus.accountsWithBalance && existingStatus.accountsWithBalance.length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-ac-warning">Current balances:</p>
                        <div className="mt-2 max-h-32 overflow-y-auto space-y-1">
                          {existingStatus.accountsWithBalance.map((acc: any) => (
                            <div key={acc._id} className="text-sm text-ac-warning flex justify-between py-1 px-2 bg-yellow-500/10 rounded">
                              <span>{acc.code || acc.accountNumber} - {acc.name || acc.accountName}</span>
                              <span className="font-medium text-ac-text">QAR {(acc.currentBalance || 0).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Instructions */}
            <div className="bg-gradient-to-br from-blue-500/10 to-ac-panel border border-blue-500/30 rounded-xl p-6 mb-6">
              <h3 className="font-semibold text-ac-info mb-3">
                📋 Instructions:
              </h3>
              <ul className="text-sm text-ac-info space-y-2">
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mt-1.5 flex-shrink-0"></div>
                  <span><strong>Add ALL accounts</strong> with existing balances at once (Cash, Bank, Inventory, etc.)</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mt-1.5 flex-shrink-0"></div>
                  <span>Enter balances as <strong>positive numbers</strong> - the system will handle debits/credits automatically</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mt-1.5 flex-shrink-0"></div>
                  <span>Assets and Expenses are recorded as Debits</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mt-1.5 flex-shrink-0"></div>
                  <span>Liabilities, Equity, and Revenue are recorded as Credits</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mt-1.5 flex-shrink-0"></div>
                  <span>If totals don't balance, an "Opening Balance Equity" account will be auto-created</span>
                </li>
              </ul>
            </div>

            {/* Entries */}
            <div className="bg-ac-panel border border-ac-border rounded-2xl shadow-xl p-6 mb-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-ac-text">
                  Account Balances ({entries.length} accounts)
                </h2>
                <button
                  onClick={addEntry}
                  disabled={availableAccounts.length === 0}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all group"
                >
                  <Plus className="h-4 w-4 group-hover:rotate-90 transition-transform" />
                  <span>Add Account</span>
                </button>
              </div>

              <div className="space-y-3">
                {entries.length === 0 ? (
                  <div className="text-center py-12 text-ac-muted">
                    <Calculator className="h-12 w-12 mx-auto mb-3 text-ac-text" />
                    <p className="text-ac-muted">No accounts added yet</p>
                    <p className="text-sm text-ac-muted mt-1">
                      Click "Add Account" to start adding opening balances
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Mobile View */}
                    <div className="md:hidden space-y-3">
                      {entries.map((entry, index) => (
                        <div
                          key={entry.id}
                          className="bg-ac-panel border border-ac-border rounded-xl p-4 hover:border-ac-link transition-colors"
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1 min-w-0 mr-2">
                              <label htmlFor={`entry-account-${index}`} className="block text-xs text-ac-muted mb-1">Select Account</label>
                              <select
                                id={`entry-account-${index}`}
                                value={entry.accountId}
                                onChange={(e) => updateEntry(index, "accountId", e.target.value)}
                                className="w-full px-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-lg text-ac-text text-sm focus:ring-2 focus:ring-ac-link focus:border-transparent"
                              >
                                <option value="">Choose account...</option>
                                {availableAccounts.map((acc) => (
                                  <option key={acc._id} value={acc._id}>
                                    {acc.code || acc.accountNumber} - {acc.name || acc.accountName}
                                  </option>
                                ))}
                                {entry.accountId && (
                                  <option value={entry.accountId}>
                                    {entry.accountCode} - {entry.accountName}
                                  </option>
                                )}
                              </select>
                            </div>
                            <button aria-label="Remove entry"
                              onClick={() => removeEntry(index)}
                              className="p-1.5 rounded-lg bg-ac-raised text-ac-muted hover:text-ac-negative hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {entry.accountId && (
                            <>
                              <div className="flex items-center gap-2 mb-3">
                                {getAccountTypeIcon(entry.accountType)}
                                <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                                  entry.accountType === 'asset' ? 'bg-green-500/10 text-ac-positive border border-green-500/30' :
                                  entry.accountType === 'liability' ? 'bg-red-500/10 text-ac-negative border border-red-500/30' :
                                  entry.accountType === 'equity' ? 'bg-violet-500/10 text-ac-info border border-purple-500/30' :
                                  entry.accountType === 'revenue' ? 'bg-blue-500/10 text-ac-info border border-blue-500/30' :
                                  'bg-orange-500/10 text-ac-warning border border-orange-500/30'
                                }`}>
                                  {entry.accountType}
                                </span>
                                <span className={`text-xs font-medium ${
                                  entry.accountType === "asset" || entry.accountType === "expense" 
                                    ? "text-ac-positive"
                                    : "text-ac-negative"
                                }`}>
                                  {entry.accountType === "asset" || entry.accountType === "expense" ? "DEBIT" : "CREDIT"}
                                </span>
                              </div>

                              <div>
                                <label htmlFor={`entry-balance-${index}`} className="block text-xs text-ac-muted mb-1">Balance Amount</label>
                                <div className="relative">
                                  <span className="absolute left-3 top-2.5 text-ac-muted text-sm">QAR</span>
                                  <input
                                    id={`entry-balance-${index}`}
                                    type="number"
                                    value={entry.balance || ''}
                                    onChange={(e) => updateEntry(index, "balance", parseFloat(e.target.value) || 0)}
                                    step="0.01"
                                    min="0"
                                    className="w-full pl-14 pr-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-lg text-ac-text focus:ring-2 focus:ring-ac-link focus:border-transparent"
                                    placeholder="0.00"
                                  />
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="min-w-full divide-y divide-ac-border">
                        <thead>
                          <tr className="bg-ac-panel">
                            <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Account</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Type</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Debit/Credit</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Balance</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider"></th>
                          </tr>
                        </thead>
                        <tbody className="bg-ac-panel divide-y divide-ac-border">
                          {entries.map((entry, index) => (
                            <tr key={entry.id} className="hover:bg-ac-panel transition-colors">
                              <td className="px-6 py-4">
                                <select
                                  value={entry.accountId}
                                  onChange={(e) => updateEntry(index, "accountId", e.target.value)}
                                  className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                                >
                                  <option value="">Select account...</option>
                                  {availableAccounts.map((acc) => (
                                    <option key={acc._id} value={acc._id}>
                                      {acc.code || acc.accountNumber} - {acc.name || acc.accountName}
                                    </option>
                                  ))}
                                  {entry.accountId && (
                                    <option value={entry.accountId}>
                                      {entry.accountCode} - {entry.accountName}
                                    </option>
                                  )}
                                </select>
                              </td>
                              <td className="px-6 py-4">
                                {entry.accountType && (
                                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full capitalize ${
                                    entry.accountType === 'asset' ? 'bg-green-500/10 text-ac-positive border border-green-500/30' :
                                    entry.accountType === 'liability' ? 'bg-red-500/10 text-ac-negative border border-red-500/30' :
                                    entry.accountType === 'equity' ? 'bg-violet-500/10 text-ac-info border border-purple-500/30' :
                                    entry.accountType === 'revenue' ? 'bg-blue-500/10 text-ac-info border border-blue-500/30' :
                                    'bg-orange-500/10 text-ac-warning border border-orange-500/30'
                                  }`}>
                                    {getAccountTypeIcon(entry.accountType)}
                                    <span>{entry.accountType}</span>
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                {entry.accountType && (
                                  <span className={`text-sm font-medium ${
                                    entry.accountType === "asset" || entry.accountType === "expense" 
                                      ? "text-ac-positive"
                                      : "text-ac-negative"
                                  }`}>
                                    {entry.accountType === "asset" || entry.accountType === "expense" ? "DEBIT" : "CREDIT"}
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <div className="relative max-w-xs">
                                  <span className="absolute left-3 top-2 text-ac-muted">QAR</span>
                                  <input
                                    type="number"
                                    value={entry.balance || ''}
                                    onChange={(e) =>
                                      updateEntry(
                                        index,
                                        "balance",
                                        parseFloat(e.target.value) || 0
                                      )
                                    }
                                    step="0.01"
                                    min="0"
                                    className="w-full pl-14 pr-3 py-2 bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text"
                                    placeholder="0.00"
                                  />
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <button aria-label="Remove entry"
                                  onClick={() => removeEntry(index)}
                                  className="p-2 text-ac-negative hover:bg-red-500/10 hover:text-ac-negative rounded-lg transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Summary */}
            {entries.length > 0 && (
              <div className="bg-ac-panel border border-ac-border rounded-2xl shadow-xl p-6 mb-6">
                <h2 className="text-xl font-bold text-ac-text mb-6">
                  Balance Check (Debits = Credits)
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  {/* Debits Column */}
                  <div className="p-4 bg-gradient-to-br from-green-500/10 to-ac-panel border border-green-500/30 rounded-xl">
                    <p className="text-sm text-ac-positive font-medium mb-3">
                      DEBITS (Normal Balance)
                    </p>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-ac-text">Assets:</span>
                        <span className="font-medium text-ac-text">QAR {totals.assets.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ac-text">Expenses:</span>
                        <span className="font-medium text-ac-text">QAR {totals.expenses.toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="border-t border-green-500/30 mt-3 pt-3">
                      <div className="flex justify-between font-bold text-ac-positive">
                        <span>Total Debits:</span>
                        <span>QAR {totals.totalDebits.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Credits Column */}
                  <div className="p-4 bg-gradient-to-br from-red-500/10 to-ac-panel border border-red-500/30 rounded-xl">
                    <p className="text-sm text-ac-negative font-medium mb-3">
                      CREDITS (Normal Balance)
                    </p>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-ac-text">Liabilities:</span>
                        <span className="font-medium text-ac-text">QAR {totals.liabilities.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ac-text">Equity:</span>
                        <span className="font-medium text-ac-text">QAR {totals.equity.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ac-text">Revenue:</span>
                        <span className="font-medium text-ac-text">QAR {totals.revenue.toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="border-t border-red-500/30 mt-3 pt-3">
                      <div className="flex justify-between font-bold text-ac-negative">
                        <span>Total Credits:</span>
                        <span>QAR {totals.totalCredits.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Difference */}
                  <div
                    className={`p-4 border rounded-xl ${
                      isBalanced
                        ? "bg-gradient-to-br from-emerald-500/10 to-ac-panel border-emerald-500/30"
                        : "bg-gradient-to-br from-orange-500/10 to-ac-panel border-orange-500/30"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      {isBalanced ? (
                        <CheckCircle className="h-5 w-5 text-ac-positive" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-ac-warning" />
                      )}
                      <p
                        className={`text-sm font-medium ${
                          isBalanced ? "text-ac-positive" : "text-ac-warning"
                        }`}
                      >
                        {isBalanced ? "✓ BALANCED" : "⚠ DIFFERENCE"}
                      </p>
                    </div>
                    <p
                      className={`text-3xl font-bold mt-2 ${
                        isBalanced ? "text-ac-positive" : "text-ac-warning"
                      }`}
                    >
                      QAR {Math.abs(totals.difference).toFixed(2)}
                    </p>
                    {!isBalanced && (
                      <p className="text-xs text-ac-warning mt-2">
                        {totals.difference > 0 ? "Debits > Credits" : "Credits > Debits"}
                      </p>
                    )}
                  </div>
                </div>

                {!isBalanced && (
                  <div className="p-4 bg-gradient-to-br from-yellow-500/10 to-ac-panel border border-yellow-500/30 rounded-xl">
                    <p className="text-sm text-ac-warning">
                      <strong>Note:</strong> An "Opening Balance Equity" account will be
                      automatically created with QAR{" "}
                      {Math.abs(totals.difference).toFixed(2)} to balance the journal entry.
                      This is normal for opening balances.
                    </p>
                  </div>
                )}

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={handleSubmit}
                    disabled={loading || entries.length === 0}
                    className="flex items-center space-x-2 px-6 py-3 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all group"
                  >
                    <Save className="h-5 w-5 group-hover:scale-110 transition-transform" />
                    <span>
                      {loading ? "Posting..." : existingStatus?.hasOpeningBalance ? "Update Opening Balances" : "Post Opening Balances"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Safe Area Bottom Padding */}
        <div className="md:hidden h-24"></div>
      </div>

      {/* Mobile Action Menu */}
      {showMobileMenu && (
        <div className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-sm z-50 animate-in fade-in duration-200">
          <div className="absolute bottom-0 left-0 right-0 max-h-[90dvh] overflow-y-auto bg-ac-panel rounded-t-3xl border-t border-ac-border p-6 animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-ac-text">Actions</h2>
              <button aria-label="Close"
                onClick={() => setShowMobileMenu(false)}
                className="p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => {
                  addEntry();
                  setShowMobileMenu(false);
                }}
                disabled={availableAccounts.length === 0}
                className="w-full p-4 bg-ac-panel border border-ac-border rounded-xl text-ac-text font-semibold hover:bg-ac-raised hover:border-ac-link transition-all flex items-center justify-between active:scale-95 disabled:opacity-50"
              >
                <span>Add Account</span>
                <Plus className="h-5 w-5" />
              </button>
              {existingStatus?.hasOpeningBalance && (
                <button
                  onClick={() => {
                    handleReset();
                    setShowMobileMenu(false);
                  }}
                  disabled={resetting}
                  className="w-full p-4 bg-ac-panel border border-ac-border rounded-xl text-ac-negative font-semibold hover:bg-red-500/10 hover:border-red-800 transition-all flex items-center justify-between active:scale-95"
                >
                  <span>{resetting ? 'Resetting...' : 'Reset Balance'}</span>
                  <RotateCcw className={`h-5 w-5 ${resetting ? 'animate-spin' : ''}`} />
                </button>
              )}
              <button
                onClick={() => {
                  handleSubmit();
                  setShowMobileMenu(false);
                }}
                disabled={loading || entries.length === 0}
                className="w-full p-4 bg-ac-action text-ac-on-accent rounded-xl font-semibold hover:opacity-90 transition-all flex items-center justify-between active:scale-95"
              >
                <span>{loading ? 'Posting...' : 'Post Balances'}</span>
                <Save className="h-5 w-5" />
              </button>
              <button
                onClick={() => {
                  router.push('/autocityPro/accounts');
                  setShowMobileMenu(false);
                }}
                className="w-full p-4 bg-ac-panel border border-ac-border rounded-xl text-ac-text font-semibold hover:bg-ac-raised hover:border-ac-link transition-all flex items-center justify-between active:scale-95"
              >
                <span>Cancel</span>
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
