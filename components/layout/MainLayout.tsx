'use client';

import { CSSProperties, ReactNode, useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import { useActivityTracker } from '@/hooks/useActivityTracker';
import { useAIWorker } from '@/components/ai-worker/AIWorkerProvider';

interface MainLayoutProps {
  children:  ReactNode;
  user:      any;
  onLogout:  () => void;
}

export default function MainLayout({ children, user, onLogout }: MainLayoutProps) {
  useActivityTracker(true);
  const { setAuthenticated } = useAIWorker();
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('autocity.desktopSidebarCollapsed');
      setDesktopSidebarCollapsed(saved === 'true');
    } catch {
      setDesktopSidebarCollapsed(false);
    }
  }, []);

  const toggleDesktopSidebar = () => {
    setDesktopSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('autocity.desktopSidebarCollapsed', String(next));
      } catch {
        // Sidebar still toggles even if browser storage is unavailable.
      }
      return next;
    });
  };

  // Signal auth state up to the root-level provider
  useEffect(() => {
    setAuthenticated(!!user);
    return () => setAuthenticated(false);
  }, [user, setAuthenticated]);

  return (
    <div
      className="flex min-h-[100dvh] bg-ac-page text-ac-text"
      style={{
        '--autocity-desktop-sidebar-width': desktopSidebarCollapsed ? '5rem' : '18rem',
      } as CSSProperties}
      data-sidebar-collapsed={desktopSidebarCollapsed ? 'true' : 'false'}
    >
      <Sidebar
        user={user}
        onLogout={onLogout}
        desktopCollapsed={desktopSidebarCollapsed}
        onToggleDesktopCollapse={toggleDesktopSidebar}
      />
      <main
        data-autocity-main
        className="flex-1 min-w-0 ml-0 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 transition-[margin] duration-300 md:ml-[var(--autocity-desktop-sidebar-width)]"
      >
        {children}
      </main>
    </div>
  );
}
