"use client";
import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Plus,
  UsersRound,
} from "lucide-react";
import { useDemo } from "./context";
import {
  addDays,
  checklistProgress,
  dateKey,
  department,
  employee,
  fmt,
  iso,
  local,
  overdue,
  shiftTypes,
  statuses,
  time,
  todayShifts,
  type Employee,
  type Run,
  type Shift,
  type Status,
  type Task,
  type Template,
} from "./domain";
import {
  Action,
  Badge,
  Field,
  Modal,
  Notes,
  OpenRecord,
  PageTitle,
  Panel,
  SearchBar,
  Select,
  Table,
  Tabs,
  Text,
  deptOptions,
  matches,
  option,
  value,
} from "./ui";
import { initials } from "./overview";

const tones = ["lavender", "pink", "peach", "green"];
const statusTone = (s: string) =>
  s === "Done" || s === "Active"
    ? "green"
    : s === "Blocked" || s === "Overdue"
      ? "peach"
      : s === "In progress"
        ? "pink"
        : "plum";
const empOpts = (employees: Employee[], empty = "Unassigned") => [
  option("", empty),
  ...employees.map((x) => option(x.id, x.name)),
];
function useFilters() {
  const { filter, s } = useDemo();
  const pieces = filter.split("|");
  const initialDept =
    pieces.find((f) => s.departments.some((d) => d.id === f)) ?? "";
  const [dep, setDep] = useState(initialDept);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("Default order");
  return {
    dep,
    setDep,
    q,
    setQ,
    sort,
    setSort,
    clear: () => {
      setQ("");
      setDep("");
      setSort("Default order");
    },
  };
}
function DepartmentFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const { s } = useDemo();
  return (
    <Select
      aria="Department"
      options={deptOptions(s, true)}
      value={value}
      onChange={onChange}
    />
  );
}
function Info({ children }: { children: React.ReactNode }) {
  const { s } = useDemo();
  return s.tips ? (
    <details className="tip">
      <summary>Why this helps</summary>
      <p>{children}</p>
    </details>
  ) : null;
}

