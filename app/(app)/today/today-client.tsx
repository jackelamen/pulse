"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { QuickAdd } from "@/components/tasks/quick-add";
import { TaskList } from "@/components/tasks/task-list";
import { TaskRow } from "@/components/tasks/task-row";
import {
  useTodayTasks,
  useCompletedTodayTasks,
  useLeftoverTasks,
  useRescheduleLeftovers,
  useToggleComplete,
} from "@/lib/tasks/queries";
import { useLast7FocusSessions } from "@/lib/focus/queries";
import { useHabits, useTodayHabitLogs, useToggleHabitLog } from "@/lib/habits/queries";
import { useLists } from "@/lib/lists/queries";
import { isHabitDueOn } from "@/lib/habits/dates";
import { isSameDay } from "@/lib/date";
import { useUi } from "@/lib/ui/store";
import { cn, formatDateLong } from "@/lib/utils";
import type { Task } from "@/lib/tasks/types";
import type { Habit } from "@/lib/habits/types";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { tagColor } from "@/lib/lists/tag-colors";

type TodayHeaderState = {
  dateLabel: string;
  greeting: string;
};

export function TodayClient({ firstName }: { firstName: string | null }) {
  const today = useTodayTasks();
  const completedToday = useCompletedTodayTasks();
  const leftovers = useLeftoverTasks();
  const focusSessions = useLast7FocusSessions();
  const habits = useHabits();
  const habitLogs = useTodayHabitLogs();
  const lists = useLists();
  const reschedule = useRescheduleLeftovers();
  const [showDone, setShowDone] = useState(false);

  const { scheduled, anytime } = useMemo(() => groupToday(today.data ?? []), [today.data]);
  const priorityTasks = useMemo(
    () =>
      (today.data ?? [])
        .filter((task) => task.priority >= 2)
        .sort((a, b) => b.priority - a.priority || timeValue(a) - timeValue(b))
        .slice(0, 5),
    [today.data]
  );
  const priorityIds = useMemo(() => new Set(priorityTasks.map((task) => task.id)), [priorityTasks]);
  const flexibleTasks = useMemo(
    () => anytime.filter((task) => !priorityIds.has(task.id)),
    [anytime, priorityIds]
  );
  const done = useMemo(() => completedToday.data ?? [], [completedToday.data]);
  const dueHabits = (habits.data ?? []).filter((habit) => isHabitDueOn(habit, new Date()));
  const loggedHabitIds = useMemo(
    () => new Set((habitLogs.data ?? []).map((log) => log.habit_id)),
    [habitLogs.data]
  );
  const doneHabits = (habitLogs.data ?? []).map((log) => ({
    ...log,
    name: habits.data?.find((habit) => habit.id === log.habit_id)?.name ?? "Habit",
  }));
  const projects = useMemo(
    () =>
      new Map<string, ProjectMeta>(
        (lists.data ?? []).map((list) => [list.id, { name: list.name, color: list.color }])
      ),
    [lists.data]
  );
  const projectProgress = useMemo(
    () => buildProjectProgress([...(today.data ?? []), ...done], projects),
    [today.data, done, projects]
  );

  return (
    <div className="space-y-6">
      {(leftovers.data ?? []).length > 0 && (
        <LeftoverSection
          tasks={leftovers.data!}
          onBulk={(target) => reschedule.mutate({ tasks: leftovers.data!, target })}
          pending={reschedule.isPending}
        />
      )}

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <main className="space-y-5">
          <DashboardHero
            firstName={firstName}
            openCount={(today.data ?? []).length}
            scheduledCount={scheduled.length}
            priorityCount={priorityTasks.length}
            habitCount={dueHabits.length}
            habitsLogged={dueHabits.filter((habit) => loggedHabitIds.has(habit.id)).length}
            doneCount={done.length}
            completionPercent={completionPercent(today.data ?? [], done)}
          />

          <QuickAdd placeholder="Add task, time, duration, or tag" />

          <PriorityPanel tasks={priorityTasks} projects={projects} />
          <AnytimePanel tasks={flexibleTasks} doneCount={done.length} />

          {(done.length > 0 || doneHabits.length > 0) && (
            <section>
              <button
                type="button"
                onClick={() => setShowDone((v) => !v)}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted/50"
              >
                <span>
                  Done today · {plural(done.length, "task")}
                  {doneHabits.length > 0 && ` · ${plural(doneHabits.length, "habit")}`}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showDone ? "rotate-180" : ""}`}
                />
              </button>
              {showDone && (
                <div className="mt-1 space-y-3">
                  {done.length > 0 && (
                    <ul className="space-y-0.5">
                      {done.map((t) => (
                        <TaskRow key={t.id} task={t} dense />
                      ))}
                    </ul>
                  )}
                  {doneHabits.length > 0 && (
                    <ul className="space-y-1 px-2">
                      {doneHabits.map((habit) => (
                        <li
                          key={habit.id}
                          className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm"
                        >
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          <span className="flex-1 truncate">{habit.name}</span>
                          <span className="text-xs text-muted-foreground">Habit</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          )}
        </main>

        <TodayRail
          tasks={scheduled}
          habits={dueHabits}
          loggedHabitIds={loggedHabitIds}
          sessions={focusSessions.data ?? []}
          projectProgress={projectProgress}
        />
      </section>
    </div>
  );
}

function DashboardHero({
  firstName,
  openCount,
  scheduledCount,
  priorityCount,
  habitCount,
  habitsLogged,
  doneCount,
  completionPercent,
}: {
  firstName: string | null;
  openCount: number;
  scheduledCount: number;
  priorityCount: number;
  habitCount: number;
  habitsLogged: number;
  doneCount: number;
  completionPercent: number;
}) {
  const [header, setHeader] = useState<TodayHeaderState>({
    dateLabel: "",
    greeting: "Today",
  });

  useEffect(() => {
    const now = new Date();
    setHeader({
      dateLabel: formatDateLong(now),
      greeting: greetingFor(now),
    });
  }, []);

  const greeting = `${header.greeting}${
    firstName && header.greeting !== "Today" ? `, ${firstName}` : ""
  }`;
  // Each figure carries its own qualifier. The habits tile used to show the
  // task completion rate, and two tiles carried filler ("focus", "today").
  const items: Array<{ label: string; value: number; meta?: string }> = [
    { label: "Open", value: openCount, meta: `${scheduledCount} timed` },
    { label: "Priority", value: priorityCount },
    { label: "Habits", value: habitCount, meta: habitCount > 0 ? `${habitsLogged} logged` : undefined },
    { label: "Done", value: doneCount, meta: doneCount > 0 ? `${completionPercent}% of today` : undefined },
  ];

  return (
    <section
      className="overflow-hidden rounded-2xl border border-white/10 px-4 py-4 text-white shadow-[0_16px_42px_rgba(3,10,25,0.16)] md:px-6 md:py-5"
      style={{ background: "var(--pulse-hero)" }}
    >
      <div className="flex flex-col gap-3">
        <div className="min-w-0">
          <p className="pulse-on-dark-muted font-mono text-[11px] uppercase tracking-[0.18em]">
            {header.dateLabel}
          </p>
          <h1 className="mt-1 truncate font-display text-2xl font-semibold leading-none tracking-tight text-white md:text-3xl xl:text-2xl">
            {greeting}
          </h1>
          <p className="pulse-on-dark-muted mt-1.5 hidden max-w-2xl text-xs leading-5 sm:block">
            {openCount === 0
              ? "Nothing scheduled. Add a task below or take the day."
              : `${priorityCount > 0 ? `${priorityCount} marked priority` : "Nothing marked priority"} · ${scheduledCount} at a set time.`}
          </p>
        </div>

        {/* Figures sit on the hero directly, divided by hairlines: the numbers
            are the content, so they get no tile, icon or inner shadow. */}
        <dl className="grid grid-cols-4 divide-x divide-white/10 border-t border-white/10 pt-3">
          {items.map(({ label, value, meta }) => (
            <div key={label} className="min-w-0 px-2 first:pl-0 sm:px-4">
              <dt className="pulse-on-dark-muted truncate text-[11px] font-medium leading-tight">
                {label}
              </dt>
              <dd className="mt-1 flex min-w-0 items-baseline gap-1.5">
                <span className="pulse-figure font-display text-2xl font-semibold leading-none text-white md:text-3xl">
                  {value}
                </span>
                {meta && (
                  <span className="pulse-on-dark-muted hidden truncate text-[11px] leading-tight sm:inline">
                    {meta}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function greetingFor(d: Date) {
  const h = d.getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function PriorityPanel({
  tasks,
  projects,
}: {
  tasks: Task[];
  projects: Map<string, ProjectMeta>;
}) {
  const toggle = useToggleComplete();
  const openTask = useUi((s) => s.openTask);

  return (
    <section className="pulse-pane overflow-hidden">
      <div className="border-b border-border px-4 py-3.5 md:px-7 md:py-4">
        <SectionHeader className="mb-0 px-0">Priority queue</SectionHeader>
      </div>
      {tasks.length === 0 ? (
        <p className="m-5 rounded-xl bg-muted/40 px-4 py-5 text-sm font-medium text-muted-foreground">
          No priority tasks in today’s plan.
        </p>
      ) : (
        <div>
          <div className="hidden grid-cols-[minmax(0,1.7fr)_0.75fr_0.9fr_0.7fr] gap-4 border-b border-border bg-muted/40 px-7 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:grid">
            <span>Title</span>
            <span>Priority</span>
            <span>Project</span>
            <span>Due</span>
          </div>
          <ul className="divide-y divide-border">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="px-4 py-3 md:grid md:grid-cols-[minmax(0,1.7fr)_0.75fr_0.9fr_0.7fr] md:items-center md:gap-4 md:px-7 md:py-4"
            >
              <div className="flex min-w-0 items-start gap-3">
                <Checkbox
                  checked={!!task.completed_at}
                  onCheckedChange={() => toggle.mutate(task)}
                  priority={task.priority}
                  aria-label={`Complete ${task.title}`}
                />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => openTask(task.id)}
                    className="block text-left text-sm font-semibold leading-snug text-foreground hover:underline"
                  >
                    {task.title}
                  </button>
                  {/* Phone: priority, project, time and tags share one meta
                      line under the title instead of stacking as four rows. */}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground md:hidden">
                    <span className={priorityBadgeClass(task.priority, true)}>{priorityWord(task.priority)}</span>
                    {task.list_id && projects.get(task.list_id) && (
                      <ProjectCell project={projects.get(task.list_id)} compact />
                    )}
                    {(task.start_at || task.due_at) && (
                      <span className="pulse-figure">{formatCompactDue(task)}</span>
                    )}
                    <TagLinks tags={task.tags} />
                  </div>
                  <div className="mt-1 hidden flex-wrap gap-1.5 md:flex">
                    <TagLinks tags={task.tags} />
                  </div>
                </div>
              </div>
              <div className="hidden md:block">
                <span className={priorityBadgeClass(task.priority)}>{priorityWord(task.priority)}</span>
              </div>
              <div className="hidden md:block">
                <ProjectCell project={task.list_id ? projects.get(task.list_id) : undefined} />
              </div>
              <div className="hidden text-sm font-medium text-muted-foreground md:block">
                {task.start_at || task.due_at ? formatCompactDue(task) : "Today"}
              </div>
            </li>
          ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function AnytimePanel({ tasks, doneCount }: { tasks: Task[]; doneCount: number }) {
  return (
    <section className="pulse-pane p-5">
      <SectionHeader>Flexible today</SectionHeader>
      <TaskList
        tasks={tasks}
        sortable
        emptyMessage={
          doneCount === 0 ? (
            <span>
              Nothing flexible yet. Press <span className="pulse-kbd">N</span> or use quick capture.
            </span>
          ) : (
            <span>No flexible tasks left for today.</span>
          )
        }
      />
    </section>
  );
}

function TodayRail({
  tasks,
  habits,
  loggedHabitIds,
  sessions,
  projectProgress,
}: {
  tasks: Task[];
  habits: Habit[];
  loggedHabitIds: Set<string>;
  sessions: Array<{ started_at: string; actual_minutes: number | null; planned_minutes: number }>;
  projectProgress: Array<{ id: string; name: string; percent: number; color: string }>;
}) {
  return (
    // One dark surface per screen. The rail used to share the hero's gradient,
    // so the page opened on two competing hooks; it now reads as supporting
    // detail beside the main column.
    <aside className="pulse-pane overflow-hidden xl:sticky xl:top-6">
      <div className="space-y-6 p-5">
        <ScheduleTimeline tasks={tasks} />
        <HabitPanel habits={habits} loggedHabitIds={loggedHabitIds} />
        <ProjectProgressPanel projects={projectProgress} />
      </div>
      <FocusDock sessions={sessions} />
    </aside>
  );
}

function ScheduleTimeline({ tasks }: { tasks: Task[] }) {
  const openTask = useUi((s) => s.openTask);
  const toggle = useToggleComplete();
  const nextId = useNextTaskId(tasks);

  return (
    <section>
      <SectionHeader>Schedule</SectionHeader>
      {tasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing at a set time today.</p>
      ) : (
        <ol className="relative space-y-4 before:absolute before:left-[5px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-border">
          {tasks.map((task) => {
            // The accent dot marks the task that is on now or next; everything
            // else stays neutral so the one marker means something.
            const isNext = task.id === nextId;
            return (
              <li key={task.id} className="relative pl-7">
                <span
                  className={`absolute left-0 top-1 h-[11px] w-[11px] rounded-full border-2 ${
                    isNext ? "border-primary bg-primary" : "border-border bg-card"
                  }`}
                />
                <div
                  className={`pulse-figure text-xs font-medium ${
                    isNext ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {formatTaskRange(task)}
                </div>
                <div className="mt-1.5 flex items-start gap-3">
                  <Checkbox
                    checked={!!task.completed_at}
                    onCheckedChange={() => toggle.mutate(task)}
                    priority={task.priority}
                    aria-label={task.completed_at ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                  />
                  <button
                    type="button"
                    onClick={() => openTask(task.id)}
                    className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground hover:underline"
                    aria-label={`Edit ${task.title}`}
                  >
                    {task.title}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** The first timed task that has not finished yet. Computed after mount so the
 *  server render and the first client render agree. */
function useNextTaskId(tasks: Task[]) {
  const [nextId, setNextId] = useState<string | null>(null);
  useEffect(() => {
    const now = Date.now();
    const next = tasks.find((task) => {
      if (task.completed_at || !task.start_at) return false;
      const end = new Date(task.start_at).getTime() + (task.duration_minutes ?? 0) * 60000;
      return end >= now;
    });
    setNextId(next?.id ?? null);
  }, [tasks]);
  return nextId;
}

function HabitPanel({
  habits,
  loggedHabitIds,
}: {
  habits: Habit[];
  loggedHabitIds: Set<string>;
}) {
  const toggle = useToggleHabitLog();
  const router = useRouter();

  return (
    <section className="border-t border-border pt-5">
      <SectionHeader>Habits due today</SectionHeader>
      {habits.length === 0 ? (
        <p className="text-sm text-muted-foreground">No habits due today.</p>
      ) : (
        <ul className="space-y-1">
          {habits.map((habit) => {
            const done = loggedHabitIds.has(habit.id);
            const color = habit.color || "#10b981";
            return (
              <li key={habit.id} className="pulse-row px-1">
                <button
                  type="button"
                  onClick={() => toggle.mutate({ habitId: habit.id })}
                  disabled={toggle.isPending}
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2"
                  style={{
                    borderColor: color,
                    backgroundColor: done ? color : "transparent",
                  }}
                  aria-label={done ? `Unlog ${habit.name}` : `Log ${habit.name}`}
                >
                  {done && <Check className="h-3 w-3 text-white" />}
                </button>
                <button
                  type="button"
                  onClick={() => router.push(`/habits?habit=${encodeURIComponent(habit.id)}`)}
                  className="min-w-0 flex-1 text-left"
                  aria-label={`Edit ${habit.name}`}
                >
                  <span
                    className={`block truncate text-sm font-medium ${
                      done ? "text-muted-foreground line-through" : "text-foreground"
                    }`}
                  >
                    {habit.name}
                  </span>
                </button>
                <span className="text-xs capitalize text-muted-foreground">{habit.cadence}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function ProjectProgressPanel({
  projects,
}: {
  projects: Array<{ id: string; name: string; percent: number; color: string }>;
}) {
  if (projects.length === 0) return null;

  return (
    <section className="border-t border-border pt-5">
      <SectionHeader>Project progress</SectionHeader>
      <div className="space-y-4">
        {projects.map((project) => (
          <div key={project.id}>
            <div className="mb-1.5 flex items-center gap-3 text-sm">
              <span className="truncate font-medium text-foreground">{project.name}</span>
              <span className="pulse-figure ml-auto text-xs text-muted-foreground">
                {project.percent}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${project.percent}%`, backgroundColor: project.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function FocusDock({
  sessions,
}: {
  sessions: Array<{ started_at: string; actual_minutes: number | null; planned_minutes: number }>;
}) {
  const today = new Date();
  const todayMinutes = sessions
    .filter((s) => isSameDay(new Date(s.started_at), today))
    .reduce((sum, s) => sum + (s.actual_minutes ?? s.planned_minutes), 0);
  const weekMinutes = sessions.reduce((sum, s) => sum + (s.actual_minutes ?? s.planned_minutes), 0);

  return (
    <Link
      href="/focus"
      className="flex items-center gap-3 border-t border-border bg-muted/40 px-5 py-3.5 text-sm transition-colors hover:bg-muted/70"
    >
      <Timer className="h-4 w-4 text-muted-foreground" />
      <span className="font-medium text-foreground">
        <span className="pulse-figure">{todayMinutes}</span> min focused today
      </span>
      <span className="pulse-figure ml-auto text-xs text-muted-foreground">
        {weekMinutes} min this week
      </span>
    </Link>
  );
}

function TagLinks({ tags }: { tags: string[] | null }) {
  if (!tags || tags.length === 0) return null;
  return (
    <>
      {tags.map((name) => (
        <Link
          key={name}
          href={`/tags/${encodeURIComponent(name)}`}
          onClick={(e) => e.stopPropagation()}
          className="text-xs font-medium hover:underline"
          style={{ color: tagColor(name) }}
        >
          #{name}
        </Link>
      ))}
    </>
  );
}

function ProjectCell({ project, compact = false }: { project?: ProjectMeta; compact?: boolean }) {
  if (!project) return <div className="text-sm text-muted-foreground">No project</div>;
  return (
    <div
      className={
        compact
          ? "flex min-w-0 items-center gap-1.5"
          : "flex items-center gap-2 text-sm font-medium text-muted-foreground"
      }
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: project.color ?? "hsl(var(--muted-foreground))" }}
      />
      <span className="truncate">{project.name}</span>
    </div>
  );
}

function SectionHeader({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <h2 className={cn("pulse-section-label mb-3 text-[12px] text-foreground/70", className)}>{children}</h2>;
}

function LeftoverSection({
  tasks,
  onBulk,
  pending,
}: {
  tasks: Task[];
  onBulk: (target: "today" | "tomorrow" | "inbox") => void;
  pending: boolean;
}) {
  return (
    <section className="rounded-xl border border-amber-300/50 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          Overdue · {tasks.length}
        </div>
        {/* One verb, three destinations: short labels keep all three on one
            line on a phone instead of wrapping the last button alone. */}
        <div className="flex w-full items-center gap-1.5 sm:ml-auto sm:w-auto">
          <span className="mr-1 text-xs text-muted-foreground">Move all to</span>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => onBulk("today")}>
            Today
          </Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => onBulk("tomorrow")}>
            Tomorrow
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => onBulk("inbox")}>
            Inbox
          </Button>
        </div>
      </div>
      <TaskList tasks={tasks} dense />
    </section>
  );
}

function completionPercent(openTasks: Task[], doneTasks: Task[]) {
  const total = openTasks.length + doneTasks.length;
  if (total === 0) return 0;
  return Math.round((doneTasks.length / total) * 100);
}

type ProjectMeta = { name: string; color: string | null };

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function buildProjectProgress(tasks: Task[], projects: Map<string, ProjectMeta>) {
  const groups = new Map<string, { id: string; name: string; color: string | null; total: number; done: number }>();

  for (const task of tasks) {
    if (!task.list_id) continue;
    const current = groups.get(task.list_id) ?? {
      id: task.list_id,
      name: projects.get(task.list_id)?.name ?? "Project",
      color: projects.get(task.list_id)?.color ?? null,
      total: 0,
      done: 0,
    };
    current.total += 1;
    if (task.completed_at) current.done += 1;
    groups.set(task.list_id, current);
  }

  return Array.from(groups.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 3)
    .map((project) => ({
      id: project.id,
      name: project.name,
      percent: project.total === 0 ? 0 : Math.round((project.done / project.total) * 100),
      color: project.color ?? "hsl(var(--primary))",
    }));
}

function priorityWord(priority: Task["priority"]) {
  if (priority >= 3) return "High";
  if (priority === 2) return "Medium";
  if (priority === 1) return "Low";
  return "None";
}

function priorityBadgeClass(priority: Task["priority"], compact = false) {
  const base = compact
    ? "inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
    : "inline-flex rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-wider";
  if (priority >= 3) return `${base} bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200`;
  if (priority === 2) return `${base} bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200`;
  return `${base} bg-muted text-muted-foreground`;
}

function formatCompactDue(task: Task) {
  const iso = task.start_at ?? task.due_at;
  if (!iso) return "Today";
  const date = new Date(iso);
  if (task.start_at && task.duration_minutes) {
    return `${formatShortTime(date)} · ${task.duration_minutes}m`;
  }
  return task.all_day ? "Today" : formatShortTime(date);
}

function formatTaskRange(task: Task) {
  if (!task.start_at) return "Anytime";
  const start = new Date(task.start_at);
  if (!task.duration_minutes) return formatShortTime(start);
  const end = new Date(start.getTime() + task.duration_minutes * 60000);
  return `${formatShortTime(start)} – ${formatShortTime(end)}`;
}

function formatShortTime(date: Date) {
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

/* ------------------------------------------------------------------ */
/* Grouping                                                            */
/* ------------------------------------------------------------------ */

function groupToday(tasks: Task[]) {
  const scheduled: Task[] = [];
  const anytime: Task[] = [];

  for (const t of tasks) {
    if (t.start_at) scheduled.push(t);
    else anytime.push(t);
  }

  scheduled.sort((a, b) => timeValue(a) - timeValue(b));
  anytime.sort((a, b) => b.priority - a.priority || timeValue(a) - timeValue(b));

  return { scheduled, anytime };
}

function timeValue(task: Task) {
  return task.start_at ? new Date(task.start_at).getTime() : Number.MAX_SAFE_INTEGER;
}
