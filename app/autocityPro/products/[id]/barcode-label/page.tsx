"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Barcode,
  CheckCircle,
  Loader2,
  Package,
  Printer,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import { convertToStockCode } from "@/lib/utils/stockCode";
import {
  getProductBarcodeRenderData,
  getThermalBarcodeWidthMm,
  sanitizeBarcodeValue,
  type BarcodeRenderData,
} from "@/lib/utils/barcode";

const LABEL_SIZES = {
  "50x30": { label: "50 x 30 mm", widthMm: 50, heightMm: 30 },
  "60x40": { label: "60 x 40 mm", widthMm: 60, heightMm: 40 },
  "38x25": { label: "38 x 25 mm", widthMm: 38, heightMm: 25 },
};

type LabelSizeKey = keyof typeof LABEL_SIZES;

interface Product {
  _id: string;
  name: string;
  sku: string;
  barcode?: string;
  costPrice?: number;
  sellingPrice?: number;
  carMake?: string;
  carModel?: string;
  variant?: string;
  color?: string;
  yearFrom?: number;
  yearTo?: number;
  category?: { name?: string };
}

function BarcodeSvg({ data, widthMm }: { data: BarcodeRenderData; widthMm: number }) {
  return (
    <svg
      aria-label={`Barcode ${data.value}`}
      style={{ width: `${widthMm}mm`, height: "100%", flexShrink: 0 }}
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      role="img"
      viewBox={`0 0 ${data.width} ${data.height}`}
    >
      <rect width={data.width} height={data.height} fill="white" />
      {data.bars.map((bar, index) => (
        <rect
          key={`${bar.x}-${bar.width}-${index}`}
          x={bar.x}
          y="0"
          width={bar.width}
          height={data.height}
          fill="black"
        />
      ))}
    </svg>
  );
}

