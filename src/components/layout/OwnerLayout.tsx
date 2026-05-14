import { Navbar } from './Navbar';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { OwnerSidebar } from '@/components/owner/OwnerSidebar';

export function OwnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <SidebarProvider>
        <div className="flex w-full min-h-[calc(100vh-4rem)]">
          <OwnerSidebar />
          <div className="flex-1 flex flex-col">
            <header className="h-12 flex items-center border-b px-4">
              <SidebarTrigger />
            </header>
            <main className="flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
      </SidebarProvider>
    </div>
  );
}
