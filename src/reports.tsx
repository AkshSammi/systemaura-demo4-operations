"use client";
import { CompanyLogo, SOFTWARE_PROVIDER } from "./company";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Download,
  History,
  Play,
  RotateCcw,
  Zap,
} from "lucide-react";
import { useDemo } from "./context";
import {
  checklistProgress,
  dateKey,
  department,
  employee,
  fmt,
  locations,
  money,
  overdue,
  ruleInfo,
  stock,
  total,
} from "./domain";
import {
  Action,
  Badge,
  Field,
  Modal,
  OpenRecord,
  PageTitle,
  Panel,
  SearchBar,
  Select,
  Table,
  Tabs,
  Text,
  deptOptions,
  exportCsv,
  matches,
  option,
  value,
} from "./ui";

const sections = [
  "People",
  "Tasks",
  "Checklists",
  "Inventory",
  "Purchasing",
  "Exceptions",
  "Audit",
  "Automation",
];
const moduleLinks: Record<string, string> = {
  Team: "/employees",
  Scheduling: "/schedule",
  Tasks: "/tasks",
  Checklists: "/checklists",
  Inventory: "/inventory",
  Purchasing: "/purchasing",
  Settings: "/settings",
};
const industries = [
  "Manufacturing",
  "Warehousing",
  "Retail",
  "Hospitality",
  "General services",
];
const presetNames = [
  ["Production", "Warehouse", "Quality Control", "Maintenance"],
  ["Fulfilment", "Receiving", "Inventory Control", "Fleet Maintenance"],
  ["Sales Floor", "Stockroom", "Customer Service", "Facilities"],
  ["Kitchen", "Stores", "Guest Service", "Facilities"],
  ["Service Delivery", "Logistics", "Customer Care", "Technical Support"],
];
type Row = {
  cells: (string | number)[];
  date?: string;
  dept?: string;
  url?: string;
  id?: string;
  actor?: string;
  module?: string;
};

