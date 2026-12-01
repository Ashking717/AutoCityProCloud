// components/closings/ClosingPreview.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Calendar,
  DollarSign,
  TrendingUp,
  Clock,
  Info,
  Wallet,
  ShoppingCart,
  Receipt,
  TrendingDown,
  Package,
  BarChart3,
  Percent,
  Database,
} from "lucide-react";

interface ClosingPreviewProps {
  closingType: "day" | "month";
  closingDate: string;
  outletId: string;
}

interface PreviewData {
  isFirstClosing: boolean;
  periodStart: string;
  periodEnd: string;
  cutoffTime: string;
  
  openingCash: number;
  openingBank: number;
  projectedClosingCash: number;
  projectedClosingBank: number;
  totalOpeningBalance: number;
  totalClosingBalance: number;
  
  totalRevenue: number;
  totalCOGS: number;
  totalPurchases: number;
  purchaseInventoryMovement: number;
  purchasesCount: number;
  totalExpenses: number;
  
  grossProfit: number;
  netProfit: number;
  grossProfitMargin: number;
  netProfitMargin: number;
  
  salesCount: number;
  historicalDaysIncluded: number | null;
  dataSource: string;
}

export default function ClosingPreview({
  closingType,
  closingDate,
  outletId,
}: ClosingPreviewProps) {
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (closingDate) {
      fetchPreview();
    }
  }, []);

  const fetchPreview = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/closings/preview?type=${closingType}&date=${closingDate}`,
        { credentials: "include" }
      );
      
      if (response.ok) {
        const data = await response.json();
        setPreview(data);
      }
    } catch (error) {
      console.error("Failed to fetch closing preview:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 bg-ac-panel border border-ac-border rounded-2xl">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin h-8 w-8 border-4 border-ac-link border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  if (!preview) {
    return null;
  }

  // Calculate cash and bank movements
  const cashMovement = preview.projectedClosingCash - preview.openingCash;
  const bankMovement = preview.projectedClosingBank - preview.openingBank;
  const netMovement = preview.totalClosingBalance - preview.totalOpeningBalance;
  const totalCosts = preview.totalCOGS + preview.totalExpenses;

  return (
    <div className="space-y-4">
      {/* First Closing Alert */}
      {preview.isFirstClosing && (
        <div className="p-5 bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/30 rounded-2xl">
          <div className="flex gap-3">
            <Info className="h-5 w-5 text-ac-info flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-ac-info mb-2">
                First {closingType === "day" ? "Daily" : "Monthly"} Closing
              </h4>
              <p className="text-sm text-ac-info mb-3">
                This is your first closing of this type. All historical transactions
                will be included.
              </p>
              {preview.historicalDaysIncluded !== null && (
                <div className="flex items-center gap-2 text-xs text-ac-info font-medium">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    Including {preview.historicalDaysIncluded} days of historical data
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ledger Data Source Badge */}
      <div className="p-3 bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-ac-info" />
          <span className="text-xs font-bold text-ac-info uppercase tracking-wide">
            Ledger balances and purchase register
          </span>
        </div>
      </div>

      {/* Period Information */}
      <div className="p-5 bg-ac-panel border border-ac-border rounded-2xl">
        <h4 className="text-sm font-bold text-ac-muted uppercase tracking-wide mb-4 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-ac-link" />
          Period Details
        </h4>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center p-3 bg-ac-raised rounded-xl">
            <span className="text-xs text-ac-muted font-medium">Period Start</span>
            <span className="text-sm text-ac-text font-semibold">
              {new Date(preview.periodStart).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          
          <div className="flex justify-between items-center p-3 bg-ac-raised rounded-xl">
            <span className="text-xs text-ac-muted font-medium">Period End</span>
            <span className="text-sm text-ac-text font-semibold">
              {new Date(preview.periodEnd).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          <div className="flex justify-between items-center p-3 bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl">
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-ac-info" />
              <span className="text-xs text-ac-info font-medium">Late-Night Cutoff</span>
            </div>
            <span className="text-sm text-ac-info font-semibold">
              {preview.cutoffTime}
            </span>
          </div>
        </div>
      </div>

      {/* Profit & Loss Preview */}
      <div className="p-5 bg-ac-panel border border-ac-border rounded-2xl">
        <h4 className="text-sm font-bold text-ac-muted uppercase tracking-wide mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-ac-positive" />
          Profit & Loss Preview
        </h4>

        <div className="space-y-3">
          {/* Revenue */}
          <div className="p-3 bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border border-emerald-500/20 rounded-xl">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-ac-positive" />
                <span className="text-xs font-bold text-ac-muted uppercase">Revenue</span>
              </div>
              <span className="text-lg font-bold text-ac-positive">
                {preview.totalRevenue.toLocaleString("en-QA", {
                  minimumFractionDigits: 0,
                })}
              </span>
            </div>
            <p className="text-[9px] text-ac-muted mt-1 ml-6">{preview.salesCount} sales</p>
          </div>

          {/* Cost Breakdown */}
          <div className="p-3 bg-ac-raised rounded-xl space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Receipt className="h-3.5 w-3.5 text-ac-muted" />
              <span className="text-[10px] font-bold text-ac-muted uppercase tracking-wide">
                Costs
              </span>
            </div>
            
            {preview.totalCOGS > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs text-ac-muted">COGS</span>
                <span className="text-sm font-semibold text-ac-muted">
                  {preview.totalCOGS.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
                </span>
              </div>
            )}
            
            <div className="flex justify-between items-center">
              <span className="text-xs text-ac-muted">Expenses</span>
              <span className="text-sm font-semibold text-ac-muted">
                {preview.totalExpenses.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
              </span>
            </div>
            
            <div className="pt-2 border-t border-red-500/10">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-ac-negative">Total Costs</span>
                <span className="text-sm font-bold text-ac-negative">
                  {totalCosts.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
                </span>
              </div>
            </div>
          </div>

          {/* Gross Profit (if COGS exists) */}
          {preview.totalCOGS > 0 && (
            <div className="p-3 bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-xl">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-ac-info" />
                  <span className="text-xs font-bold text-ac-muted uppercase">Gross Profit</span>
                  <div className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-500/10 rounded-full">
                    <Percent className="h-2.5 w-2.5 text-ac-info" />
                    <span className="text-[9px] font-bold text-ac-info">
                      {preview.grossProfitMargin.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <span className={`text-lg font-bold ${preview.grossProfit >= 0 ? 'text-ac-info' : 'text-ac-negative'}`}>
                  {preview.grossProfit.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
                </span>
              </div>
            </div>
          )}

          {/* Net Profit */}
          <div className={`p-4 rounded-xl border-2 ${
            preview.netProfit >= 0 
              ? 'bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border-emerald-500/30' 
              : 'bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/30'
          }`}>
            <div className="flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {preview.netProfit >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-ac-positive" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-ac-negative" />
                  )}
                  <span className="text-xs font-bold text-ac-muted uppercase">Net Profit</span>
                  <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full ${
                    preview.netProfit >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10'
                  }`}>
                    <Percent className={`h-2.5 w-2.5 ${preview.netProfit >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`} />
                    <span className={`text-[9px] font-bold ${preview.netProfit >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`}>
                      {preview.netProfitMargin.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <p className="text-[9px] text-ac-muted ml-6">
                  Revenue − COGS − Expenses
                </p>
              </div>
              <span className={`text-2xl font-black ${preview.netProfit >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`}>
                {preview.netProfit.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cash & Bank Balances */}
      <div className="p-5 bg-ac-panel border border-ac-border rounded-2xl">
        <h4 className="text-sm font-bold text-ac-muted uppercase tracking-wide mb-4 flex items-center gap-2">
          <Wallet className="h-4 w-4 text-ac-info" />
          Cash & Bank Positions
        </h4>

        <div className="grid grid-cols-2 gap-3">
          {/* Cash */}
          <div className="p-4 bg-gradient-to-br from-blue-500/5 to-blue-600/5 border border-blue-500/20 rounded-xl">
            <div className="flex items-center gap-2 mb-3">
              <Wallet className="h-4 w-4 text-ac-info" />
              <h5 className="text-xs font-bold text-ac-info uppercase">Cash</h5>
            </div>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ac-muted">Opening</span>
                <span className="text-ac-text font-semibold">
                  {preview.openingCash.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ac-muted">Movement</span>
                <span className={`font-semibold ${cashMovement >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`}>
                  {cashMovement >= 0 ? '+' : ''}{cashMovement.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
                </span>
              </div>
              <div className="pt-2 border-t border-blue-500/20">
                <div className="flex justify-between">
                  <span className="text-ac-info font-bold">Projected Closing</span>
                  <span className="text-ac-info font-black text-sm">
                    {preview.projectedClosingCash.toLocaleString("en-QA", {
                      minimumFractionDigits: 0,
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bank */}
          <div className="p-4 bg-gradient-to-br from-emerald-500/5 to-emerald-600/5 border border-emerald-500/20 rounded-xl">
            <div className="flex items-center gap-2 mb-3">
              <Receipt className="h-4 w-4 text-ac-positive" />
              <h5 className="text-xs font-bold text-ac-positive uppercase">Bank</h5>
            </div>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ac-muted">Opening</span>
                <span className="text-ac-text font-semibold">
                  {preview.openingBank.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ac-muted">Movement</span>
                <span className={`font-semibold ${bankMovement >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`}>
                  {bankMovement >= 0 ? '+' : ''}{bankMovement.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
                </span>
              </div>
              <div className="pt-2 border-t border-emerald-500/20">
                <div className="flex justify-between">
                  <span className="text-ac-positive font-bold">Projected Closing</span>
                  <span className="text-ac-positive font-black text-sm">
                    {preview.projectedClosingBank.toLocaleString("en-QA", {
                      minimumFractionDigits: 0,
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Total Closing Balance */}
        <div className="mt-3 p-4 bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/30 rounded-xl">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-ac-info uppercase tracking-wide">
              Total Projected Closing Balance
            </span>
            <span className="text-2xl font-black text-ac-info">
              {preview.totalClosingBalance.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-ac-info">Net Movement</span>
            <span className={`font-semibold ${netMovement >= 0 ? 'text-ac-positive' : 'text-ac-negative'}`}>
              {netMovement >= 0 ? '+' : ''}{netMovement.toLocaleString("en-QA", { minimumFractionDigits: 0 })}
            </span>
          </div>
        </div>
      </div>

      <section className="p-4 bg-ac-raised rounded-xl space-y-2">
        <h5 className="text-sm font-bold text-ac-text">Purchases</h5>
        <div className="flex justify-between gap-4 text-sm">
          <span>Purchase register ({preview.purchasesCount} bills, by bill date)</span>
          <span>{preview.totalPurchases.toLocaleString("en-QA", { minimumFractionDigits: 2 })}</span>
        </div>
        <div className="flex justify-between gap-4 text-sm">
          <span>Net inventory postings for purchases (by posting date)</span>
          <span>{preview.purchaseInventoryMovement.toLocaleString("en-QA", { minimumFractionDigits: 2 })}</span>
        </div>
      </section>
    </div>
  );
}