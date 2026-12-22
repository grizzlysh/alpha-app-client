import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import type { JSX } from "react";
import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { useLanguage } from "@/hooks/useLanguage";
import { usePatientCare } from "@/hooks/usePatientCare";
import { useMutationQueue } from "@/hooks/useMutationQueue";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { OfflineBanner } from "@/components/shared/OfflineBanner";
import { SyncConflictPanel } from "@/components/shared/SyncConflictPanel";
import { NAV_GROUPS } from "@/configs/navigation";
import { setMobileSidebarOpen } from "@/store/uiSlice";
import type { Translations } from "@/configs/i18n";
import type { RootState, AppDispatch } from "@/store";

function resolvePageTitle(pathname: string, t: Translations, isClinic: boolean): string {
  for (const group of NAV_GROUPS) {
    const match = group.items.find((item) =>
      item.end ? pathname === item.path : pathname.startsWith(item.path)
    );
    if (match) return t[match.labelKeyWithoutClinic && !isClinic ? match.labelKeyWithoutClinic : match.labelKey];
  }
  return t.navDashboard;
}

export function DashboardLayout(): JSX.Element {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const mobileSidebarOpen = useSelector(
    (state: RootState) => state.ui.mobileSidebarOpen
  );
  const { failedMutations, retryMutation, retryAllMutations, discardMutation } =
    useMutationQueue();

  const isClinic = usePatientCare().atLeast("CLINIC");
  const pageTitle = resolvePageTitle(pathname, t, isClinic);

  useEffect(() => {
    document.title = `${pageTitle} — ${t.appName}`;
  }, [pageTitle, t.appName]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <OfflineBanner />
      <SyncConflictPanel
        failedMutations={failedMutations}
        onRetry={retryMutation}
        onRetryAll={retryAllMutations}
        onDiscard={discardMutation}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Backdrop — closes sidebar when tapped on mobile */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm md:hidden"
            onClick={() => dispatch(setMobileSidebarOpen(false))}
          />
        )}

        <Sidebar />

        <div className="flex flex-1 flex-col overflow-y-auto">
          <DashboardHeader pageTitle={pageTitle} />

          <main className="flex-1 p-4 md:p-6">
            {/* Pages are code-split; keep the shell visible while one loads. */}
            <Suspense
              fallback={
                <div className="flex h-64 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}