export function Employees() {
  const { s, send, go, filter } = useDemo();
  const f = useFilters();
  const [status, setStatus] = useState("");
  const [job, setJob] = useState("");
  const [detail, setDetail] = useState(filter.startsWith("EMP-") ? filter : "");
  const [edit, setEdit] = useState<Employee | null>(null);
  const manager = s.role === "Manager";
  const shown = s.employees
    .filter(
      (e) =>
        (manager || e.id === s.actor) &&
        (!f.dep || e.department === f.dep) &&
        (!status || e.status === status) &&
        (!job || e.role === job) &&
        matches(f.q, e.name, e.id, e.role, department(s, e.department)),
    )
    .sort((a, b) =>
      f.sort === "Name Z–A"
        ? b.name.localeCompare(a.name)
        : f.sort === "Name A–Z"
          ? a.name.localeCompare(b.name)
          : a.id.localeCompare(b.id),
    );
  const record = s.employees.find(
    (e) => e.id === detail && (manager || e.id === s.actor),
  );
  return (
    <>
      <PageTitle
        title="Employee directory"
        description="Manage your team, responsibilities and upcoming shifts."
        action={
          manager && (
            <Action
              variant="primary"
              onClick={() =>
                setEdit({
                  id: "",
                  name: "",
                  department: f.dep || "D0",
                  role: "",
                  status: "Active",
                })
              }
            >
              <Plus size={17} />
              Add employee
            </Action>
          )
        }
      />
      <Panel
        title="Team members"
        subtitle={shown.length + " matching employee records"}
        action={
          <span className="panel-icon">
            <UsersRound size={18} />
          </span>
        }
      >
        <SearchBar
          query={f.q}
          setQuery={f.setQ}
          clear={() => {
            f.clear();
            setStatus("");
            setJob("");
          }}
        >
          <DepartmentFilter value={f.dep} onChange={f.setDep} />
          <Select
            aria="Employment status"
            options={[option("", "All statuses"), "Active", "Archived"]}
            value={status}
            onChange={setStatus}
          />
          <Select
            aria="Job role"
            options={[
              option("", "All roles"),
              ...new Set(s.employees.map((e) => e.role)),
            ]}
            value={job}
            onChange={setJob}
          />
          <Select
            aria="Sort employees"
            options={["Default order", "Name A–Z", "Name Z–A"]}
            value={f.sort}
            onChange={f.setSort}
          />
        </SearchBar>
        <Table
          head={["Employee", "Department", "Role", "Status", "Open tasks"]}
          rows={shown.map((e, i) => [
            <div className="person" key={e.id}>
              <span className={"avatar " + tones[i % 4]}>
                {initials(e.name)}
              </span>
              <div>
                <OpenRecord label={e.name} onClick={() => setDetail(e.id)} />
                <small>{e.id}</small>
              </div>
            </div>,
            department(s, e.department),
            e.role,
            <Badge key="status" tone={statusTone(e.status)}>
              {e.status}
            </Badge>,
            s.tasks.filter((t) => t.employee === e.id && t.status !== "Done")
              .length,
          ])}
        />
      </Panel>
      <Info>
        Clear assignments and schedules help employees know what they own and
        when they are needed.
      </Info>
      {record && !edit && (
        <Modal title={record.name} close={() => setDetail("")}>
          <p>
            {record.id} · {record.role} · {department(s, record.department)}
          </p>
          <div className="actions">
            {manager && (
              <>
                <Action onClick={() => setEdit(record)}>Edit employee</Action>
                <Action onClick={() => go("/tasks", "new|" + record.id)}>
                  Assign task
                </Action>
                <Action onClick={() => go("/schedule", "new|" + record.id)}>
                  Allocate shift
                </Action>
              </>
            )}
          </div>
          <h3>Assignments</h3>
          <Table
            head={["Task", "Status", "Due"]}
            rows={s.tasks
              .filter((t) => t.employee === record.id)
              .map((t) => [
                <OpenRecord
                  key={t.id}
                  label={t.title}
                  onClick={() => go("/tasks", t.id)}
                />,
                t.status,
                fmt(t.due),
              ])}
          />
          <h3>Upcoming shifts</h3>
          <Table
            head={["Date", "Shift", "Start"]}
            rows={s.shifts
              .filter(
                (x) =>
                  x.employee === record.id && !x.cancelled && x.end >= s.clock,
              )
              .sort((a, b) => a.start.localeCompare(b.start))
              .slice(0, 8)
              .map((x) => [
                <OpenRecord
                  key={x.id}
                  label={fmt(x.start)}
                  onClick={() => go("/schedule", x.id)}
                />,
                x.type,
                time(x.start),
              ])}
          />
          <h3>Activity history</h3>
          <ul className="plain-list">
            {s.events
              .filter(
                (e) =>
                  e.entity === record.id ||
                  e.actor === record.name ||
                  e.details.includes(record.name),
              )
              .slice(0, 8)
              .map((e) => (
                <li key={e.id}>
                  {fmt(e.date)} · {e.action}
                </li>
              ))}
          </ul>
        </Modal>
      )}
      {edit && (
        <Modal
          title={edit.id ? "Edit employee" : "Add employee"}
          close={() => setEdit(null)}
          submit={(form) => {
            const status = value(form, "status") as Employee["status"];
            if (
              status === "Archived" &&
              edit.status !== "Archived" &&
              !window.confirm(
                "Archive this employee? Historical records will be retained.",
              )
            )
              throw Error("Archive cancelled.");
            send({
              type: "employee",
              record: {
                ...edit,
                name: value(form, "name"),
                role: value(form, "job"),
                department: value(form, "department"),
                status,
              },
            });
          }}
        >
          <Text label="Employee name" name="name" initial={edit.name} />
          <Text label="Job role" name="job" initial={edit.role} />
          <Field label="Department">
            <Select
              name="department"
              options={deptOptions(s)}
              value={edit.department}
            />
          </Field>
          <Field label="Employment status">
            <Select
              name="status"
              options={["Active", "Archived"]}
              value={edit.status}
            />
          </Field>
        </Modal>
      )}
    </>
  );
}

