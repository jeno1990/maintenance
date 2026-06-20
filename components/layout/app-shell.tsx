import { OfflineBanner } from "./offline-banner";
import { BottomNav } from "./bottom-nav";
import { SideNav } from "./side-nav";

export function AppShell({
  children,
  title,
  action,
}: {
  children: React.ReactNode;
  title?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full bg-slate-50 md:min-h-screen">
      <SideNav />

      <div className="flex min-h-full flex-1 flex-col md:min-h-screen">
        <OfflineBanner />

        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3 md:px-8 md:py-4">
          <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-3 md:max-w-6xl">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 md:hidden">
                FrontlineOps
              </p>
              {title && (
                <h1 className="text-xl font-bold text-slate-900 md:text-2xl">
                  {title}
                </h1>
              )}
            </div>
            {action}
          </div>
        </header>

        <main className="mx-auto w-full max-w-lg flex-1 px-4 pb-24 pt-4 md:max-w-6xl md:px-8 md:pb-8 md:pt-6">
          {children}
        </main>

        <BottomNav />
      </div>
    </div>
  );
}
