"use client";
import { useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  GripVertical,
  LayoutGrid,
  ListTodo,
  Package,
  Plus,
  RotateCcw,
  ScanLine,
  ShoppingBag,
  SlidersHorizontal,
  UsersRound,
  X,
} from "lucide-react";
import {
  addDays,
  dateKey,
  defaultWidgets,
  department,
  employee,
  fmt,
  overdue,
  time,
  todayShifts,
  type Widget,
} from "./domain";
import { useDemo } from "./context";
import { Action, Badge, Panel, Select, deptOptions, option } from "./ui";

const metrics = {
  employees: ["Total employees", UsersRound, "/employees", "", "Team members"],
  scheduled: [
    "Scheduled today",
    CalendarDays,
    "/schedule",
    "Today",
    "Employees on shift",
  ],
  open: [
    "Open shifts",
    CalendarClock,
    "/schedule",
    "Open",
    "Require assignment",
  ],
  coverage: [
    "Shift coverage",
    ScanLine,
    "/schedule",
    "Today",
    "Assigned shift slots",
  ],
  due: ["Tasks due today", ListTodo, "/tasks", "Due today", "Unfinished tasks"],
  overdue: ["Overdue tasks", Clock3, "/tasks", "Overdue", "Require attention"],
  completed: [
    "Completed tasks",
    CheckCircle2,
    "/tasks",
    "Done",
    "Tasks signed off",
  ],
  low: [
    "Low-stock alerts",
    Package,
    "/inventory",
    "Alerts",
    "Open stock alerts",
  ],
  approvals: [
    "Pending approvals",
    ShoppingBag,
    "/purchasing",
    "Submitted",
    "Awaiting a decision",
  ],
  orders: [
    "Outstanding orders",
    ShoppingBag,
    "/purchasing",
    "Orders",
    "Orders awaiting stock",
  ],
  exceptions: [
    "Operational exceptions",
    Activity,
    "/reports",
    "Exceptions",
    "Overdue, open or low stock",
  ],
} as const;
const panelNames: Record<string, string> = {
  schedule: "Team & Shift Hub",
  tasks: "Task overview",
  checklists: "Daily checklists",
  activity: "Recent activity",
  workload: "Department workload",
};
const names: Record<string, string> = {
  ...Object.fromEntries(Object.entries(metrics).map(([k, m]) => [k, m[0]])),
  ...panelNames,
};
const colors = ["lavender", "pink", "peach", "green"];
export const initials = (name: string) =>
  name
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");
export function Dashboard() {
  const { s, send, go, notify } = useDemo();
  const [dept, setDept] = useState("");
  const [period, setPeriod] = useState("Today");
  const [editing, setEditing] = useState(false);
  const [add, setAdd] = useState("");
  const [offset, setOffset] = useState(0);
  const [drag, setDrag] = useState("");
  const day = dateKey(s.clock);
  const dayAt = addDays(day, offset);
  const inDept = (x: { department: string }) => !dept || x.department === dept;
  const shifts = (
    period === "Today"
      ? todayShifts(s)
      : s.shifts.filter(
          (x) =>
            !x.cancelled &&
            dateKey(x.start) >= day &&
            dateKey(x.start) <= addDays(day, 6),
        )
  ).filter(inDept);
  const assigned = shifts.filter((x) => x.employee);
  const tasks = s.tasks.filter(inDept);
  const due = tasks.filter(
    (t) =>
      t.status !== "Done" &&
      dateKey(t.due) >= day &&
      dateKey(t.due) <= addDays(day, period === "Today" ? 0 : 6),
  );
  const scheduled = new Set(assigned.map((x) => x.employee)).size;
  const open = shifts.length - assigned.length;
  const low = s.alerts.filter((a) => !a.closed).length;
  const runs = s.runs
    .filter(inDept)
    .filter(
      (r) =>
        r.date >= day && r.date <= addDays(day, period === "Today" ? 0 : 6),
    );
  const counts: Record<string, number | string> = {
    employees: s.employees.filter(inDept).filter((e) => e.status === "Active")
      .length,
    scheduled,
    open,
    coverage:
      (shifts.length
        ? Math.round((assigned.length / shifts.length) * 100)
        : 0) + "%",
    due: due.length,
    overdue: tasks.filter((t) => overdue(s, t)).length,
    completed: tasks.filter((t) => t.status === "Done").length,
    low,
    approvals: s.purchases.filter((p) => p.status === "Submitted").length,
    orders: s.purchases.filter((p) =>
      ["Ordered", "Part received"].includes(p.status),
    ).length,
    exceptions: open + low + tasks.filter((t) => overdue(s, t)).length,
  };
  const update = (widgets: Widget[]) =>
    send({ type: "widgets", widgets }, "Dashboard layout saved");
  function reorder(source: string, target: string) {
    const list = [...s.widgets];
    const from = list.findIndex((w) => w.id === source);
    const to = list.findIndex((w) => w.id === target);
    if (from < 0 || to < 0 || from === to) return;
    const [widget] = list.splice(from, 1);
    list.splice(to, 0, widget);
    update(list);
  }
  const weekStart = addDays(
    dayAt,
    -((new Date(dayAt + "T12:00Z").getUTCDay() + 6) % 7),
  );
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const selectedShifts = todayShifts(s, dayAt)
    .filter(inDept)
    .filter((x) => x.employee)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 4);
  function content(id: string) {
    if (id in metrics) {
      const [label, Icon, url, f, caption] =
        metrics[id as keyof typeof metrics];
      return (
        <button
          className="metric"
          onClick={() =>
            go(
              url,
              [id === "due" && period !== "Today" ? "Due this week" : f, dept]
                .filter(Boolean)
                .join("|"),
            )
          }
        >
          <div className="metric-top">
            <span
              className={
                "metric-icon " + colors[Object.keys(metrics).indexOf(id) % 4]
              }
            >
              <Icon size={20} />
            </span>
            <ArrowUpRight size={17} className="metric-arrow" />
          </div>
          <div className="metric-label">
            {period !== "Today" && id === "scheduled"
              ? "Scheduled this week"
              : period !== "Today" && id === "due"
                ? "Tasks due this week"
                : label}
          </div>
          <div className="metric-value">{counts[id]}</div>
          <span className="metric-caption">
            <i /> {caption}
          </span>
        </button>
      );
    }
    if (id === "schedule")
      return (
        <Panel
          title="Team & Shift Hub"
          subtitle="A snapshot of your roster"
          className="shift-panel"
          action={
            <Action onClick={() => go("/schedule")} variant="subtle">
              View schedule <ArrowUpRight size={15} />
            </Action>
          }
        >
          <div className="week-header">
            <strong>
              <CalendarDays size={15} />
              {fmt(days[0], { day: "numeric", month: "short" })} –{" "}
              {fmt(days[6], {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </strong>
            <div className="actions">
              <button
                className="icon-button"
                aria-label="Previous week"
                onClick={() => setOffset(offset - 7)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="icon-button"
                aria-label="Next week"
                onClick={() => setOffset(offset + 7)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div className="week-strip">
            {days.map((d) => (
              <button
                key={d}
                aria-pressed={d === dayAt}
                onClick={() =>
                  setOffset(
                    Math.round((Date.parse(d) - Date.parse(day)) / 86400000),
                  )
                }
              >
                <span>{fmt(d, { weekday: "short" })}</span>
                <strong>{fmt(d, { day: "numeric" })}</strong>
                <i />
              </button>
            ))}
          </div>
          <div className="shift-sub">
            <strong>
              {dayAt === day
                ? "Today's shifts"
                : fmt(dayAt, {
                    weekday: "long",
                    day: "numeric",
                    month: "short",
                  })}
            </strong>
            <span>
              {
                todayShifts(s, dayAt)
                  .filter(inDept)
                  .filter((x) => x.employee).length
              }{" "}
              assigned slots
            </span>
          </div>
          <div className="mini-shifts">
            {selectedShifts.map((sh, i) => (
              <button
                className="mini-row"
                key={sh.id}
                onClick={() => go("/schedule", sh.id)}
              >
                <span className={"avatar " + colors[i % 4]}>
                  {initials(employee(s, sh.employee))}
                </span>
                <span>
                  <b>{employee(s, sh.employee)}</b>
                  <small>{department(s, sh.department)}</small>
                </span>
                <Badge
                  tone={
                    sh.type === "Night"
                      ? "plum"
                      : sh.type === "Evening"
                        ? "pink"
                        : "green"
                  }
                >
                  {sh.type} shift
                </Badge>
                <span className="shift-time">
                  {time(sh.start)} – {time(sh.end)}
                </span>
              </button>
            ))}
            {!selectedShifts.length && (
              <p className="empty">No assigned shifts for this day.</p>
            )}
          </div>
        </Panel>
      );
    if (id === "tasks")
      return (
        <Panel
          title="Task overview"
          subtitle="What needs attention"
          action={
            <span className="panel-icon">
              <ClipboardCheck size={18} />
            </span>
          }
        >
          <div className="task-summary">
            {[
              [
                "Due " + (period === "Today" ? "today" : "this week"),
                due.length,
                "lavender",
                CalendarClock,
                period === "Today" ? "Due today" : "Due this week",
              ],
              ["Overdue", counts.overdue, "peach", Clock3, "Overdue"],
              ["Completed", counts.completed, "green", CheckCircle2, "Done"],
            ].map(([label, count, color, Icon, f]) => {
              const Symbol = Icon as typeof Clock3;
              return (
                <button
                  key={String(label)}
                  className="summary-row"
                  onClick={() =>
                    go("/tasks", String(f) + (dept ? "|" + dept : ""))
                  }
                >
                  <span className={"metric-icon " + color}>
                    <Symbol size={17} />
                  </span>
                  <strong>{String(label)}</strong>
                  <b>{String(count)}</b>
                  <ChevronRight size={15} />
                </button>
              );
            })}
          </div>
          <Action onClick={() => go("/tasks")} variant="outline-full">
            Open task board <ArrowRight size={16} />
          </Action>
        </Panel>
      );
    if (id === "checklists") {
      const completed = runs.filter((r) => r.submitted).length;
      return (
        <Panel
          title="Daily checklists"
          subtitle="Keep essential routines on track"
          action={
            <span className="panel-icon">
              <ClipboardCheck size={18} />
            </span>
          }
        >
          <div className="check-summary">
            <strong>
              {completed} <small>/ {runs.length} submitted</small>
            </strong>
            <progress value={completed} max={runs.length || 1} />
            <Action
              onClick={() => go("/checklists", dept)}
              variant="outline-full"
            >
              View checklists <ArrowRight size={16} />
            </Action>
          </div>
        </Panel>
      );
    }
    if (id === "activity")
      return (
        <Panel
          title="Recent activity"
          subtitle="Latest operational updates"
          action={
            <Action onClick={() => go("/reports", "Audit")} variant="subtle">
              Audit trail <ArrowUpRight size={15} />
            </Action>
          }
        >
          <div className="activity-list">
            {s.events.slice(0, 4).map((e) => (
              <button
                key={e.id}
                onClick={() => go("/reports", "Audit|" + e.id)}
              >
                <span className="metric-icon lavender">
                  <Activity size={16} />
                </span>
                <span>
                  <b>{e.action}</b>
                  <small>
                    {e.actor} · {e.details}
                  </small>
                </span>
                <span>{fmt(e.date, { day: "numeric", month: "short" })}</span>
              </button>
            ))}
          </div>
        </Panel>
      );
    if (id === "workload")
      return (
        <Panel
          title="Department workload"
          subtitle="Unfinished tasks by department"
        >
          <div className="task-summary">
            {s.departments
              .filter((d) => !dept || d.id === dept)
              .map((d) => (
                <button
                  className="summary-row"
                  key={d.id}
                  onClick={() => go("/tasks", d.id)}
                >
                  <b>{d.name}</b>
                  <span>
                    {
                      tasks.filter(
                        (t) => t.department === d.id && t.status !== "Done",
                      ).length
                    }{" "}
                    open tasks
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))}
          </div>
        </Panel>
      );
  }
  return (
    <>
      <div className="dashboard-heading">
        <div>
          <h2>Operations at a glance</h2>
          <p>A live snapshot of your business.</p>
        </div>
        <div className="actions">
          <Select
            aria="Dashboard department"
            options={deptOptions(s, true)}
            value={dept}
            onChange={setDept}
          />
          <Select
            aria="Dashboard period"
            options={["Today", "This week"]}
            value={period}
            onChange={setPeriod}
          />
          <Action
            onClick={() => setEditing(!editing)}
            variant={editing ? "primary" : ""}
          >
            <SlidersHorizontal size={16} />
            {editing ? "Done editing" : "Customise"}
          </Action>
        </div>
      </div>
      {editing && (
        <div className="layout-controls">
          <LayoutGrid size={18} />
          <Select
            aria="Add supported widget"
            options={[
              option("", "Choose a widget"),
              ...Object.keys(names)
                .filter((id) => !s.widgets.some((w) => w.id === id))
                .map((id) => option(id, names[id])),
            ]}
            value={add}
            onChange={setAdd}
          />
          <Action
            onClick={() => {
              if (add) {
                update([...s.widgets, { id: add, size: 1 }]);
                setAdd("");
              } else notify("Choose a widget to add.");
            }}
          >
            <Plus size={16} />
            Add widget
          </Action>
          <Action onClick={() => update(structuredClone(defaultWidgets))}>
            <RotateCcw size={15} />
            Restore default
          </Action>
        </div>
      )}
      <div className="widgets">
        {s.widgets.map((w, i) => (
          <div
            className={
              "widget " +
              (w.id in metrics
                ? "kpi"
                : w.id === "schedule" ||
                    w.id === "activity" ||
                    w.id === "workload"
                  ? "wide"
                  : "side") +
              (w.size === 2 ? " expanded" : "")
            }
            key={w.id}
            onDragOver={(e) => {
              if (editing) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              reorder(drag, w.id);
              setDrag("");
            }}
          >
            {editing && (
              <div className="widget-tools">
                <button
                  className="icon-button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", w.id);
                    setDrag(w.id);
                  }}
                  aria-label={"Drag " + names[w.id]}
                >
                  <GripVertical size={16} />
                </button>
                <b>{names[w.id]}</b>
                <button
                  className="icon-button"
                  aria-label={"Move " + names[w.id] + " earlier"}
                  disabled={i === 0}
                  onClick={() => reorder(w.id, s.widgets[i - 1].id)}
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  className="icon-button"
                  aria-label={"Move " + names[w.id] + " later"}
                  disabled={i === s.widgets.length - 1}
                  onClick={() => reorder(w.id, s.widgets[i + 1].id)}
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  className="icon-button"
                  aria-label={"Resize " + names[w.id]}
                  onClick={() =>
                    update(
                      s.widgets.map((x) =>
                        x.id === w.id
                          ? { ...x, size: x.size === 1 ? 2 : 1 }
                          : x,
                      ),
                    )
                  }
                >
                  <ArrowDownRight size={15} />
                </button>
                <button
                  className="icon-button"
                  aria-label={"Remove " + names[w.id]}
                  onClick={() => update(s.widgets.filter((x) => x.id !== w.id))}
                >
                  <X size={15} />
                </button>
              </div>
            )}
            {content(w.id)}
          </div>
        ))}
      </div>
      {!s.widgets.length && (
        <div className="empty">
          Add a widget or restore the default dashboard.
        </div>
      )}
    </>
  );
}