export function Schedule() {
  const { s, send, filter } = useDemo();
  const f = useFilters();
  const [kind, setKind] = useState("");
  const [openOnly, setOpenOnly] = useState(filter.split("|").includes("Open"));
  const [view, setView] = useState(
    ["Today", "Open"].some((v) => filter.split("|").includes(v))
      ? "Day"
      : "Week",
  );
  const id = filter.split("|").find((x) => x.startsWith("EMP-")) ?? "";
  const [staff, setStaff] = useState(id);
  const found = s.shifts.find((x) => x.id === filter);
  const day = dateKey(s.clock);
  const [date, setDate] = useState(found ? dateKey(found.start) : day);
  const [selected, setSelected] = useState<Shift | null>(
    found && (s.role === "Manager" || found.employee === s.actor)
      ? found
      : null,
  );
  const create = (employeeId = "", d = date): Shift => ({
    id: "",
    employee: employeeId,
    department:
      s.employees.find((e) => e.id === employeeId)?.department ??
      (f.dep || "D0"),
    start: iso(d + "T06:00"),
    end: iso(d + "T14:00"),
    type: "Day",
  });
  const [editing, setEditing] = useState<Shift | null>(
    filter.startsWith("new")
      ? {
          id: "",
          employee: id,
          department: s.employees.find((e) => e.id === id)?.department ?? "D0",
          start: iso(day + "T06:00"),
          end: iso(day + "T14:00"),
          type: "Day",
        }
      : null,
  );
  const [cancel, setCancel] = useState(false);
  const week = addDays(
    date,
    -((new Date(date + "T12:00Z").getUTCDay() + 6) % 7),
  );
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const manager = s.role === "Manager";
  const roster = s.shifts.filter(
    (x) =>
      !x.cancelled &&
      (manager || x.employee === s.actor) &&
      (!f.dep || x.department === f.dep) &&
      (!kind || x.type === kind) &&
      (!staff || x.employee === staff) &&
      (!openOnly || !x.employee) &&
      matches(
        f.q,
        employee(s, x.employee),
        department(s, x.department),
        x.type,
        x.id,
      ),
  );
  const today = todayShifts(s, date).filter((x) => roster.includes(x));
  const assigned = today.filter((x) => x.employee);
  const windowShifts = roster
    .filter(
      (x) =>
        dateKey(x.start) >= (view === "Week" ? week : date) &&
        dateKey(x.start) <=
          addDays(
            view === "Week" ? week : date,
            view === "Week" ? 6 : view === "Agenda" ? 13 : 0,
          ),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
  const filteredStaff = s.employees.filter(
    (e) =>
      (manager || s.actor === e.id) &&
      (!f.dep || e.department === f.dep) &&
      (!staff || staff === e.id) &&
      e.status === "Active" &&
      matches(f.q, e.name, department(s, e.department)),
  );
  const { go } = useDemo();
  const breakdown = [...shiftTypes, "Unscheduled"].map((type, i) => ({
    type,
    tone: ["day-shift", "evening-shift", "night-shift", "unscheduled"][i],
    count: today.filter((x) =>
      type === "Unscheduled" ? !x.employee : x.employee && x.type === type,
    ).length,
  }));
  const dateLabel = fmt(date, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const coverage = today.length
    ? Math.round((assigned.length / today.length) * 1000) / 10
    : 0;
  const staffRows = [
    ...filteredStaff.map((e) => ({
      id: e.id,
      name: e.name,
      department: e.department,
    })),
    ...(roster.some((x) => !x.employee)
      ? [{ id: "", name: "Unscheduled", department: "" }]
      : []),
  ];
  return (
    <div className="schedule-hub">
      <PageTitle
        title="Team & Shift Hub"
        description="Employee scheduling and workforce management"
        action={
          manager && (
            <Action variant="primary" onClick={() => setEditing(create(staff))}>
              <Plus size={17} />
              Create shift
            </Action>
          )
        }
      />
      <div className="stats-grid schedule-stats">
        {[
          {
            label: "Total employees",
            value: filteredStaff.length,
            Icon: UsersRound,
            note: "Active team members",
          },
          {
            label: date === day ? "Scheduled today" : "Scheduled employees",
            value: new Set(assigned.map((x) => x.employee)).size,
            Icon: CalendarDays,
            note: dateLabel,
          },
          {
            label: "Open shifts",
            value: today.length - assigned.length,
            Icon: CalendarClock,
            note:
              today.length > assigned.length
                ? "Needs coverage"
                : "All slots assigned",
          },
          {
            label: "Shift coverage",
            value: coverage + "%",
            Icon: CheckCircle2,
            note: assigned.length + " of " + today.length + " slots assigned",
          },
        ].map(({ label, value, Icon, note }, i) => (
          <div className="stat schedule-stat" key={label}>
            <span className="metric-icon">
              <Icon size={27} />
            </span>
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
              {i === 2 ? (
                <Badge tone={today.length > assigned.length ? "pink" : "green"}>
                  {note}
                </Badge>
              ) : (
                <small>{note}</small>
              )}
            </div>
          </div>
        ))}
      </div>
      <Panel
        title="Employee Shift Schedule"
        subtitle={dateLabel + " · Melbourne time"}
        action={
          <Tabs
            items={["Week", "Day", "Agenda"]}
            active={view}
            onChange={setView}
          />
        }
      >
        <SearchBar
          query={f.q}
          setQuery={f.setQ}
          clear={() => {
            f.clear();
            setStaff("");
            setKind("");
            setOpenOnly(false);
          }}
        >
          <DepartmentFilter value={f.dep} onChange={f.setDep} />
          <Select
            aria="Shift type"
            options={[option("", "All shift types"), ...shiftTypes]}
            value={kind}
            onChange={setKind}
          />
          <Select
            aria="Employee"
            options={empOpts(s.employees, "All employees")}
            value={staff}
            onChange={setStaff}
          />
          <label className="check-inline">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
            />{" "}
            Open shifts only
          </label>
        </SearchBar>
        <div className="schedule-controls">
          <button
            className="icon-button"
            aria-label="Previous week"
            onClick={() => setDate(addDays(date, -7))}
          >
            <ChevronLeft size={19} />
          </button>
          <input
            aria-label="Roster date"
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
          <button
            className="icon-button"
            aria-label="Next week"
            onClick={() => setDate(addDays(date, 7))}
          >
            <ChevronRight size={19} />
          </button>
          <Action onClick={() => setDate(day)}>Today</Action>
          <span className="legend">
            <Badge tone="green">Day</Badge>
            <Badge tone="pink">Evening</Badge>
            <Badge>Night</Badge>
            <Badge tone="peach">Unscheduled</Badge>
          </span>
        </div>
        {view === "Week" && (
          <div className="schedule-workspace">
            <div
              className="roster-week"
              role="region"
              tabIndex={0}
              aria-label="Weekly roster"
            >
              <table className="roster-matrix">
                <thead>
                  <tr>
                    <th scope="col">Employee</th>
                    {days.map((d) => (
                      <th
                        scope="col"
                        key={d}
                        className={d === date ? "chosen" : ""}
                      >
                        <button
                          className="roster-date"
                          onClick={() => {
                            setDate(d);
                            setView("Day");
                          }}
                        >
                          <b>{fmt(d, { weekday: "short" })}</b>
                          <span>
                            {fmt(d, { day: "numeric", month: "short" })}
                          </span>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {staffRows.map((person) => (
                    <tr key={person.id || "open"}>
                      <th scope="row">
                        <div className="person">
                          <span className="avatar pink">
                            {person.id ? initials(person.name) : "–"}
                          </span>
                          <span>
                            <b>{person.name}</b>
                            <small>
                              {person.department
                                ? department(s, person.department)
                                : "Open slots"}
                            </small>
                          </span>
                        </div>
                      </th>
                      {days.map((d) => {
                        const slots = windowShifts.filter(
                          (x) =>
                            x.employee === person.id && dateKey(x.start) === d,
                        );
                        return (
                          <td key={d}>
                            {slots.length ? (
                              slots.map((x) => (
                                <button
                                  key={x.id}
                                  className={
                                    "shift-tile " +
                                    (!x.employee
                                      ? "unscheduled"
                                      : x.type.toLowerCase() + "-shift")
                                  }
                                  onClick={() => setSelected(x)}
                                >
                                  <b>
                                    {x.employee ? x.type : "Open · " + x.type}
                                  </b>
                                  <small>
                                    {local(x.start).slice(11)} –{" "}
                                    {local(x.end).slice(11)}
                                  </small>
                                </button>
                              ))
                            ) : (
                              <span
                                className="unrostered"
                                aria-label="No shift"
                              >
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <aside className="staff-summary" aria-label="Staff summary">
              <h3>
                <UsersRound size={19} /> Staff Summary
              </h3>
              <p>{dateLabel}</p>
              <ul>
                {breakdown.map(({ type, tone, count }) => (
                  <li key={type}>
                    <i className={tone} />
                    <span>
                      {type === "Unscheduled" ? type : type + " shift"}
                    </span>
                    <b>
                      {count}{" "}
                      <small>
                        (
                        {today.length
                          ? Math.round((count / today.length) * 1000) / 10
                          : 0}
                        %)
                      </small>
                    </b>
                  </li>
                ))}
              </ul>
              <Action
                variant="primary"
                onClick={() => go("/reports", "People|Shift coverage")}
              >
                View shift report <ArrowRight size={15} />
              </Action>
            </aside>
          </div>
        )}
        {
          <div className={view === "Week" ? "mobile-roster" : ""}>
            <Table
              head={["Date", "Employee", "Department", "Shift", "Hours"]}
              rows={(view === "Day"
                ? [...today].sort((a, b) => a.start.localeCompare(b.start))
                : windowShifts
              ).map((x) => [
                <OpenRecord
                  key={x.id}
                  label={fmt(x.start)}
                  onClick={() => setSelected(x)}
                />,
                employee(s, x.employee),
                department(s, x.department),
                x.employee ? (
                  x.type
                ) : (
                  <Badge key="open" tone="peach">
                    Unscheduled
                  </Badge>
                ),
                time(x.start) +
                  " – " +
                  time(x.end) +
                  (dateKey(x.start) !== dateKey(x.end) ? " (+1 day)" : ""),
              ])}
            />
          </div>
        }
      </Panel>
      <Info>
        Planning required shift slots makes gaps visible before they interrupt
        operations. Each scheduled record counts as one required slot.
      </Info>
      {selected && !editing && !cancel && (
        <Modal title="Shift details" close={() => setSelected(null)}>
          <p>
            {selected.id} · {department(s, selected.department)}
          </p>
          <h3>
            {employee(s, selected.employee)} · {selected.type} shift
          </h3>
          <p>
            {fmt(selected.start)} {time(selected.start)} — {fmt(selected.end)}{" "}
            {time(selected.end)}
          </p>
          {manager && (
            <div className="actions">
              <Action onClick={() => setEditing(selected)}>Edit shift</Action>
              <Action variant="danger" onClick={() => setCancel(true)}>
                Cancel shift
              </Action>
            </div>
          )}
        </Modal>
      )}
      {editing && (
        <Modal
          title={editing.id ? "Edit shift" : "Create shift"}
          close={() => setEditing(null)}
          submit={(form) => {
            send({
              type: "shift",
              record: {
                ...editing,
                employee: value(form, "employee"),
                department: value(form, "department"),
                type: value(form, "type") as Shift["type"],
                start: iso(value(form, "start")),
                end: iso(value(form, "end")),
              },
            });
            setSelected(null);
          }}
        >
          <Field label="Department">
            <Select
              name="department"
              options={deptOptions(s)}
              value={editing.department}
            />
          </Field>
          <Field label="Employee">
            <Select
              name="employee"
              options={empOpts(
                s.employees.filter((x) => x.status === "Active"),
              )}
              value={editing.employee}
            />
          </Field>
          <Field label="Shift type">
            <Select
              name="type"
              options={[...shiftTypes]}
              value={editing.type}
            />
          </Field>
          <Text
            label="Start (Melbourne)"
            name="start"
            type="datetime-local"
            initial={local(editing.start)}
          />
          <Text
            label="End (Melbourne)"
            name="end"
            type="datetime-local"
            initial={local(editing.end)}
          />
        </Modal>
      )}
      {cancel && selected && (
        <Modal
          title="Cancel this shift?"
          close={() => setCancel(false)}
          submitLabel="Cancel shift"
          submit={() => {
            send({ type: "cancelShift", id: selected.id }, "Shift cancelled");
            setSelected(null);
          }}
        >
          <p>
            The shift will be removed from active coverage and retained in the
            activity history.
          </p>
        </Modal>
      )}
    </div>
  );
}

export function Tasks() {
  const { s, send, go, filter, notify } = useDemo();
  const f = useFilters();
  const pieces = filter.split("|");
  const hinted = pieces.find((x) => x.startsWith("EMP-")) ?? "";
  const [selected, setSelected] = useState(
    pieces.find((x) => x.startsWith("TK-")) ?? "",
  );
  const [view, setView] = useState("Board");
  const [status, setStatus] = useState(
    pieces.find((x) =>
      [...statuses, "Overdue", "Due today", "Due this week"].some(
        (y) => y === x,
      ),
    ) ?? "",
  );
  const [priority, setPriority] = useState("");
  const [edit, setEdit] = useState<Task | null>(
    filter.startsWith("new")
      ? {
          id: "",
          title: "",
          description: "",
          department:
            s.employees.find((x) => x.id === hinted)?.department ?? "D0",
          employee: hinted,
          priority: "Normal",
          due: iso(dateKey(s.clock) + "T17:00"),
          status: "To do",
          note: "",
        }
      : null,
  );
  const [transition, setTransition] = useState<{
    id: string;
    status: Status;
  } | null>(null);
  const manager = s.role === "Manager";
  const actor = s.employees.find((e) => e.id === s.actor);
  const allowed = (t: Task) =>
    manager ||
    (t.employee ? t.employee === s.actor : t.department === actor?.department);
  const chosen = s.tasks.find((t) => t.id === selected && allowed(t));
  const matchesStatus = (t: Task) =>
    !status ||
    (status === "Overdue"
      ? overdue(s, t)
      : status.startsWith("Due ")
        ? t.status !== "Done" &&
          dateKey(t.due) >= dateKey(s.clock) &&
          dateKey(t.due) <=
            addDays(dateKey(s.clock), status === "Due today" ? 0 : 6)
        : t.status === status);
  const shown = s.tasks
    .filter(
      (t) =>
        allowed(t) &&
        (!f.dep || t.department === f.dep) &&
        (!priority || t.priority === priority) &&
        matchesStatus(t) &&
        matches(
          f.q,
          t.title,
          t.id,
          employee(s, t.employee),
          department(s, t.department),
        ),
    )
    .sort((a, b) =>
      f.sort === "Due date"
        ? a.due.localeCompare(b.due)
        : f.sort === "Title A–Z"
          ? a.title.localeCompare(b.title)
          : a.id.localeCompare(b.id),
    );
  function change(t: Task, next: Status) {
    if (t.status === next) return;
    if (next === "Done" || t.status === "Done") {
      setTransition({ id: t.id, status: next });
      return;
    }
    try {
      send(
        { type: "transition", id: t.id, status: next, note: "" },
        "Task status updated",
      );
      setSelected("");
    } catch (err) {
      notify((err as Error).message);
    }
  }
  return (
    <>
      <PageTitle
        title="Tasks"
        description={
          manager
            ? "Assign work, track progress and resolve blockers."
            : "View and update your assigned work."
        }
        action={
          <>
            <Action onClick={() => go("/checklists")}>
              <ClipboardCheck size={17} />
              Daily checklists
            </Action>
            {manager && (
              <Action
                variant="primary"
                onClick={() =>
                  setEdit({
                    id: "",
                    title: "",
                    description: "",
                    department: f.dep || "D0",
                    employee: "",
                    priority: "Normal",
                    due: iso(dateKey(s.clock) + "T17:00"),
                    status: "To do",
                    note: "",
                  })
                }
              >
                <Plus size={17} />
                Create task
              </Action>
            )}
          </>
        }
      />
      <Panel
        title="Work queue"
        subtitle={shown.length + " matching tasks"}
        action={
          <Tabs items={["Board", "List"]} active={view} onChange={setView} />
        }
      >
        <SearchBar
          query={f.q}
          setQuery={f.setQ}
          clear={() => {
            f.clear();
            setStatus("");
            setPriority("");
          }}
        >
          <DepartmentFilter value={f.dep} onChange={f.setDep} />
          <Select
            aria="Task status"
            options={[
              option("", "All statuses"),
              ...statuses,
              "Overdue",
              "Due today",
              "Due this week",
            ]}
            value={status}
            onChange={setStatus}
          />
          <Select
            aria="Priority"
            options={[option("", "All priorities"), "Low", "Normal", "High"]}
            value={priority}
            onChange={setPriority}
          />
          <Select
            aria="Sort tasks"
            options={["Default order", "Due date", "Title A–Z"]}
            value={f.sort}
            onChange={f.setSort}
          />
        </SearchBar>
        {view === "Board" ? (
          <div className="kanban">
            {statuses.map((col) => (
              <section
                key={col}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const t = shown.find(
                    (t) => t.id === e.dataTransfer.getData("text/plain"),
                  );
                  if (t) change(t, col);
                }}
              >
                <h3>
                  <Badge tone={statusTone(col)}>{col}</Badge>
                  <span>{shown.filter((t) => t.status === col).length}</span>
                </h3>
                {shown
                  .filter((t) => t.status === col)
                  .map((t) => (
                    <button
                      className="task-card"
                      key={t.id}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", t.id)
                      }
                      onClick={() => setSelected(t.id)}
                    >
                      <small>
                        {t.id} · {department(s, t.department)}
                      </small>
                      <b>{t.title}</b>
                      <span>
                        {t.employee
                          ? employee(s, t.employee)
                          : "Department assignment"}
                      </span>
                      <div>
                        <Badge tone={t.priority === "High" ? "peach" : "plum"}>
                          {t.priority}
                        </Badge>
                        <span className={overdue(s, t) ? "warning-text" : ""}>
                          {fmt(t.due, { day: "numeric", month: "short" })}
                        </span>
                      </div>
                    </button>
                  ))}
                {!shown.some((t) => t.status === col) && (
                  <p className="empty compact">No tasks</p>
                )}
              </section>
            ))}
          </div>
        ) : (
          <Table
            head={[
              "Task",
              "Department",
              "Assigned to",
              "Due",
              "Priority",
              "Status",
            ]}
            rows={shown.map((t) => [
              <OpenRecord
                key={t.id}
                label={t.title}
                onClick={() => setSelected(t.id)}
              />,
              department(s, t.department),
              t.employee ? employee(s, t.employee) : "Department",
              fmt(t.due),
              t.priority,
              <Badge
                key="status"
                tone={overdue(s, t) ? "peach" : statusTone(t.status)}
              >
                {overdue(s, t) ? "Overdue" : t.status}
              </Badge>,
            ])}
          />
        )}
      </Panel>
      <Info>
        Assigning work and recording completion makes follow-up easier and gives
        employees clear ownership.
      </Info>
      {chosen && !edit && !transition && (
        <Modal title={chosen.title} close={() => setSelected("")}>
          <p>
            {chosen.id} · {department(s, chosen.department)} · {chosen.priority}{" "}
            priority
          </p>
          <p>{chosen.description}</p>
          <p>
            <b>Assigned to</b>{" "}
            {chosen.employee
              ? employee(s, chosen.employee)
              : department(s, chosen.department)}
            <br />
            <b>Due</b> {fmt(chosen.due)} · {time(chosen.due)}
          </p>
          <Badge tone={statusTone(chosen.status)}>{chosen.status}</Badge>
          {chosen.note && (
            <p>
              <b>Latest note</b> {chosen.note}
            </p>
          )}
          <div className="actions">
            {manager && (
              <Action onClick={() => setEdit(chosen)}>Edit task</Action>
            )}
            {(chosen.status === "Done"
              ? (["To do"] as Status[])
              : statuses.filter((x) => x !== chosen.status)
            ).map((x) => (
              <Action
                key={x}
                variant={x === "Done" ? "primary" : ""}
                onClick={() => change(chosen, x)}
              >
                {x === "Done"
                  ? "Complete task"
                  : chosen.status === "Done"
                    ? "Reopen task"
                    : "Move to " + x}
              </Action>
            ))}
          </div>
          <h3>Activity history</h3>
          <ul className="plain-list">
            {s.events
              .filter((e) => e.entity === chosen.id)
              .map((e) => (
                <li key={e.id}>
                  {e.action} · {e.details}
                </li>
              ))}
          </ul>
        </Modal>
      )}
      {edit && (
        <Modal
          title={edit.id ? "Edit task" : "Create task"}
          close={() => setEdit(null)}
          submit={(form) => {
            send({
              type: "task",
              record: {
                ...edit,
                title: value(form, "title"),
                description: value(form, "description"),
                department: value(form, "department"),
                employee: value(form, "employee"),
                priority: value(form, "priority") as Task["priority"],
                due: iso(value(form, "due")),
              },
            });
            setSelected("");
          }}
        >
          <Text label="Task title" name="title" initial={edit.title} />
          <Notes
            label="Description"
            name="description"
            initial={edit.description}
          />
          <Field label="Department">
            <Select
              options={deptOptions(s)}
              name="department"
              value={edit.department}
            />
          </Field>
          <Field label="Assigned employee">
            <Select
              options={empOpts(
                s.employees.filter(
                  (x) => x.status === "Active" || x.id === edit.employee,
                ),
                "Assign to department",
              )}
              name="employee"
              value={edit.employee}
            />
          </Field>
          <Field label="Priority">
            <Select
              options={["Low", "Normal", "High"]}
              name="priority"
              value={edit.priority}
            />
          </Field>
          <Text
            label="Due date and time (Melbourne)"
            name="due"
            type="datetime-local"
            initial={local(edit.due)}
          />
        </Modal>
      )}
      {transition && (
        <Modal
          title={transition.status === "Done" ? "Complete task" : "Reopen task"}
          close={() => setTransition(null)}
          submit={(form) => {
            send(
              { type: "transition", ...transition, note: value(form, "note") },
              transition.status === "Done" ? "Task completed" : "Task reopened",
            );
            setSelected("");
          }}
          submitLabel={
            transition.status === "Done" ? "Complete task" : "Reopen task"
          }
        >
          <Notes
            label={
              transition.status === "Done"
                ? "Completion note"
                : "Reopening reason"
            }
            name="note"
            required
          />
        </Modal>
      )}
    </>
  );
}

function RunDialog({ run, close }: { run: Run; close: () => void }) {
  const { send } = useDemo();
  const [checked, setChecked] = useState(run.checked);
  const [error, setError] = useState("");
  const save = (submit: boolean) => {
    try {
      send(
        { type: "check", id: run.id, checked, submit },
        submit ? "Checklist submitted" : "Checklist progress saved",
      );
      close();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const dismiss = () => {
    if (
      checked.join(",") === run.checked.join(",") ||
      window.confirm("Discard unsaved checklist changes?")
    )
      close();
  };
  return (
    <Modal title={run.name} close={dismiss}>
      <p>
        {fmt(run.date)} · {run.submitted ? "Submitted" : "In progress"}
      </p>
      {run.items.map((item, i) => (
        <label className="check-item" key={i}>
          <input
            type="checkbox"
            checked={checked.includes(i)}
            disabled={run.submitted}
            onChange={(e) =>
              setChecked(
                e.target.checked
                  ? [...checked, i]
                  : checked.filter((j) => j !== i),
              )
            }
          />
          <span>{item.label}</span>
          <Badge tone={item.required ? "plum" : "green"}>
            {item.required ? "Mandatory" : "Optional"}
          </Badge>
        </label>
      ))}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!run.submitted && (
        <div className="actions">
          <Action onClick={dismiss}>Cancel</Action>
          <Action onClick={() => save(false)}>Save progress</Action>
          <Action variant="primary" onClick={() => save(true)}>
            Submit checklist
          </Action>
        </div>
      )}
    </Modal>
  );
}
export function Checklists() {
  const { s, send, filter } = useDemo();
  const f = useFilters();
  const [tab, setTab] = useState("Daily runs");
  const [status, setStatus] = useState("");
  const [detail, setDetail] = useState(filter.startsWith("CL-") ? filter : "");
  const [edit, setEdit] = useState<Template | null>(null);
  const [run, setRun] = useState(false);
  const manager = s.role === "Manager";
  const allowed = (d: string) =>
    manager || d === s.employees.find((e) => e.id === s.actor)?.department;
  const templates = s.templates
    .filter(
      (t) =>
        allowed(t.department) &&
        (!f.dep || f.dep === t.department) &&
        matches(f.q, t.name, department(s, t.department)),
    )
    .sort((a, b) =>
      f.sort === "Name A–Z"
        ? a.name.localeCompare(b.name)
        : a.id.localeCompare(b.id),
    );
  const runs = s.runs
    .filter(
      (r) =>
        allowed(r.department) &&
        (!f.dep || f.dep === r.department) &&
        (!status || (status === "Submitted" ? r.submitted : !r.submitted)) &&
        matches(f.q, r.name, r.id, department(s, r.department)),
    )
    .sort((a, b) =>
      f.sort === "Name A–Z"
        ? a.name.localeCompare(b.name)
        : b.date.localeCompare(a.date),
    );
  const chosen = s.runs.find((r) => r.id === detail && allowed(r.department));
  return (
    <>
      <PageTitle
        title="Daily checklists"
        description="Complete essential operational routines and review their history."
        action={
          manager && (
            <>
              <Action
                onClick={() =>
                  setEdit({
                    id: "",
                    name: "",
                    department: f.dep || "D0",
                    items: [{ label: "", required: true }],
                    archived: false,
                  })
                }
              >
                New template
              </Action>
              <Action variant="primary" onClick={() => setRun(true)}>
                <Plus size={17} />
                Create run
              </Action>
            </>
          )
        }
      />
      <Panel
        title="Operational checklists"
        action={
          <Tabs
            items={["Daily runs", "Templates"]}
            active={tab}
            onChange={setTab}
          />
        }
      >
        <SearchBar
          query={f.q}
          setQuery={f.setQ}
          clear={() => {
            f.clear();
            setStatus("");
          }}
        >
          <DepartmentFilter value={f.dep} onChange={f.setDep} />
          {tab === "Daily runs" && (
            <Select
              aria="Checklist status"
              options={[option("", "All statuses"), "Submitted", "Outstanding"]}
              value={status}
              onChange={setStatus}
            />
          )}
          <Select
            aria="Sort checklists"
            options={["Default order", "Name A–Z"]}
            value={f.sort}
            onChange={f.setSort}
          />
        </SearchBar>
        {tab === "Daily runs" ? (
          <Table
            head={["Checklist", "Department", "Date", "Progress", "Status"]}
            rows={runs.map((r) => [
              <OpenRecord
                key={r.id}
                label={r.name}
                onClick={() => setDetail(r.id)}
              />,
              department(s, r.department),
              fmt(r.date),
              checklistProgress(r) + "%",
              <Badge key="badge" tone={r.submitted ? "green" : "peach"}>
                {r.submitted ? "Submitted" : "Outstanding"}
              </Badge>,
            ])}
          />
        ) : (
          <Table
            head={["Template", "Department", "Items", "Status"]}
            rows={templates.map((t) => [
              manager ? (
                <OpenRecord
                  key={t.id}
                  label={t.name}
                  onClick={() => setEdit(t)}
                />
              ) : (
                t.name
              ),
              department(s, t.department),
              t.items.length,
              t.archived ? "Archived" : "Active",
            ])}
          />
        )}
      </Panel>
      <Info>
        Recurring checklists reduce missed steps and give managers a record of
        what was completed.
      </Info>
      {chosen && (
        <RunDialog key={chosen.id} run={chosen} close={() => setDetail("")} />
      )}
      {run && (
        <Modal
          title="Create checklist run"
          close={() => setRun(false)}
          submit={(form) =>
            send({
              type: "run",
              template: value(form, "template"),
              date: value(form, "date"),
            })
          }
        >
          <Field label="Template">
            <Select
              name="template"
              options={s.templates
                .filter((t) => !t.archived)
                .map((t) =>
                  option(t.id, t.name + " · " + department(s, t.department)),
                )}
            />
          </Field>
          <Text
            label="Run date"
            name="date"
            type="date"
            initial={dateKey(s.clock)}
          />
        </Modal>
      )}
      {edit && <TemplateDialog template={edit} close={() => setEdit(null)} />}
    </>
  );
}
function TemplateDialog({
  template,
  close,
}: {
  template: Template;
  close: () => void;
}) {
  const { s, send } = useDemo();
  const [items, setItems] = useState(
    template.items.map((x, i) => ({ ...x, key: i })),
  );
  const [next, setNext] = useState(items.length);
  return (
    <Modal
      title={template.id ? "Edit template" : "New checklist template"}
      close={close}
      submit={(f) => {
        const archived = value(f, "state") === "Archived";
        if (
          archived &&
          !template.archived &&
          !window.confirm(
            "Archive this template? Existing checklist runs will be retained.",
          )
        )
          throw Error("Archive cancelled.");
        send({
          type: "template",
          record: {
            ...template,
            name: value(f, "name"),
            department: value(f, "department"),
            archived,
            items: items.map((i) => ({ label: i.label, required: i.required })),
          },
        });
      }}
    >
      <Text label="Template name" name="name" initial={template.name} />
      <Field label="Department">
        <Select
          name="department"
          options={deptOptions(s)}
          value={template.department}
        />
      </Field>
      <Field label="Template status">
        <Select
          name="state"
          options={["Active", "Archived"]}
          value={template.archived ? "Archived" : "Active"}
        />
      </Field>
      {items.map((item, i) => (
        <div className="template-item" key={item.key}>
          <Field label={"Item " + (i + 1)}>
            <input
              value={item.label}
              required
              maxLength={120}
              onChange={(e) =>
                setItems(
                  items.map((x) =>
                    x.key === item.key ? { ...x, label: e.target.value } : x,
                  ),
                )
              }
            />
          </Field>
          <label className="check-inline">
            <input
              type="checkbox"
              checked={item.required}
              onChange={(e) =>
                setItems(
                  items.map((x) =>
                    x.key === item.key
                      ? { ...x, required: e.target.checked }
                      : x,
                  ),
                )
              }
            />
            Mandatory
          </label>
          <Action
            onClick={() => setItems(items.filter((x) => x.key !== item.key))}
            disabled={items.length === 1}
          >
            Remove
          </Action>
        </div>
      ))}
      <Action
        onClick={() => {
          setItems([...items, { key: next, label: "", required: true }]);
          setNext(next + 1);
        }}
        disabled={items.length >= 20}
      >
        <Plus size={16} />
        Add item
      </Action>
    </Modal>
  );
}