export function Reports() {
  const { s, send, go, filter } = useDemo();
  const pieces = filter.split("|");
  const [section, setSection] = useState(
    sections.includes(pieces[0]) ? pieces[0] : "People",
  );
  const [q, setQ] = useState(pieces[0] === "People" ? "" : (pieces[1] ?? ""));
  const [dept, setDept] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [module, setModule] = useState("");
  const [actor, setActor] = useState("");
  const [variant, setVariant] = useState(
    pieces[0] === "People" ? (pieces[1] ?? "") : "",
  );
  const [sort, setSort] = useState("Default order");
  const [detail, setDetail] = useState<Row | null>(null);
  const manager = s.role === "Manager";
  const scoped = s.employees.find((x) => x.id === s.actor);
  const allowed = (d: string) => manager || d === scoped?.department;
  const taskRows = s.tasks.filter(
    (t) =>
      manager || (t.employee ? t.employee === s.actor : allowed(t.department)),
  );
  const shifts = s.shifts.filter(
    (x) => !x.cancelled && (manager || x.employee === s.actor),
  );
  const purchases = s.purchases.filter(
    (p) => manager || p.requester === s.actor,
  );
  const events = s.events.filter((e) => manager || e.actor === scoped?.name);
  let headings: string[] = [];
  let rows: Row[] = [];
  let chart: { label: string; count: number; filter: string }[] = [];
  let variants: string[] = [];
  if (section === "People") {
    variants = [
      "Staff distribution",
      "Shift coverage",
      "Upcoming shifts",
      "Department workload",
    ];
    if (variant === "Shift coverage" || variant === "Upcoming shifts") {
      headings = [
        "Shift",
        "Employee",
        "Department",
        "Starts",
        "Type",
        "Coverage",
      ];
      rows = shifts
        .filter((x) => variant !== "Upcoming shifts" || x.end >= s.clock)
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((x) => ({
          cells: [
            x.id,
            employee(s, x.employee),
            department(s, x.department),
            fmt(x.start),
            x.type,
            x.employee ? "Assigned" : "Open",
          ],
          date: dateKey(x.start),
          dept: x.department,
          url: "/schedule",
          id: x.id,
        }));
      chart = ["Assigned", "Open"].map((label) => ({
        label,
        count: rows.filter((r) => r.cells[5] === label).length,
        filter: label,
      }));
    } else if (variant === "Department workload") {
      headings = [
        "Department",
        "Employees",
        "Unfinished tasks",
        "Scheduled slots",
        "Assigned slots",
      ];
      rows = s.departments
        .filter((d) => allowed(d.id))
        .map((d) => ({
          cells: [
            d.name,
            s.employees.filter(
              (e) => e.department === d.id && e.status === "Active",
            ).length,
            taskRows.filter((t) => t.department === d.id && t.status !== "Done")
              .length,
            shifts.filter((x) => x.department === d.id).length,
            shifts.filter((x) => x.department === d.id && x.employee).length,
          ],
          dept: d.id,
          url: "/tasks",
          id: d.id,
        }));
    } else {
      headings = [
        "Employee",
        "ID",
        "Department",
        "Role",
        "Status",
        "Assignments",
        "Completed",
      ];
      rows = s.employees
        .filter((e) => manager || e.id === s.actor)
        .map((e) => ({
          cells: [
            e.name,
            e.id,
            department(s, e.department),
            e.role,
            e.status,
            taskRows.filter((t) => t.employee === e.id && t.status !== "Done")
              .length,
            taskRows.filter((t) => t.employee === e.id && t.status === "Done")
              .length,
          ],
          dept: e.department,
          url: "/employees",
          id: e.id,
        }));
    }
  }
  if (section === "Tasks") {
    variants = ["All tasks", "Completed", "Incomplete", "Overdue"];
    headings = [
      "Task",
      "Department",
      "Assigned to",
      "Status",
      "Due",
      "Overdue",
    ];
    rows = taskRows
      .filter((t) =>
        variant === "Completed"
          ? t.status === "Done"
          : variant === "Incomplete"
            ? t.status !== "Done"
            : variant === "Overdue"
              ? overdue(s, t)
              : true,
      )
      .map((t) => ({
        cells: [
          t.title,
          department(s, t.department),
          t.employee ? employee(s, t.employee) : "Department",
          t.status,
          fmt(t.due),
          overdue(s, t) ? "Yes" : "No",
        ],
        date: dateKey(t.due),
        dept: t.department,
        url: "/tasks",
        id: t.id,
      }));
    chart = ["To do", "In progress", "Blocked", "Done"].map((label) => ({
      label,
      count: rows.filter((r) => r.cells[3] === label).length,
      filter: label,
    }));
  }
  if (section === "Checklists") {
    variants = ["All runs", "Submitted", "Outstanding"];
    headings = ["Checklist", "Department", "Run date", "Completion", "Status"];
    rows = s.runs
      .filter(
        (r) =>
          allowed(r.department) &&
          (!variant ||
            variant === "All runs" ||
            (variant === "Submitted") === r.submitted),
      )
      .map((r) => ({
        cells: [
          r.name,
          department(s, r.department),
          fmt(r.date),
          checklistProgress(r) + "%",
          r.submitted ? "Submitted" : "Outstanding",
        ],
        date: r.date,
        dept: r.department,
        url: "/checklists",
        id: r.id,
      }));
    chart = ["Submitted", "Outstanding"].map((label) => ({
      label,
      count: rows.filter((r) => r.cells[4] === label).length,
      filter: label,
    }));
  }
  if (section === "Inventory") {
    variants = ["Stock by location", "Low stock", "Stock movements"];
    if (variant === "Stock movements") {
      headings = [
        "SKU",
        "Movement",
        "Quantity",
        "Unit",
        "Source",
        "Destination",
        "Date",
      ];
      rows = s.movements
        .slice()
        .reverse()
        .map((m) => ({
          cells: [
            m.sku,
            m.kind,
            m.qty,
            s.items.find((i) => i.id === m.sku)?.unit ?? "",
            m.from,
            m.to,
            fmt(m.date),
          ],
          date: dateKey(m.date),
          url: "/inventory",
          id: m.sku,
        }));
    } else {
      headings = [
        "SKU",
        "Item",
        "Location",
        "On hand",
        "Unit",
        "Reorder at",
        "Status",
      ];
      rows = s.items
        .flatMap((i) =>
          locations.map((l) => {
            const n = stock(s, i.id, l);
            return {
              cells: [
                i.id,
                i.name,
                l,
                n,
                i.unit,
                i.threshold,
                n < i.threshold ? "Low stock" : "In stock",
              ],
              url: "/inventory",
              id: i.id,
            };
          }),
        )
        .filter((x) => variant !== "Low stock" || x.cells[6] === "Low stock");
    }
  }
  if (section === "Purchasing") {
    variants = [
      "All purchases",
      "Pending approvals",
      "Approved requests",
      "Outstanding orders",
      "Partial receipts",
      "Received orders",
    ];
    headings = [
      "Request",
      "Supplier",
      "Order",
      "Status",
      "Value (AUD)",
      "Created",
    ];
    rows = purchases
      .filter((p) =>
        variant === "Pending approvals"
          ? p.status === "Submitted"
          : variant === "Approved requests"
            ? p.status === "Approved"
            : variant === "Outstanding orders"
              ? ["Ordered", "Part received"].includes(p.status)
              : variant === "Partial receipts"
                ? p.status === "Part received"
                : variant === "Received orders"
                  ? p.status === "Received"
                  : true,
      )
      .map((p) => ({
        cells: [
          p.id,
          s.suppliers.find((x) => x.id === p.supplier)?.name ?? "",
          p.order || "—",
          p.status,
          money(total(p)),
          fmt(p.date),
        ],
        date: dateKey(p.date),
        url: "/purchasing",
        id: p.id,
      }));
  }
  if (section === "Exceptions") {
    headings = ["Exception", "Record", "Area", "Date"];
    rows = [
      ...taskRows
        .filter((t) => overdue(s, t))
        .map((t) => ({
          cells: [
            "Overdue task",
            t.title,
            department(s, t.department),
            fmt(t.due),
          ],
          date: dateKey(t.due),
          dept: t.department,
          url: "/tasks",
          id: t.id,
        })),
      ...shifts
        .filter((x) => !x.employee && x.end >= s.clock)
        .map((x) => ({
          cells: [
            "Unassigned shift",
            x.id,
            department(s, x.department),
            fmt(x.start),
          ],
          date: dateKey(x.start),
          dept: x.department,
          url: "/schedule",
          id: x.id,
        })),
      ...s.alerts
        .filter((a) => !a.closed)
        .map((a) => ({
          cells: ["Low stock", a.sku, a.location, fmt(a.opened)],
          date: dateKey(a.opened),
          url: "/inventory",
          id: a.sku,
        })),
    ];
  }
  if (section === "Audit" || section === "Automation") {
    headings = [
      "Event ID",
      "Timestamp (Melbourne)",
      "Actor",
      "Simulated role",
      "Module",
      "Entity",
      "Action",
      "Details",
    ];
    rows = events
      .filter((e) => section !== "Automation" || e.module === "Automation")
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => ({
        cells: [
          e.id,
          fmt(e.date, { dateStyle: "short", timeStyle: "short" }),
          e.actor,
          e.role,
          e.module,
          e.entity,
          e.action,
          e.details,
        ],
        date: dateKey(e.date),
        actor: e.actor,
        module: e.module,
        url: moduleLinks[e.module],
        id: e.entity,
      }));
  }
  const filtered = rows
    .filter(
      (r) =>
        matches(q, ...r.cells) &&
        (!dept || dept === r.dept) &&
        (!from || (!!r.date && r.date >= from)) &&
        (!to || (!!r.date && r.date <= to)) &&
        (!module || r.module === module) &&
        (!actor || r.actor === actor),
    )
    .sort((a, b) =>
      sort === "First column A–Z"
        ? String(a.cells[0]).localeCompare(String(b.cells[0]))
        : sort === "Date newest first"
          ? (b.date ?? "").localeCompare(a.date ?? "")
          : 0,
    );
  function clear() {
    setQ("");
    setDept("");
    setFrom("");
    setTo("");
    setModule("");
    setActor("");
    setSort("Default order");
  }
  return (
    <>
      <PageTitle
        title="Reports & analytics"
        description={
          <span className="company-identity">
            <CompanyLogo logo={s.logo} size={18} />
            <span>
              {s.name} · Explore live operational records, automation and the
              session audit trail.
            </span>
          </span>
        }
        action={
          <Action
            onClick={() =>
              exportCsv(
                section.toLowerCase(),
                headings,
                filtered.map((r) => r.cells),
              )
            }
          >
            <Download size={17} />
            Export filtered CSV
          </Action>
        }
      />
      <div className="report-tabs">
        <Tabs
          items={sections}
          active={section}
          onChange={(v) => {
            setSection(v);
            setVariant("");
            clear();
          }}
        />
      </div>
      {section === "Automation" && (
        <Panel
          title="Automation rules"
          subtitle="Rules run after successful changes. Core audit logging is always on."
          action={<Zap size={20} />}
        >
          <div className="rules">
            {Object.entries(ruleInfo).map(([id, [name, trigger, outcome]]) => (
              <div key={id} className="rule">
                <span className="metric-icon lavender">
                  <Zap size={18} />
                </span>
                <div>
                  <h3>{name}</h3>
                  <p>
                    {trigger} · {outcome}
                  </p>
                </div>
                <Badge tone={s.rules[id] ? "green" : "plum"}>
                  {s.rules[id] ? "Enabled" : "Disabled"}
                </Badge>
                {manager && (
                  <Action
                    onClick={() =>
                      send(
                        { type: "rule", id, enabled: !s.rules[id] },
                        "Automation rule updated",
                      )
                    }
                  >
                    {s.rules[id] ? "Disable" : "Enable"}
                  </Action>
                )}
              </div>
            ))}
          </div>
        </Panel>
      )}
      <Panel
        title={
          section === "Automation"
            ? "Execution history"
            : section === "Audit"
              ? "Activity timeline"
              : section + " report"
        }
        subtitle={filtered.length + " matching records"}
        action={section === "Audit" ? <History size={19} /> : undefined}
      >
        <SearchBar query={q} setQuery={setQ} clear={clear}>
          {!!variants.length && (
            <Select
              aria="Report type"
              options={variants}
              value={variant || variants[0]}
              onChange={(v) => {
                setVariant(v);
                clear();
              }}
            />
          )}
          {["People", "Tasks", "Checklists", "Exceptions"].includes(
            section,
          ) && (
            <Select
              aria="Department"
              value={dept}
              onChange={setDept}
              options={deptOptions(s, true)}
            />
          )}
          <Select
            aria="Sort report"
            options={["Default order", "First column A–Z", "Date newest first"]}
            value={sort}
            onChange={setSort}
          />
        </SearchBar>
        {(rows.some((r) => r.date) ||
          from ||
          to ||
          section === "Audit" ||
          section === "Automation") && (
          <div className="filters secondary-filters">
            <label>
              From{" "}
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              To{" "}
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            {section === "Audit" && (
              <Select
                aria="Audit module"
                value={module}
                onChange={setModule}
                options={[
                  option("", "All modules"),
                  ...new Set(events.map((e) => e.module)),
                ]}
              />
            )}{" "}
            {["Audit", "Automation"].includes(section) && (
              <Select
                aria="Audit actor"
                value={actor}
                onChange={setActor}
                options={[
                  option("", "All actors"),
                  ...new Set(events.map((e) => e.actor)),
                ]}
              />
            )}
          </div>
        )}
        {chart.length > 0 && (
          <div className="report-bars" aria-label="Report breakdown">
            {chart.map((c) => {
              const n = filtered.filter((r) =>
                r.cells.some((v) => v === c.label),
              ).length;
              return (
                <button
                  key={c.label}
                  onClick={() => setQ(q === c.filter ? "" : c.filter)}
                >
                  <span>{c.label}</span>
                  <progress max={Math.max(filtered.length, 1)} value={n} />
                  <strong>{n}</strong>
                </button>
              );
            })}
          </div>
        )}
        <Table
          head={headings}
          rows={filtered.map((r, i) => [
            <OpenRecord
              key={i}
              label={String(r.cells[0])}
              onClick={() => setDetail(r)}
            />,
            ...r.cells.slice(1),
          ])}
        />
      </Panel>
      {detail && (
        <Modal
          title={
            section === "Audit" || section === "Automation"
              ? "Event details"
              : "Report record"
          }
          close={() => setDetail(null)}
        >
          <dl className="record-dl">
            {headings.map((h, i) => (
              <div key={h}>
                <dt>{h}</dt>
                <dd>{detail.cells[i]}</dd>
              </div>
            ))}
          </dl>
          {detail.url && (
            <Action onClick={() => go(detail.url!, detail.id)}>
              Open related record <ArrowUpRight size={15} />
            </Action>
          )}
        </Modal>
      )}
    </>
  );
}

