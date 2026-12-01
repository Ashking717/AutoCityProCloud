'use client';

import {
  useState,
  useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { reportDateRange } from '../reportDates';
import MainLayout from '@/components/layout/MainLayout';
import { 
  Download,
  Printer,
  TrendingUp,
  Loader2,
  ChevronLeft,
  MoreVertical,
  X,
  TrendingDown,
  DollarSign,
  Zap,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

// Types for the API response
interface ProfitLossCategory {
  items: { [key: string]: number };
  total: number;
}

interface ProfitLossData {
  revenue: ProfitLossCategory;
  costOfSales: ProfitLossCategory;
  expenses: ProfitLossCategory;
  otherIncome: ProfitLossCategory;
  otherExpenses: ProfitLossCategory;
  grossProfit: number;
  operatingProfit: number;
  netProfit: number;
  metadata: {
    outletName: string;
    outletId: string;
    generatedAt: string;
    fromDate: string;
    toDate: string;
  };
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-QA', {
    style: 'currency',
    currency: 'QAR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatCompactCurrency = (amount: number) => {
  if (amount >= 1000000) return `QR${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 10000) return `QR${(amount / 1000).toFixed(1)}K`;
  return formatCurrency(amount);
};

function CategoryItems({ items, isExpense, isMobile }: { items: { [key: string]: number }; isExpense: boolean; isMobile: boolean }) {
  return (
    <>
      {Object.entries(items).map(([name, value]) => (
        <div key={name} className="flex justify-between hover:bg-ac-raised p-2 rounded transition-colors">
          <span className="text-ac-text capitalize text-xs md:text-sm truncate pr-2">
            {name.replace(/([A-Z])/g, ' $1').trim()}
          </span>
          <span className={`font-semibold text-xs md:text-sm flex-shrink-0 ${isExpense ? 'text-ac-negative' : 'text-ac-positive'}`}>
            {isMobile ? formatCompactCurrency(isExpense ? -Math.abs(value) : Math.abs(value)) : formatCurrency(isExpense ? -Math.abs(value) : Math.abs(value))}
          </span>
        </div>
      ))}
    </>
  );
}

export default function ProfitLossPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showDynamicIsland, setShowDynamicIsland] = useState(true);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [dateRange, setDateRange] = useState(() => reportDateRange('year'));
  const [reportData, setReportData] = useState<ProfitLossData | null>(null);
  
  useEffect(() => {
    fetchUser();
    fetchReport();

    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    return () => window.removeEventListener('resize', checkIfMobile);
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
  
  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ 
        fromDate: dateRange.fromDate, 
        toDate: dateRange.toDate 
      });
      const res = await fetch(`/api/reports/profit-loss?${params}`, {
        credentials: 'include'
      });
      
      if (res.ok) {
        const data = await res.json();
        setReportData(data.reportData);
      } else {
        toast.error('Failed to generate profit & loss report');
      }
    } catch (error) {
      console.error('Error fetching report:', error);
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };
  
  const handleExport = async (format: 'pdf' | 'excel') => {
    if (!reportData) {
      toast.error('No data to export');
      return;
    }
    
    try {
      if (format === 'excel') {
        toast.loading('Generating Excel file...');
        
        const params = new URLSearchParams({ 
          fromDate: dateRange.fromDate,
          toDate: dateRange.toDate,
          format: 'excel'
        });
        
        const res = await fetch(`/api/reports/profit-loss/export?${params}`, {
          credentials: 'include',
        });
        
        if (res.ok) {
          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `profit-loss-${dateRange.fromDate}-to-${dateRange.toDate}.xlsx`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          
          toast.dismiss();
          toast.success('Excel file downloaded');
        } else {
          const error = await res.json();
          toast.dismiss();
          toast.error(error.error || 'Export failed');
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      toast.dismiss();
      toast.error('Export failed. Please try again.');
    }
  };
  
  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/autocityPro/login';
  };
  
  const calculateMargin = (profit: number, revenue: number) => {
    if (!revenue) return '0.00';
    return ((profit / revenue) * 100).toFixed(2);
  };
  
  if (loading && !reportData) {
    return (
      <MainLayout user={user} onLogout={handleLogout}>
        <div className="flex items-center justify-center h-screen bg-ac-page">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-ac-link mx-auto mb-4" />
            <span className="text-ac-text">Generating profit & loss statement...</span>
          </div>
        </div>
      </MainLayout>
    );
  }

  const grossProfitMargin = calculateMargin(reportData?.grossProfit || 0, reportData?.revenue.total || 0);
  const operatingProfitMargin = calculateMargin(reportData?.operatingProfit || 0, reportData?.revenue.total || 0);
  const netProfitMargin = calculateMargin(reportData?.netProfit || 0, reportData?.revenue.total || 0);

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen bg-ac-page text-ac-text">
        {/* Dynamic Island - Mobile Only */}
        {isMobile && showDynamicIsland && reportData && (
          <div className="md:hidden flex justify-center pt-3 px-4 pointer-events-none">
            <div className="bg-ac-panel rounded-[28px] px-6 py-3 shadow-2xl border border-ac-border backdrop-blur-xl pointer-events-auto animate-in slide-in-from-top duration-500">
              <div className="flex items-center gap-3">
                {reportData.netProfit >= 0 ? (
                  <>
                    <TrendingUp className="h-3 w-3 text-ac-positive" />
                    <span className="text-ac-text text-xs font-semibold">Profit</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-3 w-3 text-ac-negative" />
                    <span className="text-ac-text text-xs font-semibold">Loss</span>
                  </>
                )}
                <div className="h-3 w-px bg-ac-border"></div>
                <div className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3 text-ac-link" />
                  <span className={`text-xs font-medium ${reportData.netProfit >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`}>
                    {formatCompactCurrency(Math.abs(reportData.netProfit))}
                  </span>
                </div>
                <div className="h-3 w-px bg-ac-border"></div>
                <span className="text-ac-text text-xs">{netProfitMargin}%</span>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Header */}
        <div className="md:hidden bg-gradient-to-br from-ac-panel via-ac-page to-ac-panel border-b border-ac-border backdrop-blur-xl">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <button aria-label="Go back"
                  onClick={() => router.back()}
                  className="p-2 rounded-xl bg-ac-raised text-ac-text hover:text-ac-text hover:bg-ac-raised active:scale-95 transition-all"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-xl font-bold text-ac-text">P&L Statement</h1>
                  <p className="text-xs text-ac-muted">Income statement</p>
                </div>
              </div>
              <button aria-label="Report actions"
                onClick={() => setShowMobileMenu(true)}
                className="p-2 rounded-xl bg-ac-raised text-ac-text hover:text-ac-text hover:bg-ac-raised active:scale-95 transition-all"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="From date"
                type="date"
                value={dateRange.fromDate}
                onChange={(e) => setDateRange({ ...dateRange, fromDate: e.target.value })}
                className="min-w-0 px-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-xl text-ac-text text-xs focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-transparent"
              />
              <input aria-label="To date"
                type="date"
                value={dateRange.toDate}
                onChange={(e) => setDateRange({ ...dateRange, toDate: e.target.value })}
                className="min-w-0 px-3 py-2 bg-ac-raised backdrop-blur-sm border border-ac-border rounded-xl text-ac-text text-xs focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-transparent"
              />
            </div>
            
            <button
              onClick={fetchReport}
              disabled={loading}
              className="w-full mt-2 px-4 py-2 bg-ac-action text-ac-on-accent rounded-xl font-medium disabled:opacity-50 text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
              <span>Generate</span>
            </button>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden md:block py-4 md:py-12 bg-gradient-to-r from-ac-panel via-ac-panel to-[color:var(--autocity-accent-10)] bg-ac-panel border border-[color:var(--autocity-accent-30)] shadow-lg overflow-hidden relative">
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjRjg0NTQ1IiBmaWxsLW9wYWNpdHk9IjAuMSIgZmlsbC1ydWxlPSJldmVub2RkIj48Y2lyY2xlIGN4PSIzIiBjeT0iMyIgcj0iMyIvPjxjaXJjbGUgY3g9IjEzIiBjeT0iMTMiIHI9IjMiLz48L2c+PC9zdmc+')] opacity-20"></div>
          
          <div className="px-8 py-2 relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => router.back()}
                  className="flex items-center space-x-2 text-ac-text hover:text-ac-text transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" />
                  <span>Back</span>
                </button>
                <div className="h-8 w-0.5 bg-ac-border"></div>
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-ac-border rounded-lg backdrop-blur-sm">
                    <TrendingUp className="h-6 w-6 text-ac-text" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-ac-text">Profit & Loss Statement</h1>
                    <p className="text-ac-text text-sm">Real-time income statement</p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <p className="text-ac-text text-sm">Period</p>
                  <p className="text-ac-text font-semibold">
                    {new Date(dateRange.fromDate).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })} - {new Date(dateRange.toDate).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters Panel - Desktop Only */}
        <div className="hidden md:block px-8 py-6">
          <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-6 mb-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-3">
                <label htmlFor="pl-from-date" className="block text-sm font-medium text-ac-text mb-2">
                  <span className="flex items-center">
                    <span className="h-2 w-2 bg-green-400 rounded-full mr-2"></span>
                    From Date
                  </span>
                </label>
                <input
                  id="pl-from-date"
                  type="date"
                  value={dateRange.fromDate}
                  onChange={(e) => setDateRange({ ...dateRange, fromDate: e.target.value })}
                  className="min-w-0 w-full px-4 py-3 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-[color:var(--autocity-accent)] outline-none transition-all text-ac-text"
                />
              </div>
              
              <div className="lg:col-span-3">
                <label htmlFor="pl-to-date" className="block text-sm font-medium text-ac-text mb-2">
                  <span className="flex items-center">
                    <span className="h-2 w-2 bg-green-400 rounded-full mr-2"></span>
                    To Date
                  </span>
                </label>
                <input
                  id="pl-to-date"
                  type="date"
                  value={dateRange.toDate}
                  onChange={(e) => setDateRange({ ...dateRange, toDate: e.target.value })}
                  className="min-w-0 w-full px-4 py-3 bg-ac-raised border border-ac-border rounded-lg focus:ring-2 focus:ring-[color:var(--autocity-accent)] focus:border-[color:var(--autocity-accent)] outline-none transition-all text-ac-text"
                />
              </div>
              
              <div className="lg:col-span-3">
                <button
                  onClick={fetchReport}
                  disabled={loading}
                  className="w-full px-4 py-3 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-md transition-all duration-200 font-medium"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    <>
                      <TrendingUp className="h-4 w-4" />
                      <span>Generate Report</span>
                    </>
                  )}
                </button>
              </div>
              
              <div className="lg:col-span-3">
                <div className="flex items-center justify-end space-x-3">
                  <span className="text-sm font-medium text-ac-text">Export:</span>
                  <button
                    onClick={() => handleExport('excel')}
                    disabled={!reportData || loading}
                    className="px-4 py-2.5 bg-ac-raised border border-ac-border rounded-lg hover:bg-ac-raised disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 shadow-sm transition-all duration-200"
                  >
                    <Download className="h-4 w-4 text-ac-positive" />
                    <span className="text-ac-text">Excel</span>
                  </button>
                  <button aria-label="Print report"
                    onClick={() => window.print()}
                    disabled={!reportData || loading}
                    className="px-4 py-2.5 bg-ac-raised border border-ac-border rounded-lg hover:bg-ac-raised disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-sm transition-all duration-200"
                  >
                    <Printer className="h-4 w-4 text-ac-text" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Report Content */}
        <div className="p-4 md:px-8 pt-4 md:pt-0 pb-6">
          {!reportData ? (
            <div className="bg-ac-panel rounded-xl shadow-lg border border-ac-border p-8 md:p-12 text-center">
              <div className="max-w-md mx-auto">
                <div className="p-4 bg-ac-raised rounded-full w-12 h-12 md:w-16 md:h-16 flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="h-6 w-6 md:h-8 md:w-8 text-ac-muted" />
                </div>
                <h3 className="text-base md:text-lg font-semibold text-ac-text mb-2">No Profit & Loss Data</h3>
                <p className="text-sm text-ac-muted mb-6">
                  Generate a profit & loss statement to view your financial performance.
                </p>
                <button
                  onClick={fetchReport}
                  disabled={loading}
                  className="px-6 py-2.5 bg-ac-action text-ac-on-accent rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center space-x-2 font-medium active:scale-95 transition-all"
                >
                  <TrendingUp className="h-4 w-4" />
                  <span>Generate Report</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-ac-panel rounded-2xl shadow-lg border border-ac-border overflow-hidden">
              {/* Header */}
              <div className="px-4 md:px-6 py-3 md:py-4 bg-ac-raised border-b border-ac-border">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base md:text-xl font-bold text-ac-text">{user?.outletName || 'AutoCity'}</h2>
                    <p className="text-xs md:text-sm text-ac-text mt-1">
                      {new Date(dateRange.fromDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(dateRange.toDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="px-2 md:px-3 py-1 bg-ac-border rounded-full backdrop-blur-sm">
                    <span className="text-xs md:text-sm font-semibold text-ac-text">
                      {isMobile ? formatCompactCurrency(reportData.netProfit) : formatCurrency(reportData.netProfit)}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="p-8 md:p-6 space-y-4 md:space-y-8">
                {/* Revenue Section */}
                <div className="bg-ac-panel rounded-xl p-4 md:p-5 border border-ac-border active:scale-[0.98] transition-all">
                  <div className="flex items-center justify-between mb-3 md:mb-4">
                    <h3 className="text-sm md:text-lg font-bold text-ac-text flex items-center">
                      <span className="h-2 w-2 md:h-3 md:w-3 bg-green-600 rounded-full mr-2"></span>
                      REVENUE
                    </h3>
                    <span className="font-bold text-ac-positive text-sm md:text-lg">
                      {isMobile ? formatCompactCurrency(reportData.revenue.total) : formatCurrency(reportData.revenue.total)}
                    </span>
                  </div>
                  <div className="space-y-1 md:space-y-2 pl-3 md:pl-5">
                    {Object.keys(reportData.revenue.items).length > 0 ? (
                      <CategoryItems items={reportData.revenue.items} isExpense={false} isMobile={isMobile} />
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-ac-muted text-xs md:text-sm">No revenue items found</p>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Cost of Sales Section */}
                <div className="bg-ac-raised rounded-xl p-4 md:p-5 border border-ac-border active:scale-[0.98] transition-all">
                  <div className="flex items-center justify-between mb-3 md:mb-4">
                    <h3 className="text-sm md:text-lg font-bold text-ac-text flex items-center">
                      <span className="h-2 w-2 md:h-3 md:w-3 bg-red-700 rounded-full mr-2"></span>
                      COST OF SALES
                    </h3>
                    <span className="font-bold text-ac-negative text-sm md:text-lg">
                      {isMobile ? formatCompactCurrency(-reportData.costOfSales.total) : formatCurrency(-reportData.costOfSales.total)}
                    </span>
                  </div>
                  <div className="space-y-1 md:space-y-2 pl-3 md:pl-5">
                    {Object.keys(reportData.costOfSales.items).length > 0 ? (
                      <CategoryItems items={reportData.costOfSales.items} isExpense={true} isMobile={isMobile} />
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-ac-muted text-xs md:text-sm">No cost of sales items found</p>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Gross Profit */}
                <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 p-4 md:p-6 rounded-xl border border-green-800/50 active:scale-[0.98] transition-all">
                  <div className="flex justify-between items-center mb-2">
                    <div>
                      <h3 className="text-sm md:text-lg font-bold text-ac-positive">GROSS PROFIT</h3>
                      <p className="text-xs md:text-sm text-ac-positive">Margin: {grossProfitMargin}%</p>
                    </div>
                    <span className="text-lg md:text-2xl font-bold text-ac-positive">
                      {isMobile ? formatCompactCurrency(reportData.grossProfit) : formatCurrency(reportData.grossProfit)}
                    </span>
                  </div>
                  <div className="mt-2 h-1 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"></div>
                </div>
                
                {/* Operating Expenses */}
                <div className="bg-ac-raised rounded-xl p-4 md:p-5 border border-ac-border active:scale-[0.98] transition-all">
                  <div className="flex items-center justify-between mb-3 md:mb-4">
                    <h3 className="text-sm md:text-lg font-bold text-ac-text flex items-center">
                      <span className="h-2 w-2 md:h-3 md:w-3 bg-orange-500 rounded-full mr-2"></span>
                      OPERATING EXPENSES
                    </h3>
                    <span className="font-bold text-ac-negative text-sm md:text-lg">
                      {isMobile ? formatCompactCurrency(-reportData.expenses.total) : formatCurrency(-reportData.expenses.total)}
                    </span>
                  </div>
                  <div className="space-y-1 md:space-y-2 pl-3 md:pl-5">
                    {Object.keys(reportData.expenses.items).length > 0 ? (
                      <CategoryItems items={reportData.expenses.items} isExpense={true} isMobile={isMobile} />
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-ac-muted text-xs md:text-sm">No expense items found</p>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Operating Profit */}
                <div className="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 p-4 md:p-6 rounded-xl border border-blue-800/50 active:scale-[0.98] transition-all">
                  <div className="flex justify-between items-center mb-2">
                    <div>
                      <h3 className="text-sm md:text-lg font-bold text-ac-info">OPERATING PROFIT</h3>
                      <p className="text-xs md:text-sm text-ac-info">Margin: {operatingProfitMargin}%</p>
                    </div>
                    <span className="text-lg md:text-2xl font-bold text-ac-info">
                      {isMobile ? formatCompactCurrency(reportData.operatingProfit) : formatCurrency(reportData.operatingProfit)}
                    </span>
                  </div>
                  <div className="mt-2 h-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"></div>
                </div>
                
                {/* Other Income */}
                {reportData.otherIncome.total > 0 && (
                  <div className="bg-ac-raised rounded-xl p-4 md:p-5 border border-ac-border active:scale-[0.98] transition-all">
                    <div className="flex items-center justify-between mb-3 md:mb-4">
                      <h3 className="text-sm md:text-lg font-bold text-ac-text flex items-center">
                        <span className="h-2 w-2 md:h-3 md:w-3 bg-teal-500 rounded-full mr-2"></span>
                        OTHER INCOME
                      </h3>
                      <span className="font-bold text-ac-positive text-sm md:text-lg">
                        {isMobile ? formatCompactCurrency(reportData.otherIncome.total) : formatCurrency(reportData.otherIncome.total)}
                      </span>
                    </div>
                    <div className="space-y-1 md:space-y-2 pl-3 md:pl-5">
                      <CategoryItems items={reportData.otherIncome.items} isExpense={false} isMobile={isMobile} />
                    </div>
                  </div>
                )}
                
                {/* Other Expenses */}
                {reportData.otherExpenses.total > 0 && (
                  <div className="bg-ac-raised rounded-xl p-4 md:p-5 border border-ac-border active:scale-[0.98] transition-all">
                    <div className="flex items-center justify-between mb-3 md:mb-4">
                      <h3 className="text-sm md:text-lg font-bold text-ac-text flex items-center">
                        <span className="h-2 w-2 md:h-3 md:w-3 bg-pink-500 rounded-full mr-2"></span>
                        OTHER EXPENSES
                      </h3>
                      <span className="font-bold text-ac-negative text-sm md:text-lg">
                        {isMobile ? formatCompactCurrency(-reportData.otherExpenses.total) : formatCurrency(-reportData.otherExpenses.total)}
                      </span>
                    </div>
                    <div className="space-y-1 md:space-y-2 pl-3 md:pl-5">
                      <CategoryItems items={reportData.otherExpenses.items} isExpense={true} isMobile={isMobile} />
                    </div>
                  </div>
                )}
                
                {/* Net Profit */}
                <div className={`${reportData.netProfit >= 0 ? 'bg-gradient-to-r from-[var(--autocity-accent-20)] to-[var(--autocity-accent-20)] border-[color:var(--autocity-accent-50)]' : 'bg-gradient-to-r from-red-500/10 to-pink-500/10 border-red-800/50'} p-4 md:p-6 rounded-xl border active:scale-[0.98] transition-all`}>
                  <div className="flex justify-between items-center mb-2">
                    <div>
                      <h3 className="text-sm md:text-lg font-bold text-ac-text">NET PROFIT</h3>
                      <p className="text-xs md:text-sm text-ac-text">Net Profit Margin: {netProfitMargin}%</p>
                    </div>
                    <span className={`text-xl md:text-3xl font-bold ${reportData.netProfit >= 0 ? 'text-ac-link' : 'text-ac-negative'}`}>
                      {isMobile ? formatCompactCurrency(reportData.netProfit) : formatCurrency(reportData.netProfit)}
                    </span>
                  </div>
                  <div className={`mt-2 h-1 rounded-full ${reportData.netProfit >= 0 ? 'bg-gradient-to-r from-[var(--autocity-accent)] to-[var(--autocity-accent-strong)]' : 'bg-gradient-to-r from-red-500 to-pink-500'}`}></div>
                  <div className="flex items-center justify-center space-x-2 mt-4">
                    {reportData.netProfit >= 0 ? (
                      <div className="w-5 h-5 md:w-6 md:h-6 bg-green-500/10 rounded-full flex items-center justify-center">
                        <TrendingUp className="w-3 h-3 md:w-4 md:h-4 text-ac-positive" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 md:w-6 md:h-6 bg-red-500/10 rounded-full flex items-center justify-center">
                        <TrendingDown className="w-3 h-3 md:w-4 md:h-4 text-ac-negative" />
                      </div>
                    )}
                    <p className={`text-xs md:text-sm font-medium ${reportData.netProfit >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`}>
                      {reportData.netProfit >= 0 ? 'Profitable Period' : 'Loss Period'}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Footer */}
              <div className="px-4 md:px-6 py-3 md:py-4 bg-ac-raised border-t border-ac-border text-center">
                <p className="text-xs md:text-sm text-ac-muted">
                  Generated: {new Date().toLocaleDateString()}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Safe Area Bottom Padding */}
        <div className="md:hidden h-24"></div>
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
                  handleExport('excel');
                  setShowMobileMenu(false);
                }}
                disabled={!reportData}
                className="w-full p-4 bg-ac-panel border border-ac-border rounded-2xl text-ac-text font-semibold hover:bg-ac-raised transition-all flex items-center justify-between disabled:opacity-50 active:scale-[0.98]"
              >
                <span>Export Excel</span>
                <Download className="h-5 w-5" />
              </button>
              <button
                onClick={() => {
                  window.print();
                  setShowMobileMenu(false);
                }}
                disabled={!reportData}
                className="w-full p-4 bg-ac-panel border border-ac-border rounded-2xl text-ac-text font-semibold hover:bg-ac-raised transition-all flex items-center justify-between disabled:opacity-50 active:scale-[0.98]"
              >
                <span>Print Report</span>
                <Printer className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}