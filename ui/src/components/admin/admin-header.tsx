import { SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationBell } from "../global/NotificationBell";

export function AdminHeader() {
  return (
    <header className="z-50 sticky top-0 left-0 flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
      <div className="flex items-center gap-4 w-full">
        <SidebarTrigger />
        <div className="ml-auto">
          <NotificationBell />
        </div>
      </div>
    </header>
  );
}
