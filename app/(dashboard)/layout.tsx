"use client";

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Header } from "@/components/header";
import { WorkflowProvider } from "@/lib/context/workflow-context";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WorkflowProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <Header />
          <div className="flex-1 space-y-4 p-8 pt-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </WorkflowProvider>
  );
}
