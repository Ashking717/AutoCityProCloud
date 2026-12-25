// app/autocityPro/purchases/[id]/page.tsx - WITH TIME-BASED LIGHT/DARK THEME
"use client";

import { useTimeBasedTheme } from "@/lib/theme/appearanceMode";

import {
  useState,
  useEffect } from "react";
import { useRouter,
  useParams } from "next/navigation";
import MainLayout from "@/components/layout/MainLayout";
import {
  ArrowLeft,
  Download,
  DollarSign,
  Calendar,
  Package,
  CreditCard,
  Users,
  FileText,
  CheckCircle,
  AlertCircle,
  XCircle,
  Clock,
  ChevronRight,
  Receipt,
  History,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import PurchaseCorrections from '@/components/purchases/PurchaseCorrections';

// ─── Time-based theme hook ────────────────────────────────────────────────────
interface User { id: string; firstName: string; lastName: string; email: string; role: string; }
interface Purchase {
  _id: string; purchaseNumber: string; purchaseDate: string;
  supplierId: any; supplierName: string; items: any[];
  subtotal: number; totalTax: number; taxAmount?: number; grandTotal: number; returnedTotal?: number;
  settlementDiscountTotal?: number; amountPaid: number; balanceDue: number; paymentMethod: string;
  status: string; notes?: string; createdBy?: any; createdAt: string;
}
interface Payment {
  canUndo: boolean; reversed: boolean; reversalReason?: string;
  _id: string; voucherNumber: string; date: string; totalCredit: number;
  narration: string; metadata?: { paymentMethod: string; referenceNumber?: string; cashAmount?: number; discount?: number; tenders?: Array<{ method: string; amount: number }>; };
  createdBy?: any;
}

export default function PurchaseDetailPage() {
  const router = useRouter();
  const params = useParams();
  const purchaseId = params.id as string;
  const isDark = useTimeBasedTheme();

  const [user, setUser] = useState<User | null>(null);
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPaymentHistory, setShowPaymentHistory] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [pendingPaymentKey, setPendingPaymentKey] = useState(() => crypto.randomUUID());
  const [extraPayments, setExtraPayments] = useState<Array<{ method: string; amount: string }>>([]);
  const [paymentDiscount, setPaymentDiscount] = useState('');
  const [paymentForm, setPaymentForm] = useState({
    amount: "", paymentMethod: "CASH",
    paymentDate: new Date().toISOString().split("T")[0],
    referenceNumber: "", notes: "",
  });

  // ── Theme tokens ──────────────────────────────────────────────────────────
  const th = {
    pageBg: 'var(--ac-page)',
    // Header
    headerBg:         isDark ? 'linear-gradient(135deg,var(--autocity-header-from-dark),var(--autocity-header-via-dark),var(--autocity-header-to-dark))'           : 'linear-gradient(135deg,var(--autocity-header-from-light),var(--autocity-header-via-light),var(--autocity-header-to-light))',
    headerBorder:     isDark ? 'rgba(255,255,255,0.05)'                                    : 'rgba(0,0,0,0.08)',
    headerTitle:      isDark ? '#ffffff'                                                    : 'var(--autocity-header-text-light)',
    headerSub:        isDark ? 'rgba(255,255,255,0.60)'                                    : 'var(--autocity-header-sub-light)',
    headerBackText:   isDark ? 'rgba(255,255,255,0.80)'                                    : 'var(--autocity-header-sub-light)',
    headerBtnBg:      isDark ? 'rgba(10,10,10,0.50)'                                       : 'rgba(255,255,255,0.60)',
    headerBtnBorder:  isDark ? 'rgba(255,255,255,0.10)'                                    : 'var(--autocity-accent-20)',
    headerBtnText:    isDark ? '#ffffff'                                                    : 'var(--autocity-header-text-light)',
    // Cards
    cardBg:           isDark ? 'linear-gradient(135deg,#0A0A0A,#050505)'                   : 'linear-gradient(135deg,#ffffff,#f9fafb)',
    cardBorder: 'var(--ac-border)',
    // Inner items
    itemBg: 'var(--ac-raised)',
    itemBorder: 'var(--ac-border)',
    // Text
    textPrimary: 'var(--ac-text)',
    textSecondary: 'var(--ac-muted)',
    textMuted: 'var(--ac-muted)',
    // Table
    tableHeadBorder: 'var(--ac-border)',
    tableHeadText: 'var(--ac-muted)',
    tableRowDivider:  isDark ? 'rgba(255,255,255,0.05)'                                    : 'rgba(0,0,0,0.05)',
    tableRowHover: 'var(--ac-raised)',
    // Summary dividers
    summaryDivider:   isDark ? 'rgba(255,255,255,0.05)'                                    : 'rgba(0,0,0,0.06)',
    summaryTopBorder: 'var(--ac-border)',
    // Inputs
    inputBg: 'var(--ac-raised)',
    inputBorder: 'var(--ac-border)',
    inputText: 'var(--ac-text)',
    inputPH: 'var(--ac-muted)',
    // Modals
    modalOverlay:     isDark ? 'rgba(0,0,0,0.80)'                                          : 'rgba(0,0,0,0.50)',
    modalBg:          isDark ? 'linear-gradient(135deg,#0A0A0A,#050505)'                   : 'linear-gradient(135deg,#ffffff,#f9fafb)',
    modalBorder: 'var(--ac-border)',
    modalTitle: 'var(--ac-text)',
    modalCloseBg:     isDark ? 'rgba(255,255,255,0.05)'                                    : 'rgba(0,0,0,0.05)',
    modalCloseText: 'var(--ac-muted)',
    // Payment method pill
    pillBg:           isDark ? 'rgba(255,255,255,0.05)'                                    : 'rgba(0,0,0,0.05)',
    pillBorder: 'var(--ac-border)',
    // Loading / not found screens
    loadingText: 'var(--ac-text)',
    emptyIcon: 'var(--ac-muted)',
  };

  const inputStyle = { background: th.inputBg, border: `1px solid ${th.inputBorder}`, color: th.inputText };
  const inputClass = "focus:outline-none focus:ring-2 focus:ring-ac-link focus:border-[color:var(--autocity-accent-50)]";

  useEffect(() => { fetchUser(); fetchPurchase(); fetchPayments(); }, [purchaseId]);

  const fetchUser = async () => {
    try { const r = await fetch("/api/auth/me", { credentials: "include" }); if (r.ok) setUser((await r.json()).user); } catch {}
  };

  const fetchPurchase = async () => {
    try {
      setLoading(true);
      const r = await fetch(`/api/purchases/${purchaseId}`, { credentials: "include" });
      if (r.ok) setPurchase((await r.json()).purchase);
      else { toast.error((await r.json()).error || "Failed to fetch purchase"); router.push("/autocityPro/purchases"); }
    } catch { toast.error("Failed to fetch purchase details"); router.push("/autocityPro/purchases"); }
    finally { setLoading(false); }
  };

  const fetchPayments = async () => {
    try {
      const r = await fetch(`/api/purchases/${purchaseId}/payments`, { credentials: "include" });
      if (r.ok) setPayments((await r.json()).payments || []);
    } catch {}
  };

  const undoControl = (payment: Payment) => {
    if (payment.reversed) return <p className="text-sm text-ac-muted">Reversed · {payment.reversalReason || 'Cancelled'}</p>;
    if (!payment.canUndo) return null;
    return <button type="button" disabled={paymentLoading} className="text-sm mt-2 font-medium text-ac-negative"
      onClick={async () => {
        const amount = (payment.metadata?.cashAmount ?? payment.totalCredit) + (payment.metadata?.discount || 0);
        const reason = window.prompt(`Undo ${payment.voucherNumber} and reopen ${formatCurrency(amount)} on this bill? Stock stays unchanged. Enter the reason to confirm.`)?.trim();
        if (!reason) return;
        setPaymentLoading(true);
        try {
          const response = await fetch(`/api/purchases/${purchaseId}/payments`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ voucherId: payment._id, reason }),
          });
          if (!response.ok) throw new Error((await response.json()).error || 'Unable to undo payment');
          await Promise.all([fetchPayments(), fetchPurchase()]);
          toast.success('Payment reversed and bill balance restored');
        } catch (error: any) { toast.error(error.message); }
        finally { setPaymentLoading(false); }
      }}>Undo payment</button>;
  };

  const handlePayment = async () => {
    if (paymentLoading) return;
    const tenders = [{ method: paymentForm.paymentMethod, amount: Number(paymentForm.amount || 0) }, ...extraPayments.map(row => ({ method: row.method, amount: Number(row.amount || 0) }))];
    const discount = Number(paymentDiscount || 0);
    const settlement = tenders.reduce((sum, row) => sum + row.amount, 0) + discount;
    if (!Number.isFinite(settlement) || discount < 0 || tenders.some(row => row.amount < 0) || settlement <= 0) { toast.error('Enter valid payment amounts or a discount'); return; }
    if (Number(settlement.toFixed(2)) > (purchase?.balanceDue || 0)) { toast.error('Payments plus discount exceed the outstanding balance'); return; }
    setPaymentLoading(true);
    try {
      const idempotencyKey = pendingPaymentKey;
      const r = await fetch(`/api/purchases/${purchaseId}/payments`, {
        method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey }, credentials: "include",
        body: JSON.stringify({ payments: tenders, discount, paymentDate: paymentForm.paymentDate, referenceNumber: paymentForm.referenceNumber, notes: paymentForm.notes, idempotencyKey }),
      });
      if (r.ok) {
        toast.success((await r.json()).message || "Payment recorded successfully");
        setShowPaymentModal(false); setExtraPayments([]); setPaymentDiscount('');
        setPendingPaymentKey(crypto.randomUUID());
        setPaymentForm({ amount: "", paymentMethod: "CASH", paymentDate: new Date().toISOString().split("T")[0], referenceNumber: "", notes: "" });
        fetchPurchase(); fetchPayments();
      } else toast.error((await r.json()).error || "Failed to record payment");
    } catch { toast.error("Failed to record payment"); }
    finally { setPaymentLoading(false); }
  };

  const handleLogout = async () => { await fetch("/api/auth/logout", { method: "POST", credentials: "include" }); window.location.href = "/autocityPro/login"; };
  const formatCurrency = (n: number) => new Intl.NumberFormat("en-QA", { style: "currency", currency: "QAR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

  const getStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case "COMPLETED": case "PAID":
        return isDark ? "bg-green-500/10 text-ac-positive border-green-500/20" : "bg-green-50 text-green-700 border-green-200";
      case "DRAFT":
        return isDark ? "bg-yellow-500/10 text-ac-warning border-yellow-500/20" : "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "CANCELLED":
        return isDark ? "bg-red-500/10 text-ac-negative border-red-500/20" : "bg-red-50 text-red-700 border-red-200";
      default:
        return isDark ? "bg-gray-500/10 text-gray-400 border-gray-500/20" : "bg-gray-50 text-gray-600 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toUpperCase()) {
      case "COMPLETED": case "PAID": return <CheckCircle className="h-4 w-4" />;
      case "DRAFT":     return <Clock className="h-4 w-4" />;
      case "CANCELLED": return <XCircle className="h-4 w-4" />;
      default:          return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <MainLayout user={user} onLogout={handleLogout}>
        <div className="min-h-screen flex items-center justify-center transition-colors duration-500" style={{ background: th.pageBg }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[color:var(--autocity-accent)] mx-auto" style={{ borderColor: `${th.summaryDivider} ${th.summaryDivider} ${th.summaryDivider} var(--autocity-accent)` }} />
            <p className="mt-4 text-lg font-medium" style={{ color: th.loadingText }}>Loading purchase details...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!purchase) {
    return (
      <MainLayout user={user} onLogout={handleLogout}>
        <div className="min-h-screen flex items-center justify-center transition-colors duration-500" style={{ background: th.pageBg }}>
          <div className="text-center">
            <AlertCircle className="h-16 w-16 text-ac-negative mx-auto mb-4" />
            <p className="text-lg font-medium" style={{ color: th.textPrimary }}>Purchase not found</p>
            <button onClick={() => router.push("/autocityPro/purchases")}
              className="mt-4 px-6 py-2 bg-ac-action text-ac-on-accent rounded-xl hover:opacity-90 transition-all">
              Back to Purchases
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen transition-colors duration-500" style={{ background: th.pageBg }}>

        {/* Header */}
        <div className="py-8 border-b shadow-xl transition-colors duration-500"
          style={{ background: th.headerBg, borderColor: th.headerBorder }}>
          <div className="px-4 md:px-8 max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <button onClick={() => router.back()}
                className="flex items-center gap-2 transition-all hover:opacity-80"
                style={{ color: th.headerBackText }}>
                <ArrowLeft className="h-5 w-5" /><span className="font-medium">Back to Purchases</span>
              </button>
              <div className="flex items-center gap-3">
                {purchase.balanceDue > 0 && (
                  <button onClick={() => setShowPaymentModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-700 text-white rounded-xl font-semibold hover:opacity-90 transition-all shadow-lg">
                    <DollarSign className="h-5 w-5" /><span className="hidden md:inline">Record Payment</span>
                  </button>
                )}
                <button onClick={() => toast.success("Downloading invoice...")}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all backdrop-blur-sm border hover:border-[color:var(--autocity-accent-30)]"
                  style={{ background: th.headerBtnBg, borderColor: th.headerBtnBorder, color: th.headerBtnText }}>
                  <Download className="h-5 w-5" /><span className="hidden md:inline">Download</span>
                </button>
              </div>
            </div>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2" style={{ color: th.headerTitle }}>{purchase.purchaseNumber}</h1>
                <p style={{ color: th.headerSub }}>
                  {new Date(purchase.purchaseDate).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </p>
              </div>
              <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border ${getStatusColor(purchase.status)}`}>
                {getStatusIcon(purchase.status)}{purchase.status}
              </span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">

              {/* Supplier */}
              <div className="rounded-2xl shadow-lg p-6 border transition-colors duration-500" style={{ background: th.cardBg, borderColor: th.cardBorder }}>
                <h2 className="text-lg font-bold mb-4 flex items-center" style={{ color: th.textPrimary }}>
                  <Users className="h-5 w-5 mr-2 text-ac-link" />Supplier Information
                </h2>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm" style={{ color: th.textSecondary }}>Supplier Name</p>
                    <p className="font-semibold text-lg" style={{ color: th.textPrimary }}>{purchase.supplierName}</p>
                  </div>
                  {purchase.supplierId?.phone && (
                    <div>
                      <p className="text-sm" style={{ color: th.textSecondary }}>Phone</p>
                      <p style={{ color: th.textPrimary }}>{purchase.supplierId.phone}</p>
                    </div>
                  )}
                  {purchase.supplierId?.email && (
                    <div>
                      <p className="text-sm" style={{ color: th.textSecondary }}>Email</p>
                      <p style={{ color: th.textPrimary }}>{purchase.supplierId.email}</p>
                    </div>
                  )}
                </div>
              </div>

              <PurchaseCorrections purchase={purchase} onSaved={() => { fetchPurchase(); fetchPayments(); }} />
              {/* Items Table */}
              <div className="rounded-2xl shadow-lg p-6 border transition-colors duration-500" style={{ background: th.cardBg, borderColor: th.cardBorder }}>
                <h2 className="text-lg font-bold mb-4 flex items-center" style={{ color: th.textPrimary }}>
                  <Package className="h-5 w-5 mr-2 text-ac-link" />Purchase Items ({purchase.items.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead style={{ borderBottom: `1px solid ${th.tableHeadBorder}` }}>
                      <tr>
                        {['Item', 'Qty', 'Unit Price', 'Tax', 'Total'].map((h, i) => (
                          <th key={h} className={`px-4 py-3 text-xs font-semibold uppercase ${i === 0 ? 'text-left' : i === 1 ? 'text-center' : 'text-right'}`}
                            style={{ color: th.tableHeadText }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {purchase.items.map((item: any) => (
                        <tr key={item._id || `${item.sku}-${item.name}`} style={{ borderTop: `1px solid ${th.tableRowDivider}` }}
                          onMouseEnter={e => (e.currentTarget.style.background = th.tableRowHover)}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                          <td className="px-4 py-4">
                            <p className="font-medium" style={{ color: th.textPrimary }}>{item.name}</p>
                            <p className="text-xs" style={{ color: th.textSecondary }}>{item.vehicle}</p>
                            <p className="text-sm" style={{ color: th.textSecondary }}>SKU: {item.sku}</p>
                            {item.productId && <a target="_blank" rel="noopener noreferrer" className="text-sm text-ac-link underline"
                              href={`/autocityPro/products/${item.productId._id || item.productId}/barcode-label?copies=${Math.max(1, Math.min(100, Math.floor(item.quantity || 1)))}`}>
                              Print barcode labels
                            </a>}
                          </td>
                          <td className="px-4 py-4 text-center" style={{ color: th.textPrimary }}>{item.quantity} {item.unit}</td>
                          <td className="px-4 py-4 text-right" style={{ color: th.textPrimary }}>{formatCurrency(item.unitPrice)}</td>
                          <td className="px-4 py-4 text-right" style={{ color: th.textSecondary }}>
                            {Number(item.taxRate) > 0 && Number(item.taxAmount) > 0
                              ? `${formatCurrency(Number(item.taxAmount))} (${Number(item.taxRate)}%)`
                              : "-"}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold" style={{ color: th.textPrimary }}>{formatCurrency(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment History */}
              {payments.length > 0 && (
                <div className="rounded-2xl shadow-lg p-6 border transition-colors duration-500" style={{ background: th.cardBg, borderColor: th.cardBorder }}>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold flex items-center" style={{ color: th.textPrimary }}>
                      <History className="h-5 w-5 mr-2 text-ac-link" />Payment History ({payments.length})
                    </h2>
                    {payments.length > 3 && (
                      <button onClick={() => setShowPaymentHistory(true)}
                        className="text-ac-link hover:text-[color:var(--autocity-accent-strong)] text-sm font-medium flex items-center gap-1 transition-colors">
                        View All<ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-3">
                    {payments.slice(0, 3).map(payment => (
                      <div key={payment._id} className="p-4 rounded-xl border transition-colors" style={{ background: th.itemBg, borderColor: th.itemBorder }}>
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Receipt className="h-4 w-4 text-ac-positive" />
                              <p className="font-semibold" style={{ color: th.textPrimary }}>{payment.voucherNumber}</p>
                            </div>
                            {undoControl(payment)}
                            <p className="text-sm" style={{ color: th.textSecondary }}>
                              {new Date(payment.date).toLocaleDateString()} • {payment.metadata?.paymentMethod?.replace("_", " ")}
                              {payment.metadata?.referenceNumber && ` • Ref: ${payment.metadata.referenceNumber}`}
                              {!!payment.metadata?.discount && ` • Discount: ${formatCurrency(payment.metadata.discount)}`}
                            </p>
                          </div>
                          <p className="text-ac-positive font-bold text-lg">{formatCurrency(payment.metadata?.cashAmount ?? payment.totalCredit)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {purchase.notes && (
                <div className="rounded-2xl shadow-lg p-6 border transition-colors duration-500" style={{ background: th.cardBg, borderColor: th.cardBorder }}>
                  <h2 className="text-lg font-bold mb-3 flex items-center" style={{ color: th.textPrimary }}>
                    <FileText className="h-5 w-5 mr-2 text-ac-link" />Notes
                  </h2>
                  <p style={{ color: th.textSecondary }}>{purchase.notes}</p>
                </div>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-6">

              {/* Financial Summary */}
              <div className="rounded-2xl shadow-lg p-6 border transition-colors duration-500" style={{ background: th.cardBg, borderColor: th.cardBorder }}>
                <h2 className="text-lg font-bold mb-4 flex items-center" style={{ color: th.textPrimary }}>
                  <DollarSign className="h-5 w-5 mr-2 text-ac-link" />Financial Summary
                </h2>
                <div className="space-y-4">
                  {[
                    { label: 'Subtotal:', value: formatCurrency(purchase.subtotal) },
                    { label: 'Tax:', value: formatCurrency(Number(purchase.totalTax ?? purchase.taxAmount ?? 0)) },
                    { label: 'Returned:', value: formatCurrency(Number(purchase.returnedTotal || 0)) },
                    { label: 'Settlement discounts:', value: formatCurrency(Number(purchase.settlementDiscountTotal || 0)) },
                  ].map(row => (
                    <div key={row.label} className="flex justify-between items-center py-2 border-b" style={{ borderColor: th.summaryDivider }}>
                      <span style={{ color: th.textSecondary }}>{row.label}</span>
                      <span className="font-semibold" style={{ color: th.textPrimary }}>{row.value}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-3 border-t" style={{ borderColor: th.summaryTopBorder }}>
                    <span className="font-bold text-lg" style={{ color: th.textPrimary }}>Grand Total:</span>
                    <span className="text-ac-link font-bold text-xl">{formatCurrency(purchase.grandTotal)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-t pt-4" style={{ borderColor: th.summaryDivider }}>
                    <span style={{ color: th.textSecondary }}>Amount Paid:</span>
                    <span className="text-ac-positive font-semibold">{formatCurrency(purchase.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="font-semibold" style={{ color: th.textPrimary }}>Balance Due:</span>
                    <span className={`font-bold text-lg ${purchase.balanceDue > 0 ? 'text-ac-warning' : 'text-ac-positive'}`}>
                      {formatCurrency(purchase.balanceDue)}
                    </span>
                  </div>
                  {purchase.balanceDue > 0 && (
                    <button onClick={() => setShowPaymentModal(true)}
                      className="w-full mt-4 py-3 bg-gradient-to-r from-green-600 to-emerald-700 text-white rounded-xl font-semibold hover:opacity-90 transition-all shadow-lg flex items-center justify-center gap-2">
                      <DollarSign className="h-5 w-5" />Record Payment
                    </button>
                  )}
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-2xl shadow-lg p-6 border transition-colors duration-500" style={{ background: th.cardBg, borderColor: th.cardBorder }}>
                <h2 className="text-lg font-bold mb-4 flex items-center" style={{ color: th.textPrimary }}>
                  <CreditCard className="h-5 w-5 mr-2 text-ac-link" />Payment Method
                </h2>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border"
                  style={{ background: th.pillBg, borderColor: th.pillBorder }}>
                  <CreditCard className="h-4 w-4" style={{ color: th.textSecondary }} />
                  <span className="font-medium" style={{ color: th.textPrimary }}>{purchase.paymentMethod?.replace("_", " ")}</span>
                </div>
              </div>

              {/* Metadata */}
              <div className="rounded-2xl shadow-lg p-6 border transition-colors duration-500" style={{ background: th.cardBg, borderColor: th.cardBorder }}>
                <h2 className="text-lg font-bold mb-4 flex items-center" style={{ color: th.textPrimary }}>
                  <Calendar className="h-5 w-5 mr-2 text-ac-link" />Details
                </h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <p style={{ color: th.textSecondary }}>Created By</p>
                    <p style={{ color: th.textPrimary }}>{purchase.createdBy?.name || purchase.createdBy?.username || "System"}</p>
                  </div>
                  <div>
                    <p style={{ color: th.textSecondary }}>Created At</p>
                    <p style={{ color: th.textPrimary }}>{new Date(purchase.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Modal */}
        {showPaymentModal && (
          <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50 p-4" style={{ background: th.modalOverlay }}>
            <div className="rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto border transition-colors duration-500" style={{ background: th.modalBg, borderColor: th.modalBorder }}>
              <div className="flex justify-between items-center px-6 py-4 border-b" style={{ borderColor: th.summaryDivider }}>
                <h2 className="text-xl font-bold" style={{ color: th.modalTitle }}>Record Payment</h2>
                <button aria-label="Close" onClick={() => setShowPaymentModal(false)} className="p-2 rounded-xl active:scale-95 transition-all"
                  style={{ background: th.modalCloseBg, color: th.modalCloseText }}><X className="h-6 w-6" /></button>
              </div>
              <div className="p-6 space-y-4">
                {/* Outstanding Balance */}
                <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl">
                  <p className="text-ac-warning text-sm mb-1">Outstanding Balance</p>
                  <p className="font-bold text-2xl" style={{ color: th.textPrimary }}>{formatCurrency(purchase.balanceDue)}</p>
                </div>
                {/* Amount */}
                <div>
                  <label htmlFor="payment-amount" className="block text-sm font-medium mb-2" style={{ color: th.textPrimary }}>
                    Payment Amount <span className="text-ac-link">*</span>
                  </label>
                  <input id="payment-amount" type="number" value={paymentForm.amount}
                    onChange={e => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    placeholder="0.00" min="0" max={purchase.balanceDue} step="0.01"
                    className={`w-full px-4 py-3 rounded-xl ${inputClass}`} style={inputStyle} />
                  <button onClick={() => { setExtraPayments([]); setPaymentForm({ ...paymentForm, amount: Math.max(0, purchase.balanceDue - Number(paymentDiscount || 0)).toFixed(2) }); }}
                    className="mt-2 text-ac-link text-sm hover:text-[color:var(--autocity-accent-strong)] transition-colors">
                    Pay full amount
                  </button>
                </div>
                {/* Method */}
                <div>
                  <label htmlFor="payment-method" className="block text-sm font-medium mb-2" style={{ color: th.textPrimary }}>
                    Payment Method <span className="text-ac-link">*</span>
                  </label>
                  <select id="payment-method" value={paymentForm.paymentMethod} onChange={e => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl ${inputClass}`} style={inputStyle}>
                    <option value="CASH">Cash</option>
                    <option value="PETTY_CASH">Petty Cash</option>
                    <option value="CARD">Card</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>
                {extraPayments.map((row, index) => <div key={index} className="flex flex-wrap gap-2">
                  <select aria-label={`Payment method ${index + 2}`} value={row.method} onChange={e => setExtraPayments(rows => rows.map((r, i) => i === index ? { ...r, method: e.target.value } : r))} className={`min-w-0 flex-1 px-3 py-2 rounded-xl ${inputClass}`} style={inputStyle}>{['CASH', 'PETTY_CASH', 'CARD', 'BANK_TRANSFER', 'CHEQUE'].map(method => <option key={method} value={method}>{method.replaceAll('_', ' ')}</option>)}</select>
                  <input aria-label={`Payment amount ${index + 2}`} type="number" min="0" step="0.01" value={row.amount} onChange={e => setExtraPayments(rows => rows.map((r, i) => i === index ? { ...r, amount: e.target.value } : r))} placeholder="0.00" className={`w-28 px-3 py-2 rounded-xl ${inputClass}`} style={inputStyle} />
                  <button className="text-sm text-red-500" onClick={() => setExtraPayments(rows => rows.filter((_, i) => i !== index))}>Remove</button>
                </div>)}
                <button disabled={extraPayments.length >= 19} className="text-sm text-red-500 disabled:opacity-50" onClick={() => setExtraPayments(rows => [...rows, { method: 'BANK_TRANSFER', amount: '' }])}>+ Add payment method</button>
                <label className="block" style={{ color: th.textPrimary }}>Settlement discount (QAR)<input type="number" min="0" step="0.01" value={paymentDiscount} onChange={e => setPaymentDiscount(e.target.value)} className={`block w-full px-4 py-3 rounded-xl ${inputClass}`} style={inputStyle} /></label>
                <p style={{ color: th.textSecondary }}>Discount reduces the balance due and is recorded separately from cash paid.</p>
                {/* Date */}
                <div>
                  <label htmlFor="payment-date" className="block text-sm font-medium mb-2" style={{ color: th.textPrimary }}>Payment Date</label>
                  <input id="payment-date" type="date" value={paymentForm.paymentDate}
                    onChange={e => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl ${inputClass}`} style={inputStyle} />
                </div>
                {/* Reference */}
                <div>
                  <label htmlFor="payment-reference" className="block text-sm font-medium mb-2" style={{ color: th.textPrimary }}>Reference Number (Optional)</label>
                  <input id="payment-reference" type="text" value={paymentForm.referenceNumber}
                    onChange={e => setPaymentForm({ ...paymentForm, referenceNumber: e.target.value })}
                    placeholder="Check #, Transaction ID, etc."
                    className={`w-full px-4 py-3 rounded-xl ${inputClass}`}
                    style={{ ...inputStyle, '::placeholder': { color: th.inputPH } } as any} />
                </div>
                {/* Notes */}
                <div>
                  <label htmlFor="payment-notes" className="block text-sm font-medium mb-2" style={{ color: th.textPrimary }}>Notes (Optional)</label>
                  <textarea id="payment-notes" value={paymentForm.notes} onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                    rows={3} placeholder="Additional notes..."
                    className={`w-full px-4 py-3 rounded-xl resize-none ${inputClass}`} style={inputStyle} />
                </div>
                {/* Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-4">
                  <button onClick={() => setShowPaymentModal(false)}
                    className="px-4 py-3 rounded-xl font-medium transition-all border"
                    style={{ borderColor: th.modalBorder, color: th.textSecondary }}>Cancel</button>
                  <button onClick={handlePayment} disabled={paymentLoading}
                    className="px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-700 text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition-all shadow-lg flex items-center justify-center gap-2">
                    {paymentLoading
                      ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />Processing...</>
                      : <><CheckCircle className="h-4 w-4" />Record Payment</>
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Payment History Modal */}
        {showPaymentHistory && (
          <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50 p-4" style={{ background: th.modalOverlay }}>
            <div className="rounded-2xl shadow-2xl max-w-2xl w-full border max-h-[90vh] overflow-hidden flex flex-col transition-colors duration-500"
              style={{ background: th.modalBg, borderColor: th.modalBorder }}>
              <div className="flex justify-between items-center px-6 py-4 border-b" style={{ borderColor: th.summaryDivider }}>
                <h2 className="text-xl font-bold" style={{ color: th.modalTitle }}>Payment History</h2>
                <button aria-label="Close" onClick={() => setShowPaymentHistory(false)} className="p-2 rounded-xl active:scale-95 transition-all"
                  style={{ background: th.modalCloseBg, color: th.modalCloseText }}><X className="h-6 w-6" /></button>
              </div>
              <div className="p-6 space-y-3 overflow-y-auto">
                {payments.length === 0 ? (
                  <div className="text-center py-8">
                    <Receipt className="h-12 w-12 mx-auto mb-3" style={{ color: th.emptyIcon }} />
                    <p style={{ color: th.textSecondary }}>No payments recorded yet</p>
                  </div>
                ) : (
                  payments.map(payment => (
                    <div key={payment._id} className="p-4 rounded-xl border transition-colors" style={{ background: th.itemBg, borderColor: th.itemBorder }}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Receipt className="h-4 w-4 text-ac-positive" />
                            <p className="font-semibold" style={{ color: th.textPrimary }}>{payment.voucherNumber}</p>
                          </div>
                            {undoControl(payment)}
                          <p className="text-sm" style={{ color: th.textSecondary }}>{new Date(payment.date).toLocaleString()}</p>
                        </div>
                        <p className="text-ac-positive font-bold text-lg">{formatCurrency(payment.metadata?.cashAmount ?? payment.totalCredit)}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t" style={{ borderColor: th.summaryDivider }}>
                        <div>
                          <p className="text-xs mb-1" style={{ color: th.textMuted }}>Method</p>
                          <p className="text-sm" style={{ color: th.textPrimary }}>{payment.metadata?.paymentMethod?.replace("_", " ")}</p>
                        </div>
                        {payment.metadata?.referenceNumber && (
                          <div>
                            <p className="text-xs mb-1" style={{ color: th.textMuted }}>Reference</p>
                            <p className="text-sm" style={{ color: th.textPrimary }}>{payment.metadata.referenceNumber}</p>
                          </div>
                        )}
                      </div>
                      {!!payment.metadata?.discount && <p className="mt-2 text-sm" style={{ color: th.textSecondary }}>Settlement discount: {formatCurrency(payment.metadata.discount)}</p>}
                      {payment.metadata?.tenders?.filter(t => t.amount > 0).map((t, index) => <p key={index} className="mt-1 text-sm" style={{ color: th.textSecondary }}>{t.method.replaceAll('_', ' ')}: {formatCurrency(t.amount)}</p>)}
                      {payment.narration && (
                        <div className="mt-3 pt-3 border-t" style={{ borderColor: th.summaryDivider }}>
                          <p className="text-sm" style={{ color: th.textSecondary }}>{payment.narration}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
