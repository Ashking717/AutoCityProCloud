'use client';

import {
  useState,
  useRef,
  useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { 
  Search,
  Plus,
  Eye,
  Edit,
  Trash2,
  FileText,
  BookOpen,
  Filter,
  X,
  MoreVertical,
  ChevronLeft,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  Ban,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function JournalVouchersPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showDynamicIsland, setShowDynamicIsland] = useState(true);
  
  useEffect(() => {
    fetchUser();
    
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchVouchers(), 250);
    return () => clearTimeout(timer);
  }, [filterStatus, page, searchTerm]);
  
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
  
  const voucherRequest = useRef(0);
  const fetchVouchers = async () => {
    const requestId = ++voucherRequest.current;
    try {
      setLoading(true);
      let url = `/api/vouchers?voucherType=journal&page=${page}&limit=50&search=${encodeURIComponent(searchTerm)}`;

      if (filterStatus !== 'all') url += `&status=${filterStatus}`;
      
      const res = await fetch(url, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (requestId !== voucherRequest.current) return;
        setVouchers(data.vouchers || []);
        setTotalPages(data.pagination?.pages || 1);
      } else { toast.error((await res.json()).error || 'Failed to load journals'); }
    } catch (error) {
      toast.error('Failed to load journals');
    } finally {
      if (requestId === voucherRequest.current) setLoading(false);
    }
  };
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'draft': return <Clock className="h-3 w-3" />;
      case 'posted': return <CheckCircle className="h-3 w-3" />;
      case 'approved': return <CheckCircle className="h-3 w-3" />;
      case 'cancelled': return <Ban className="h-3 w-3" />;
      default: return <AlertCircle className="h-3 w-3" />;
    }
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'text-ac-warning bg-yellow-500/10 border border-yellow-500/30';
      case 'posted': return 'text-ac-info bg-blue-500/10 border border-blue-500/30';
      case 'approved': return 'text-ac-positive bg-green-500/10 border border-green-500/30';
      case 'cancelled': return 'text-ac-negative bg-red-500/10 border border-red-500/30';
      default: return 'text-ac-muted bg-ac-panel border border-ac-border';
    }
  };
  
  const filteredVouchers = vouchers;

  const totalJournalAmount = filteredVouchers.reduce((sum, v) => sum + (v.totalDebit || 0), 0);
  
  const handleDeleteVoucher = async (id: string, voucherNumber: string) => {
    if (!confirm(`Are you sure you want to delete journal voucher ${voucherNumber}? This action cannot be undone.`)) {
      return;
    }
    
    try {
      const res = await fetch(`/api/vouchers/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (res.ok) {
        toast.success('Journal voucher deleted successfully!');
        fetchVouchers();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to delete voucher');
      }
    } catch (error) {
      toast.error('Failed to delete voucher');
    }
  };
  
  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/autocityPro/login';
  };
  
  const clearFilters = () => {
    setPage(1);
    setFilterStatus('all');
    setSearchTerm('');
  };
  
  const activeFiltersCount = [
    filterStatus !== 'all',
  ].filter(Boolean).length;
  
  const downloadJournalCSV = () => {
    if (filteredVouchers.length === 0) {
      toast.error("No journal data to export");
      return;
    }
    const headers = ["Voucher #", "Date", "Narration", "Debit", "Credit", "Status", "Reference #"];
    const rows = filteredVouchers.map(v => [
      v.voucherNumber || "",
      new Date(v.date).toLocaleDateString(),
      v.narration || "",
      v.totalDebit || 0,
      v.totalCredit || 0,
      v.status || "",
      v.referenceNumber || ""
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `journal_vouchers_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${filteredVouchers.length} journal vouchers to CSV`);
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
                  <BookOpen className="h-3 w-3 text-ac-link" />
                  <span className="text-ac-text text-xs font-semibold">{filteredVouchers.length}</span>
                </div>
                <div className="h-3 w-px bg-ac-border"></div>
                <div className="flex items-center gap-1.5">
                  <span className="text-ac-text text-xs font-medium">Journal</span>
                </div>
                <div className="h-3 w-px bg-ac-border"></div>
                <div className="flex items-center gap-1">
                  <span className="text-ac-link text-xs font-medium">
                    {formatCompactCurrency(totalJournalAmount)}
                  </span>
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
                  className="relative p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-xl font-bold text-ac-text">Journal</h1>
                  <p className="text-xs text-ac-muted">{filteredVouchers.length} vouchers</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button aria-label="Show filters"
                  onClick={() => setShowFilters(true)}
                  className="relative p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
                >
                  <Filter className="h-4 w-4" />
                  {activeFiltersCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-ac-action text-ac-on-accent rounded-full text-[10px] flex items-center justify-center">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>
                <button aria-label="More actions"
                  onClick={() => setShowMobileMenu(true)}
                  className="relative p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-ac-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => { setPage(1); setSearchTerm(e.target.value); }}
                placeholder="Search journal vouchers..."
                className="w-full pl-10 pr-4 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-xl text-ac-text placeholder-ac-muted text-sm focus:ring-2 focus:ring-ac-link focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden md:block py-12 bg-gradient-to-br from-[var(--autocity-header-from-light)] dark:from-[var(--autocity-header-from-dark)] via-[var(--autocity-header-via-light)] dark:via-[var(--autocity-header-via-dark)] to-[var(--autocity-header-to-light)] dark:to-[var(--autocity-header-to-dark)] border-b border-ac-border shadow-lg">
          <div className="px-8">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-ac-text">Journal Vouchers</h1>
                <p className="text-ac-muted mt-1">Manage your accounting journal entries</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.push('/autocityPro/vouchers/journal/new')}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-ac-raised backdrop-blur-sm border border-ac-border text-ac-text rounded-lg hover:bg-ac-panel transition-all group"
                >
                  <Plus className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>New Journal</span>
                </button>
                <button
                  onClick={downloadJournalCSV}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-ac-raised backdrop-blur-sm border border-ac-border text-ac-text rounded-lg hover:bg-ac-panel transition-all group"
                >
                  <Download className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>Export CSV</span>
                </button>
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
                  <BookOpen className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Vouchers on page</p>
              <p className="text-lg md:text-xl font-bold text-ac-text">{filteredVouchers.length}</p>
            </div>

            <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-[color:var(--autocity-accent-10)] rounded-xl">
                  <FileText className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Page amount</p>
              <p className="text-lg md:text-xl font-bold text-ac-link truncate">
                {formatCompactCurrency(totalJournalAmount)}
              </p>
            </div>

            <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-[color:var(--autocity-accent-10)] rounded-xl">
                  <Clock className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Draft</p>
              <p className="text-lg md:text-xl font-bold text-ac-warning">
                {filteredVouchers.filter(v => v.status === 'draft').length}
              </p>
            </div>

            <div className="bg-ac-panel border border-ac-border rounded-2xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-[color:var(--autocity-accent-10)] rounded-xl">
                  <CheckCircle className="h-4 w-4 md:h-5 md:w-5 text-ac-link" />
                </div>
              </div>
              <p className="text-xs text-ac-muted mb-1">Posted</p>
              <p className="text-lg md:text-xl font-bold text-ac-positive">
                {filteredVouchers.filter(v => v.status === 'posted' || v.status === 'approved').length}
              </p>
            </div>
          </div>

          {/* Desktop Filters */}
          <div className="hidden md:block bg-ac-panel border border-ac-border rounded-xl shadow p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-ac-muted" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => { setPage(1); setSearchTerm(e.target.value); }}
                  placeholder="Search by voucher #, narration..."
                  className="w-full pl-10 pr-3 py-2.5 text-sm bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text placeholder-ac-muted"
                />
              </div>

              <div className="relative">
                <select
                  value={filterStatus}
                  onChange={(e) => { setPage(1); setFilterStatus(e.target.value); }}
                  className="w-full px-3 py-2.5 text-sm bg-ac-panel border border-ac-border rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent text-ac-text appearance-none"
                >
                  <option value="all">All Status</option>
                  <option value="draft">Draft</option>
                  <option value="posted">Posted</option>
                  <option value="approved">Approved</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <div className="absolute right-2 top-2.5 pointer-events-none">
                  <Filter className="h-4 w-4 text-ac-muted" />
                </div>
              </div>

              <button
                onClick={clearFilters}
                className="px-4 py-2.5 text-sm bg-ac-panel border border-ac-border rounded-lg hover:bg-ac-raised transition-colors text-ac-text"
              >
                Clear Filters
              </button>

              <button
                onClick={() => router.push('/autocityPro/vouchers/journal/new')}
                className="px-4 py-2.5 text-sm bg-ac-action border border-[color:var(--autocity-accent-30)] rounded-lg transition-all text-ac-on-accent font-semibold flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>New Journal</span>
              </button>
            </div>
          </div>

          {/* Vouchers List */}
          <div className="bg-ac-panel border border-ac-border rounded-2xl shadow-xl overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ac-link"></div>
              </div>
            ) : filteredVouchers.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="h-16 w-16 mx-auto mb-4 text-ac-muted" />
                <p className="text-ac-muted text-lg font-medium">No journal vouchers found</p>
                {(filterStatus !== 'all' || searchTerm) && (
                  <button
                    onClick={clearFilters}
                    className="mt-2 text-ac-link hover:text-ac-link text-sm transition-colors"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Mobile Card Layout */}
                <div className="md:hidden divide-y divide-ac-border p-4 space-y-3">
                  {filteredVouchers.map((voucher) => (
                    <div
                      key={voucher._id}
                      className="bg-gradient-to-br from-ac-raised to-ac-panel border border-ac-border rounded-xl p-4 hover:border-[color:var(--autocity-accent-30)] transition-all active:scale-[0.98]"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <BookOpen className="h-3 w-3 text-ac-info" />
                            <p className="text-sm font-semibold text-ac-text truncate">#{voucher.voucherNumber}</p>
                          </div>
                          <p className="text-xs text-ac-muted">
                            {new Date(voucher.date).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${getStatusColor(voucher.status)}`}>
                          {getStatusIcon(voucher.status)}
                          <span className="capitalize">{voucher.status}</span>
                        </span>
                      </div>

                      <div className="mb-3">
                        <p className="text-sm text-ac-text line-clamp-2">{voucher.narration}</p>{voucher.metadata?.supplierName && <p className="text-xs text-ac-muted">{voucher.metadata.supplierName} · {voucher.metadata.source === 'SUPPLIER_INCOME' ? 'Income received' : 'Payable'}</p>}<details className="mt-2 text-xs text-ac-text"><summary className="cursor-pointer">Debit / credit entries</summary>{(voucher.entries || []).map((entry: any, index: number) => <p key={index}>{entry.accountName}: Dr {Number(entry.debit || 0).toFixed(2)} · Cr {Number(entry.credit || 0).toFixed(2)}</p>)}</details>
                        {voucher.referenceNumber && (
                          <p className="text-xs text-ac-muted mt-1">Ref: {voucher.referenceNumber}</p>
                        )}
                      </div>

                      <div className="flex justify-between items-center pt-3 border-t border-ac-border">
                        <div>
                          <span className="text-[10px] text-ac-muted uppercase block mb-1">Amount</span>
                          <p className="text-sm font-semibold text-ac-link">
                            QAR {voucher.totalDebit?.toLocaleString() || '0'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button aria-label="View details"
                            onClick={() => router.push(`/autocityPro/vouchers/${voucher._id}`)}
                            className="p-2 rounded-lg bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel transition-colors"
                          >
                            <Eye className="h-3 w-3" />
                          </button>
                          {voucher.status === 'draft' && (
                            <>
                              <button aria-label="Edit"
                                onClick={() => router.push(`/autocityPro/vouchers/${voucher._id}/edit`)}
                                className="p-2 rounded-lg bg-ac-raised text-ac-info hover:text-ac-info hover:bg-blue-500/10 transition-colors"
                              >
                                <Edit className="h-3 w-3" />
                              </button>
                              <button aria-label="Delete voucher"
                                onClick={() => handleDeleteVoucher(voucher._id, voucher.voucherNumber)}
                                className="p-2 rounded-lg bg-ac-raised text-ac-negative hover:text-ac-negative hover:bg-red-500/10 transition-colors"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-ac-border text-sm">
                    <thead className="bg-ac-panel">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Voucher #</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Narration</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Reference</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-ac-text uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ac-border">
                      {filteredVouchers.map((voucher) => (
                        <tr key={voucher._id} className="hover:bg-ac-raised transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <BookOpen className="h-4 w-4 text-ac-info" />
                              <p className="text-sm font-medium text-ac-text">#{voucher.voucherNumber}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-ac-text">
                            {new Date(voucher.date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-ac-text line-clamp-2 max-w-xs">{voucher.narration}</p>{voucher.metadata?.supplierName && <p className="text-xs text-ac-muted">{voucher.metadata.supplierName} · {voucher.metadata.source === 'SUPPLIER_INCOME' ? 'Income received' : 'Payable'}</p>}<details className="mt-2 text-xs text-ac-text"><summary className="cursor-pointer">Debit / credit entries</summary>{(voucher.entries || []).map((entry: any, index: number) => <p key={index}>{entry.accountName}: Dr {Number(entry.debit || 0).toFixed(2)} · Cr {Number(entry.credit || 0).toFixed(2)}</p>)}</details>
                          </td>
                          <td className="px-6 py-4 text-sm text-ac-text">
                            {voucher.referenceNumber || '-'}
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-semibold text-ac-link">
                              QAR {voucher.totalDebit?.toLocaleString() || '0'}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1.5 inline-flex items-center space-x-2 text-xs font-semibold rounded-full ${getStatusColor(voucher.status)}`}>
                              {getStatusIcon(voucher.status)}
                              <span className="capitalize">{voucher.status}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => router.push(`/autocityPro/vouchers/${voucher._id}`)}
                                className="p-2 rounded-lg bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel transition-colors"
                                title="View voucher"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              {voucher.status === 'draft' && (
                                <>
                                  <button
                                    onClick={() => router.push(`/autocityPro/vouchers/${voucher._id}/edit`)}
                                    className="p-2 rounded-lg bg-ac-raised text-ac-info hover:text-ac-info hover:bg-blue-500/10 transition-colors"
                                    title="Edit voucher"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteVoucher(voucher._id, voucher.voucherNumber)}
                                    className="p-2 rounded-lg bg-ac-raised text-ac-negative hover:text-ac-negative hover:bg-red-500/10 transition-colors"
                                    title="Delete voucher"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                            </div>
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

        {/* Mobile Safe Area Bottom Padding */}
        <div className="md:hidden h-24"></div>
      </div>

      {/* Mobile Filter Modal */}
      {showFilters && (
        <div className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-sm z-50 animate-in fade-in duration-200">
          <div className="absolute bottom-0 left-0 right-0 max-h-[90dvh] overflow-y-auto bg-ac-panel rounded-t-3xl border-t border-ac-border p-6 animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-ac-text">Filters</h2>
              <button aria-label="Close"
                onClick={() => setShowFilters(false)}
                className="relative p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label htmlFor="journal-filter-status" className="block text-sm font-medium text-ac-text mb-2">Status</label>
                <select
                  id="journal-filter-status"
                  value={filterStatus}
                  onChange={(e) => { setPage(1); setFilterStatus(e.target.value); }}
                  className="w-full px-3 py-2 bg-ac-panel border border-ac-border rounded-lg text-ac-text"
                >
                  <option value="all">All Status</option>
                  <option value="draft">Draft</option>
                  <option value="posted">Posted</option>
                  <option value="approved">Approved</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    clearFilters();
                    setShowFilters(false);
                  }}
                  className="flex-1 px-4 py-3 bg-ac-panel border border-ac-border rounded-lg text-ac-text hover:text-ac-text transition-colors active:scale-95"
                >
                  Clear
                </button>
                <button
                  onClick={() => setShowFilters(false)}
                  className="flex-1 px-4 py-3 bg-ac-action rounded-lg text-ac-on-accent font-semibold active:scale-95 transition-all"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Action Menu */}
      {showMobileMenu && (
        <div className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-sm z-50 animate-in fade-in duration-200">
          <div className="absolute bottom-0 left-0 right-0 max-h-[90dvh] overflow-y-auto bg-ac-panel rounded-t-3xl border-t border-ac-border p-6 animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-ac-text">Actions</h2>
              <button aria-label="Close"
                onClick={() => setShowMobileMenu(false)}
                className="relative p-2 rounded-xl bg-ac-raised text-ac-muted hover:text-ac-text hover:bg-ac-panel active:scale-95 transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => {
                  router.push('/autocityPro/vouchers/journal/new');
                  setShowMobileMenu(false);
                }}
                className="w-full p-4 bg-ac-panel border border-ac-border rounded-xl text-ac-text font-semibold hover:bg-ac-raised transition-all flex items-center justify-between active:scale-95"
              >
                <span>New Journal</span>
                <Plus className="h-5 w-5" />
              </button>
              <button
                onClick={() => {
                  downloadJournalCSV();
                  setShowMobileMenu(false);
                }}
                className="w-full p-4 bg-ac-panel border border-ac-border rounded-xl text-ac-text font-semibold hover:bg-ac-raised transition-all flex items-center justify-between active:scale-95"
              >
                <span>Export CSV</span>
                <Download className="h-5 w-5" />
              </button>
              <button
                onClick={() => {
                  fetchVouchers();
                  setShowMobileMenu(false);
                  toast.success('Journal data refreshed');
                }}
                className="w-full p-4 bg-ac-panel border border-ac-border rounded-xl text-ac-text font-semibold hover:bg-ac-raised transition-all flex items-center justify-between active:scale-95"
              >
                <span>Refresh Data</span>
                <RefreshCw className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    <div className="flex justify-center items-center gap-4 p-4"><button disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {page} of {totalPages}</span><button disabled={page >= totalPages || loading} onClick={() => setPage(p => p + 1)}>Next</button></div></MainLayout>
  );
}