export default function ProductBarcodeLabelPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [outletName, setOutletName] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [labelSize, setLabelSize] = useState<LabelSizeKey>("38x25");
  const [labelCount, setLabelCount] = useState(1);
  const automaticBarcodeRequest = useRef("");
  const sellCode = product?.sellingPrice !== undefined ? `QAR ${Number(product.sellingPrice).toFixed(2)}` : '';

  const selectedSize = LABEL_SIZES[labelSize];
  const hasDistinctBarcode = Boolean(
    product?.barcode &&
    sanitizeBarcodeValue(product.barcode) !== sanitizeBarcodeValue(product.sku)
  );
  const barcodeValue = hasDistinctBarcode ? sanitizeBarcodeValue(product?.barcode) : "";

  const barcodeData = useMemo(() => {
    if (!barcodeValue) return null;

    try {
      return getProductBarcodeRenderData(barcodeValue);
    } catch {
      return null;
    }
  }, [barcodeValue]);

  let printError = '';
  let barcodeWidthMm = 0;
  if (barcodeValue && !barcodeData) printError = 'This barcode contains unsupported characters.';
  if (barcodeData) {
    try {
      barcodeWidthMm = getThermalBarcodeWidthMm(barcodeData, selectedSize.widthMm - 4);
    } catch (error) {
      printError = (error as Error).message;
    }
  }

  const needsCompactBarcode = labelSize === "38x25" && hasDistinctBarcode && Boolean(printError);
  const canGenerateBarcode = !hasDistinctBarcode || needsCompactBarcode;

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/products/${productId}`, { credentials: "include" });

      if (res.status === 401) {
        router.push("/autocityPro/login");
        return;
      }

      if (!res.ok) {
        toast.error("Failed to load product");
        return;
      }

      const data = await res.json();
      setProduct(data.product);
      setOutletName(data.outletName || "");
    } catch {
      toast.error("Failed to load product");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProduct();
  }, [productId]);

  const ensureBarcode = async () => {
    if (!product) return null;
    const compact = needsCompactBarcode;
    if (hasDistinctBarcode && !compact) return product.barcode;

    try {
      setGenerating(true);
      const res = await fetch(`/api/products/${productId}/barcode`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compact }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Failed to generate barcode");
        return null;
      }

      setProduct((prev) => prev ? { ...prev, barcode: data.barcode } : prev);
      toast.success(compact ? "Compact barcode generated for this label" : "Barcode generated");
      return data.barcode as string;
    } catch {
      toast.error("Failed to generate barcode");
      return null;
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (!product || labelSize !== "38x25" || !canGenerateBarcode) return;
    const requestKey = `${productId}:${barcodeValue}`;
    if (automaticBarcodeRequest.current === requestKey) return;
    automaticBarcodeRequest.current = requestKey;
    void ensureBarcode();
  }, [product, productId, barcodeValue, labelSize, canGenerateBarcode]);

  const handlePrint = async () => {
    const ensuredBarcode = await ensureBarcode();
    if (!ensuredBarcode && !barcodeValue) return;

    try {
      getThermalBarcodeWidthMm(getProductBarcodeRenderData(ensuredBarcode || barcodeValue), selectedSize.widthMm - 4);
    } catch (error) {
      toast.error((error as Error).message);
      return;
    }
    setTimeout(() => window.print(), 80);
  };

  const labelCopies = Array.from({ length: Math.max(1, Math.min(labelCount, 100)) });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ac-page text-ac-text">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-ac-link" />
          <span>Loading label...</span>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ac-page text-ac-text">
        <div className="text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-ac-muted" />
          <p>Product not found.</p>
          <button
            onClick={() => router.push("/autocityPro/products")}
            className="mt-4 rounded-xl bg-ac-action px-4 py-2 text-sm font-semibold text-ac-on-accent"
          >
            Back to products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ac-page text-ac-text">
      <style>{`
        @page {
          size: ${selectedSize.widthMm}mm ${selectedSize.heightMm}mm;
          margin: 0;
        }

        .barcode-label {
          width: ${selectedSize.widthMm}mm;
          height: ${selectedSize.heightMm}mm;
        }

        @media print {
          html,
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          .no-print {
            display: none !important;
          }

          .print-area {
            display: block !important;
          }

          .barcode-label {
            break-after: page;
            page-break-after: always;
            box-shadow: none !important;
            margin: 0 !important;
          }

          .barcode-label:last-child {
            break-after: auto;
            page-break-after: auto;
          }
        }
      `}</style>

      <div className="no-print border-b border-ac-border bg-ac-panel px-4 py-5 shadow-2xl md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              aria-label="Back to product"
              className="rounded-xl border border-ac-border bg-ac-raised p-2 text-ac-text transition hover:bg-ac-page hover:text-ac-text"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold">Barcode Label</h1>
              <p className="mt-1 text-sm text-ac-muted">
                {product.name} · SKU {product.sku}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={ensureBarcode}
              disabled={generating || !canGenerateBarcode}
              className="inline-flex items-center gap-2 rounded-xl border border-ac-border bg-ac-raised px-4 py-2 text-sm font-semibold text-ac-text transition hover:bg-ac-page disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              {needsCompactBarcode ? "Generate Compact Barcode" : hasDistinctBarcode ? "Barcode Ready" : "Generate Barcode"}
            </button>
            <button
              onClick={handlePrint}
              disabled={generating || (Boolean(printError) && !needsCompactBarcode)}
              className="inline-flex items-center gap-2 rounded-xl bg-ac-action px-4 py-2 text-sm font-semibold text-ac-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              Print Label
            </button>
          </div>
        </div>
      </div>

      <main className="no-print mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_360px] md:px-8">
        <section className="min-w-0 rounded-3xl border border-ac-border bg-ac-panel p-3 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-2xl bg-[color:var(--autocity-accent-10)] p-3 text-ac-link">
              <Barcode className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-semibold">Preview</h2>
              <p className="text-sm text-ac-muted">
                Barcode value: <span className="font-mono text-ac-text">{barcodeValue || "Not generated"}</span>
              </p>
            </div>
          </div>

          <div className="flex min-h-[360px] items-center justify-center rounded-3xl bg-ac-raised p-3 sm:p-8">
            {barcodeData && !printError ? (
              <div className="origin-center sm:scale-[1.6] xl:scale-[2]">
                <PrintableLabel outletName={outletName} barcodeWidthMm={barcodeWidthMm} barcodeData={barcodeData} product={product} sellCode={sellCode} />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-ac-border p-6 text-center text-sm text-ac-muted">
                {needsCompactBarcode ? "Click Print Label to create a shorter barcode for this label size. The old barcode will remain searchable." : printError || "Generate a barcode to preview the label."}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-ac-border bg-ac-panel p-5">
            <h3 className="mb-4 font-semibold">Printer Setup</h3>
            <div className="space-y-3 text-sm text-ac-muted">
              <p className="flex gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-ac-positive" />
                Connect the barcode printer in Windows/macOS first.
              </p>
              <p className="flex gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-ac-positive" />
                Click Print Label and choose that printer in the browser print dialog.
              </p>
              <p className="flex gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-ac-positive" />
                Set paper size to match the label selected below. Print at 100% scale with margins, headers and footers turned off.
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-ac-border bg-ac-panel p-5">
            <label className="mb-2 block text-sm font-medium text-ac-text">
              Label Size
            </label>
            <select
              value={labelSize}
              onChange={(event) => setLabelSize(event.target.value as LabelSizeKey)}
              className="w-full rounded-xl border border-ac-border bg-ac-raised px-3 py-2 text-sm text-ac-text"
            >
              {Object.entries(LABEL_SIZES).map(([key, size]) => (
                <option key={key} value={key}>
                  {size.label}
                </option>
              ))}
            </select>

            <label className="mb-2 mt-4 block text-sm font-medium text-ac-text">
              Copies
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={labelCount}
              onChange={(event) => setLabelCount(Number(event.target.value) || 1)}
              className="w-full rounded-xl border border-ac-border bg-ac-raised px-3 py-2 text-sm text-ac-text"
            />
          </div>
        </aside>
      </main>

      <div className="print-area hidden">
        {barcodeData && !printError && labelCopies.map((_, index) => (
          <PrintableLabel
            key={index}
            outletName={outletName}
            barcodeData={barcodeData}
            barcodeWidthMm={barcodeWidthMm}
            product={product}
            sellCode={sellCode}
          />
        ))}
      </div>
    </div>
  );
}

function PrintableLabel({
  outletName,
  barcodeWidthMm,
  barcodeData,
  product,
  sellCode,
}: {
  outletName: string;
  barcodeData: BarcodeRenderData;
  barcodeWidthMm: number;
  product: Product;
  sellCode: string;
}) {
  const costCode = product.costPrice != null ? convertToStockCode(Number(product.costPrice)) : '';
  return (
    <div className="barcode-label grid grid-rows-[auto_minmax(8mm,1fr)_auto] gap-y-[0.5mm] bg-white px-[2mm] py-[1mm] text-black shadow-2xl">
      <div className="min-h-0">
        {outletName && <p className="truncate text-center text-[9px] font-bold leading-none" title={outletName}>{outletName}</p>}
        <p className="truncate text-center text-[8px] font-bold leading-none">
          {product.name}
        </p>
        <p className="truncate text-center text-[6px] leading-none">
          SKU: {product.sku}{product.color ? ` · ${product.color}` : ''}
        </p>
        <p className="truncate text-center text-[6px] leading-none">{[product.carMake, product.carModel, product.variant].filter(Boolean).join(' ')} {product.yearFrom ? `${product.yearFrom}–${product.yearTo || 'onwards'}` : ''}</p>
      </div>
      <div className="min-h-0 w-full flex justify-center">
        <BarcodeSvg data={barcodeData} widthMm={barcodeWidthMm} />
      </div>
      <div>
        <p className="text-center font-mono text-[8px] font-bold leading-none">
          {barcodeData.value}
        </p>
        {(costCode || sellCode) && (
          <p className="flex items-center justify-center gap-2 text-[7px] font-semibold leading-none">
            {costCode && <span className="font-mono text-[13px] font-bold leading-none">{costCode}</span>}
            {sellCode && <span>{sellCode} · <span lang="ar" dir="rtl">{new Intl.NumberFormat('ar-QA', { minimumFractionDigits: 2, maximumFractionDigits: 2, numberingSystem: 'arab' }).format(Number(product.sellingPrice))} ر.ق</span></span>}
          </p>
        )}
      </div>
    </div>
  );
}
