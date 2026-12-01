'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity, BarChart3, Calendar, ChevronLeft, DollarSign, Package,
  Scale, ShoppingCart, TrendingUp, Truck, Users,
} from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';

const reports = [
  { slug: 'profit-loss', name: 'Profit & Loss', description: 'Income statement with revenue and expenses', icon: TrendingUp },
  { slug: 'balance-sheet', name: 'Balance Sheet', description: 'Assets, liabilities, and equity statement', icon: Scale },
  { slug: 'sales', name: 'Sales Report', description: 'Detailed sales analysis by product and customer', icon: DollarSign },
  { slug: 'purchases', name: 'Purchase Report', description: 'Purchase analysis by supplier and category', icon: ShoppingCart },
  { slug: 'stock', name: 'Stock Report', description: 'Inventory valuation and stock alerts', icon: Package },
  { slug: 'customer-ledger', name: 'Customer Ledger', description: 'Customer account statements and balances', icon: Users },
  { slug: 'supplier-ledger', name: 'Supplier Ledger', description: 'Supplier statements, payments, and payable balances', icon: Truck },
  { slug: 'daybook', name: 'Daybook', description: 'Daily transaction summary', icon: Calendar },
  { slug: 'cashflow', name: 'Cash Flow', description: 'Operating, investing, and financing activities', icon: Activity },
];

export default function ReportsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (response) => {
        if (response.ok) setUser((await response.json()).user);
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/autocityPro/login';
  };

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <div className="min-h-screen bg-ac-page text-ac-text">
        <header className="flex items-center gap-3 border-b border-ac-border bg-ac-panel bg-gradient-to-r from-ac-panel via-ac-panel to-[color:var(--autocity-accent-10)] px-4 py-5 md:px-8 md:py-8">
          <button type="button" onClick={() => router.back()} aria-label="Go back" className="rounded-lg bg-ac-raised p-2 md:hidden">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <BarChart3 aria-hidden="true" className="hidden h-7 w-7 text-ac-link md:block" />
          <h1 className="text-xl font-bold md:text-3xl">Financial Reports</h1>
        </header>
        <nav aria-label="Financial reports" className="grid gap-3 p-4 sm:grid-cols-2 md:gap-4 md:p-8 xl:grid-cols-3">
          {reports.map(({ slug, name, description, icon: Icon }) => (
            <Link
              key={slug}
              href={`/autocityPro/reports/${slug}`}
              className="group flex items-start gap-4 rounded-xl border border-ac-border bg-ac-panel p-4 transition-colors hover:border-ac-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-link md:p-5"
            >
              <span className="rounded-lg bg-ac-raised p-2.5 text-ac-link">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-semibold group-hover:text-ac-link">{name}</span>
                <span className="mt-1 block text-sm text-ac-muted">{description}</span>
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </MainLayout>
  );
}
