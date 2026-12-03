import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";

/**
 * Frame of the logged-in part. Same expression as the front page (3 Dec 2026):
 * white ground, a white glass top bar with a soft shadow, and pages that carry
 * one soft colour shape behind their cards.
 */
const DashboardLayout = () => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-card">
        <AppSidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center border-b border-foreground/5 bg-white/90 px-4 shadow-bar backdrop-blur-xl">
            <SidebarTrigger className="rounded-full" />
          </header>
          {/* overflow-x-clip: the colour shapes may reach past the content without adding a scrollbar. */}
          <div className="flex-1 overflow-x-clip px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
