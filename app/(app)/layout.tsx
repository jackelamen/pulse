import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/app-shell/sidebar-nav";
import { MobileTabBar } from "@/components/app-shell/mobile-tabbar";
import { KeyboardShortcuts } from "@/components/app-shell/keyboard-shortcuts";
import { ShortcutsOverlay } from "@/components/app-shell/shortcuts-overlay";
import { QuickAddOverlay } from "@/components/tasks/quick-add-overlay";
import { CommandPalette } from "@/components/app-shell/command-palette";
import { TaskDetail } from "@/components/tasks/task-detail";
import { TaskDeepLink } from "@/components/app-shell/task-deep-link";
import { PwaRuntime } from "@/components/app-shell/pwa-runtime";
import { SettingsRuntime } from "@/components/app-shell/settings-runtime";
import { PulseWorkBridge } from "@/components/app-shell/pulse-work-bridge";
import { displayNameForUser } from "@/lib/profile/display";
import { PulseMark } from "@/components/app-shell/pulse-mark";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser().catch((error) => {
    console.error("[pulse] app auth check failed", formatError(error));
    return { data: { user: null } };
  });

  if (!user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background p-6">
        <section className="pulse-pane w-full max-w-sm p-8 text-center">
          <PulseMark className="mx-auto h-11 w-11" />
          <h1 className="mt-5 pulse-title">Sign in to Pulse</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your session was not found on this server.</p>
          <a
            href="/login"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Go to login
          </a>
        </section>
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="hidden md:flex md:w-80 md:shrink-0">
        <SidebarNav email={user.email} name={displayNameForUser(user)} />
      </aside>
      <main className="pulse-mobile-scroll flex min-w-0 flex-1 flex-col pb-20 md:pb-0">{children}</main>
      <MobileTabBar />
      <KeyboardShortcuts />
      <ShortcutsOverlay />
      <QuickAddOverlay />
      <CommandPalette />
      <TaskDetail />
      <Suspense fallback={null}>
        <TaskDeepLink />
      </Suspense>
      <PwaRuntime />
      <SettingsRuntime />
      <PulseWorkBridge />
    </div>
  );
}

function formatError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      cause: error.cause,
    };
  }

  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}