export function Settings() {
  const { s, send, go, tour, reset, notify, setUnsaved } = useDemo();
  const [industry, setIndustry] = useState(s.industry);
  const [names, setNames] = useState(s.departments.map((d) => d.name));
  const [logo, setLogo] = useState(s.logo);
  const [fileError, setFileError] = useState("");
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    setUnsaved(dirty);
    return () => setUnsaved(false);
  }, [dirty, setUnsaved]);
  const [preset, setPreset] = useState("");
  const manager = s.role === "Manager";
  async function readLogo(file: File | undefined) {
    setFileError("");
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 2_000_000
    ) {
      setFileError("Choose a PNG, JPEG or WebP image under 2 MB.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
    } catch {
      setFileError("This image could not be read.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogo(String(reader.result));
      setDirty(true);
    };
    reader.onerror = () => setFileError("This image could not be read.");
    reader.readAsDataURL(file);
  }
  return (
    <>
      <PageTitle
        title="Settings"
        description="Make the demo your own and manage how it behaves."
      />
      <div className="settings-grid">
        <Panel
          title="Business profile"
          subtitle="Personalisation applies only to this open demonstration."
        >
          {manager ? (
            <form
              className="profile-form"
              onChange={() => setDirty(true)}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                try {
                  send(
                    {
                      type: "business",
                      name: value(f, "name"),
                      industry,
                      logo,
                      departments: names,
                      tips: f.has("tips"),
                    },
                    "Business profile saved",
                  );
                  setDirty(false);
                  setFileError("");
                } catch (err) {
                  setFileError((err as Error).message);
                }
              }}
            >
              <Text
                label="Fictional business name"
                name="name"
                initial={s.name}
                max={70}
              />
              <Field label="Industry">
                <Select
                  options={industries}
                  value={industry}
                  onChange={setIndustry}
                />
              </Field>
              <p className="muted">
                Industry presets update department labels and keep existing
                records.
              </p>
              <div className="actions">
                <Select
                  aria="Industry preset"
                  options={[option("", "Choose a preset"), ...industries]}
                  value={preset}
                  onChange={setPreset}
                />
                <Action
                  disabled={!preset}
                  onClick={() => {
                    setIndustry(preset);
                    setNames(presetNames[industries.indexOf(preset)]);
                    setDirty(true);
                    notify(
                      "Preset applied to the form. Save the profile to use it.",
                    );
                  }}
                >
                  Apply preset
                </Action>
              </div>
              <div className="field-grid">
                {names.map((n, i) => (
                  <Field key={i} label={"Department " + (i + 1)}>
                    <input
                      value={n}
                      maxLength={40}
                      required
                      onChange={(e) =>
                        setNames(
                          names.map((x, j) => (i === j ? e.target.value : x)),
                        )
                      }
                    />
                  </Field>
                ))}
              </div>
              <Field label="Local logo (PNG, JPEG or WebP, up to 2 MB)">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void readLogo(e.target.files?.[0])}
                />
              </Field>
              <div className="actions">
                <span
                  className="logo-preview"
                  role="img"
                  aria-label="Fictional logo preview"
                >
                  <CompanyLogo logo={logo} size={44} />
                </span>
                {logo && (
                  <Action
                    onClick={() => {
                      setLogo("");
                      setDirty(true);
                    }}
                  >
                    Restore default logo
                  </Action>
                )}
              </div>
              <label className="check-inline">
                <input type="checkbox" name="tips" defaultChecked={s.tips} />{" "}
                Show optional business guidance
              </label>
              {fileError && (
                <p className="error" role="alert">
                  {fileError}
                </p>
              )}
              <div className="actions">
                <button type="submit" className="button primary">
                  Save profile
                </button>
                {dirty && (
                  <Action onClick={() => go("/settings")}>
                    Cancel changes
                  </Action>
                )}
              </div>
            </form>
          ) : (
            <div className="profile-form">
              <div className="company-identity">
                <CompanyLogo logo={s.logo} size={23} />
                <strong>{s.name}</strong>
              </div>
              <p>Switch to Manager View to edit the business profile.</p>
            </div>
          )}
        </Panel>
        <div className="settings-side">
          <Panel
            title="Automation"
            subtitle="Review rules and recent executions."
          >
            <div className="setting-action">
              <Action onClick={() => go("/reports", "Automation")}>
                Manage automation <ArrowUpRight size={16} />
              </Action>
            </div>
          </Panel>
          <Panel
            title="Demo controls"
            subtitle="Explore at your own pace or start over."
          >
            <div className="setting-action">
              <Action onClick={tour}>
                <Play size={16} />
                Restart guided tour
              </Action>
              <Action variant="danger" onClick={reset}>
                <RotateCcw size={16} />
                Reset demo
              </Action>
            </div>
          </Panel>
          <Panel
            title="Software provider"
            subtitle="Demo 4 · Operations & Employee Management"
          >
            <div className="setting-action">
              <a
                className="button"
                href="https://systemaura.com.au/"
                target="_blank"
                rel="noreferrer"
              >
                Contact {SOFTWARE_PROVIDER} <ArrowUpRight size={15} />
              </a>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
