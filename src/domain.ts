export const zone = "Australia/Melbourne";
export const locations = ["Main Warehouse", "Production Store"] as const;
export const statuses = ["To do", "In progress", "Blocked", "Done"] as const;
export const shiftTypes = ["Day", "Evening", "Night"] as const;
export const roles = ["Manager", "Employee"] as const;
export type Status = (typeof statuses)[number];
export type Role = (typeof roles)[number];
export type Employee = {
  id: string;
  name: string;
  department: string;
  role: string;
  status: "Active" | "Archived";
};
export type Shift = {
  id: string;
  employee: string;
  department: string;
  start: string;
  end: string;
  type: (typeof shiftTypes)[number];
  cancelled?: boolean;
};
export type Task = {
  id: string;
  title: string;
  description: string;
  department: string;
  employee: string;
  priority: "Low" | "Normal" | "High";
  due: string;
  status: Status;
  note: string;
};
export type Item = {
  id: string;
  name: string;
  category: string;
  unit: string;
  threshold: number;
  supplier: string;
};
export type Movement = {
  id: string;
  sku: string;
  from: string;
  to: string;
  qty: number;
  kind: string;
  date: string;
  reason: string;
};
export type Supplier = {
  id: string;
  name: string;
  products: string;
  contact: string;
};
export type Line = { sku: string; qty: number; cents: number };
export type Receipt = { id: string; line: number; qty: number; date: string };
export type Purchase = {
  id: string;
  requester: string;
  supplier: string;
  location: string;
  lines: Line[];
  notes: string;
  status:
    | "Draft"
    | "Submitted"
    | "Approved"
    | "Rejected"
    | "Ordered"
    | "Part received"
    | "Received";
  decision: string;
  order: string;
  receipts: Receipt[];
  date: string;
};
export type CheckItem = { label: string; required: boolean };
export type Template = {
  id: string;
  name: string;
  department: string;
  items: CheckItem[];
  archived: boolean;
};
export type Run = {
  id: string;
  template: string;
  name: string;
  department: string;
  items: CheckItem[];
  date: string;
  checked: number[];
  submitted: boolean;
};
export type Alert = {
  id: string;
  sku: string;
  location: string;
  opened: string;
  closed?: string;
};
export type Event = {
  id: string;
  date: string;
  actor: string;
  role: Role;
  module: string;
  entity: string;
  action: string;
  details: string;
};
export type Widget = { id: string; size: number };
export type State = {
  clock: string;
  seq: number;
  role: Role;
  actor: string;
  name: string;
  industry: string;
  logo: string;
  tips: boolean;
  departments: { id: string; name: string }[];
  employees: Employee[];
  shifts: Shift[];
  tasks: Task[];
  items: Item[];
  movements: Movement[];
  suppliers: Supplier[];
  purchases: Purchase[];
  templates: Template[];
  runs: Run[];
  alerts: Alert[];
  events: Event[];
  rules: Record<string, boolean>;
  widgets: Widget[];
};

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const dateKey = (date: string | Date) =>
  dayFormat.format(new Date(date));
export function addDays(day: string, amount: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
const dateTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone,
  dateStyle: "short",
  timeStyle: "medium",
});
export const local = (iso: string) =>
  dateTime.format(new Date(iso)).replace(" ", "T").slice(0, 16);
export function iso(input: string) {
  ensure(
    /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(input),
    "Enter a valid Melbourne date and time.",
  );
  const utc = Date.parse(input + "Z");
  ensure(Number.isFinite(utc), "Enter a valid Melbourne date and time.");
  for (const offset of [11, 10]) {
    const candidate = new Date(utc - offset * 3600000).toISOString();
    if (local(candidate) === input) return candidate;
  }
  throw Error("This date or time does not exist in Melbourne.");
}
const formatters = new Map<string, Intl.DateTimeFormat>();
export function fmt(
  value: string,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) {
  const key = JSON.stringify(options);
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-AU", {
      timeZone: zone,
      ...options,
    });
    formatters.set(key, formatter);
  }
  return formatter.format(
    new Date(value.length === 10 ? value + "T01:00:00Z" : value),
  );
}
export const time = (value: string) =>
  fmt(value, { hour: "numeric", minute: "2-digit" });
export const money = (cents: number) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(
    cents / 100,
  );
export const department = (s: State, id: string) =>
  s.departments.find((x) => x.id === id)?.name ?? "All departments";
export const employee = (s: State, id: string) =>
  s.employees.find((x) => x.id === id)?.name ?? "Unassigned";
export const stock = (s: State, sku: string, location: string) =>
  s.movements.reduce(
    (sum, m) =>
      sum +
      (m.sku === sku
        ? (m.to === location ? m.qty : 0) - (m.from === location ? m.qty : 0)
        : 0),
    0,
  );
export const remaining = (p: Purchase, i: number) =>
  p.lines[i].qty -
  p.receipts.filter((r) => r.line === i).reduce((sum, r) => sum + r.qty, 0);
export const total = (p: Purchase) =>
  p.lines.reduce((sum, l) => sum + l.qty * l.cents, 0);
export const overdue = (s: State, t: Task) =>
  t.status !== "Done" && t.due < s.clock;
export const todayShifts = (s: State, day = dateKey(s.clock)) =>
  s.shifts.filter(
    (x) =>
      !x.cancelled && dateKey(x.start) <= day && x.end > iso(day + "T00:00"),
  );
export const checklistProgress = (r: Run) =>
  Math.round((100 * r.checked.length) / r.items.length);
export const defaultWidgets: Widget[] = [
  "employees",
  "scheduled",
  "open",
  "coverage",
  "schedule",
  "tasks",
  "checklists",
  "activity",
  "due",
  "overdue",
  "completed",
  "low",
  "approvals",
  "orders",
  "exceptions",
  "workload",
].map((id) => ({ id, size: 1 }));
export const ruleInfo: Record<string, [string, string, string]> = {
  low: [
    "Low-stock alerts",
    "Stock falls below the reorder threshold",
    "Open one alert per SKU and location",
  ],
  tasks: [
    "Task completion",
    "A task is moved to Done",
    "Record a task completion notification",
  ],
  checklists: [
    "Checklist completion",
    "A checklist is submitted",
    "Record a checklist submission notification",
  ],
  purchasing: [
    "Order updates",
    "Stock is received against an order",
    "Record a receiving notification",
  ],
};
export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}
const lookup = <T extends { id: string }>(list: T[], id: string) => {
  const record = list.find((x) => x.id === id);
  ensure(record, "This record could not be found.");
  return record;
};
const clean = (v: string, label = "A value", max = 500) => {
  const result = v.trim();
  ensure(
    result.length > 0 && result.length <= max,
    `${label} is required and must be at most ${max} characters.`,
  );
  return result;
};
const positive = (n: number) =>
  ensure(
    Number.isSafeInteger(n) && n > 0 && n <= 1_000_000,
    "Enter a whole quantity between 1 and 1,000,000.",
  );
const locationValid = (v: string) =>
  ensure(
    locations.some((l) => l === v),
    "Choose a valid stock location.",
  );
export function nextId(s: State, prefix: string) {
  return prefix + "-" + String(++s.seq).padStart(4, "0");
}
function audit(
  s: State,
  module: string,
  entity: string,
  action: string,
  details: string,
) {
  s.events.unshift({
    id: nextId(s, "EV"),
    date: new Date().toISOString(),
    actor: s.role === "Manager" ? "Morgan Ellis" : employee(s, s.actor),
    role: s.role,
    module,
    entity,
    action,
    details,
  });
}
export function reconcile(s: State, sku?: string) {
  if (!s.rules.low) return;
  for (const item of s.items.filter((x) => !sku || x.id === sku))
    for (const loc of locations) {
      const open = s.alerts.find(
        (a) => !a.closed && a.sku === item.id && a.location === loc,
      );
      const qty = stock(s, item.id, loc);
      if (qty < item.threshold && !open) {
        s.alerts.push({
          id: nextId(s, "AL"),
          sku: item.id,
          location: loc,
          opened: s.clock,
        });
        audit(
          s,
          "Automation",
          item.id,
          "Low-stock alert opened",
          `${loc} · ${qty} ${item.unit} on hand`,
        );
      }
      if (qty >= item.threshold && open) {
        open.closed = new Date().toISOString();
        audit(s, "Automation", item.id, "Low-stock alert resolved", loc);
      }
    }
}
function move(s: State, m: Omit<Movement, "id" | "date">) {
  lookup(s.items, m.sku);
  positive(m.qty);
  if (m.from) locationValid(m.from);
  if (m.to) locationValid(m.to);
  ensure(m.from !== m.to, "Choose different source and destination locations.");
  if (m.from)
    ensure(
      stock(s, m.sku, m.from) >= m.qty,
      "Insufficient stock at the source location.",
    );
  s.movements.push({
    ...m,
    id: nextId(s, "MV"),
    date: new Date().toISOString(),
  });
  audit(
    s,
    "Inventory",
    m.sku,
    m.kind,
    `${m.qty} · ${[m.from, m.to].filter(Boolean).join(" → ")} · ${m.reason}`,
  );
  reconcile(s, m.sku);
}
export type Command =
  | { type: "role"; role: Role; actor: string }
  | { type: "employee"; record: Employee }
  | { type: "shift"; record: Shift }
  | { type: "cancelShift"; id: string }
  | { type: "task"; record: Task }
  | { type: "transition"; id: string; status: Status; note: string }
  | { type: "template"; record: Template }
  | { type: "run"; template: string; date: string }
  | { type: "check"; id: string; checked: number[]; submit: boolean }
  | {
      type: "movement";
      sku: string;
      location: string;
      destination: string;
      qty: number;
      kind: string;
      reason: string;
    }
  | { type: "supplier"; record: Supplier }
  | { type: "purchase"; record: Purchase }
  | {
      type: "purchaseAction";
      id: string;
      action: "submit" | "approve" | "reject" | "order";
      reason: string;
    }
  | {
      type: "receipt";
      id: string;
      receiptId: string;
      line: number;
      qty: number;
    }
  | { type: "rule"; id: string; enabled: boolean }
  | { type: "widgets"; widgets: Widget[] }
  | {
      type: "business";
      name: string;
      industry: string;
      logo: string;
      departments: string[];
      tips: boolean;
    };

export function apply(input: State, c: Command): State {
  const s = structuredClone(input);
  const manager = () =>
    ensure(
      s.role === "Manager",
      "Switch to Manager View to perform this action.",
    );
  const dept = (id: string) => lookup(s.departments, id);
  const active = (id: string) => {
    const e = lookup(s.employees, id);
    ensure(e.status === "Active", "Choose an active employee.");
    return e;
  };
  const access = (departmentId: string, assigned = "") =>
    ensure(
      s.role === "Manager" ||
        (assigned
          ? assigned === s.actor
          : active(s.actor).department === departmentId),
      "This record is assigned to another employee or department.",
    );
  switch (c.type) {
    case "role":
      ensure(roles.includes(c.role), "Invalid simulated role.");
      if (c.role === "Employee") active(c.actor);
      s.role = c.role;
      s.actor = c.actor;
      break;
    case "employee": {
      manager();
      const r = c.record;
      dept(r.department);
      ensure(
        ["Active", "Archived"].includes(r.status),
        "Invalid employee status.",
      );
      if (r.id) lookup(s.employees, r.id);
      if (r.status === "Archived") {
        ensure(
          !s.tasks.some((t) => t.employee === r.id && t.status !== "Done") &&
            !s.shifts.some(
              (x) => x.employee === r.id && !x.cancelled && x.end >= s.clock,
            ),
          "Reassign unfinished tasks and upcoming shifts before archiving.",
        );
      }
      const name = clean(r.name, "Name", 80);
      const role = clean(r.role, "Role", 80);
      const id = r.id || nextId(s, "EMP");
      s.employees = [
        ...s.employees.filter((x) => x.id !== id),
        { ...r, id, name, role },
      ];
      audit(
        s,
        "Team",
        id,
        r.id ? "Employee updated" : "Employee created",
        `${name} · ${r.status}`,
      );
      break;
    }
    case "shift": {
      manager();
      const r = c.record;
      dept(r.department);
      if (r.id)
        ensure(
          !lookup(s.shifts, r.id).cancelled,
          "Cancelled shifts cannot be edited.",
        );
      if (r.employee)
        ensure(
          active(r.employee).department === r.department,
          "Choose an employee in the shift department.",
        );
      ensure(
        shiftTypes.includes(r.type) &&
          Number.isFinite(Date.parse(r.start)) &&
          Number.isFinite(Date.parse(r.end)) &&
          r.end > r.start,
        "Enter valid start and end times.",
      );
      ensure(
        Date.parse(r.end) - Date.parse(r.start) <= 86400000,
        "A shift may last up to 24 hours.",
      );
      ensure(
        !r.employee ||
          !s.shifts.some(
            (x) =>
              x.id !== r.id &&
              !x.cancelled &&
              x.employee === r.employee &&
              x.start < r.end &&
              x.end > r.start,
          ),
        "This employee already has an overlapping shift.",
      );
      const id = r.id || nextId(s, "SH");
      s.shifts = [
        ...s.shifts.filter((x) => x.id !== id),
        { ...r, id, cancelled: false },
      ];
      audit(
        s,
        "Scheduling",
        id,
        r.id ? "Shift updated" : "Shift created",
        `${employee(s, r.employee)} · ${fmt(r.start)} · ${time(r.start)}–${time(r.end)}`,
      );
      break;
    }
    case "cancelShift": {
      manager();
      const shift = lookup(s.shifts, c.id);
      ensure(!shift.cancelled, "This shift is already cancelled.");
      shift.cancelled = true;
      audit(
        s,
        "Scheduling",
        shift.id,
        "Shift cancelled",
        employee(s, shift.employee),
      );
      break;
    }
    case "task": {
      manager();
      const r = c.record;
      const old = r.id ? lookup(s.tasks, r.id) : undefined;
      dept(r.department);
      if (r.employee)
        ensure(
          (r.employee === old?.employee
            ? lookup(s.employees, r.employee)
            : active(r.employee)
          ).department === r.department,
          "Choose an employee in the task department.",
        );
      ensure(
        Number.isFinite(Date.parse(r.due)) &&
          ["Low", "Normal", "High"].includes(r.priority),
        "Choose a valid due date and priority.",
      );
      const id = r.id || nextId(s, "TK");
      const title = clean(r.title, "Title", 120);
      s.tasks = [
        ...s.tasks.filter((x) => x.id !== id),
        {
          ...r,
          id,
          title,
          description: r.description.trim().slice(0, 500),
          status: old?.status ?? "To do",
          note: old?.note ?? "",
        },
      ];
      audit(
        s,
        "Tasks",
        id,
        r.id ? "Task updated" : "Task assigned",
        `${title} · ${r.employee ? employee(s, r.employee) : department(s, r.department)}`,
      );
      break;
    }
    case "transition": {
      const t = lookup(s.tasks, c.id);
      access(t.department, t.employee);
      ensure(
        statuses.includes(c.status) && c.status !== t.status,
        "Choose a different valid task status.",
      );
      ensure(
        t.status !== "Done" || c.status === "To do",
        "Reopen a completed task to To do first.",
      );
      if (c.status === "Done" || t.status === "Done")
        t.note = clean(
          c.note,
          c.status === "Done" ? "Completion note" : "Reopening reason",
        );
      const previous = t.status;
      t.status = c.status;
      audit(
        s,
        "Tasks",
        t.id,
        "Task status changed",
        `${t.title} · ${previous} → ${t.status}${c.note ? " · " + c.note.trim() : ""}`,
      );
      if (c.status === "Done" && s.rules.tasks)
        audit(s, "Automation", t.id, "Task completion notification", t.title);
      break;
    }
    case "template": {
      manager();
      const r = c.record;
      dept(r.department);
      if (r.id) lookup(s.templates, r.id);
      ensure(
        r.items.length > 0 &&
          r.items.length <= 20 &&
          r.items.some((i) => i.required),
        "Add 1–20 items, including at least one mandatory item.",
      );
      const id = r.id || nextId(s, "CT");
      s.templates = [
        ...s.templates.filter((x) => x.id !== id),
        {
          ...r,
          id,
          name: clean(r.name, "Template name", 100),
          items: r.items.map((i) => ({
            ...i,
            label: clean(i.label, "Checklist item", 120),
          })),
        },
      ];
      audit(
        s,
        "Checklists",
        id,
        r.archived ? "Template archived" : "Template saved",
        r.name,
      );
      break;
    }
    case "run": {
      manager();
      const t = lookup(s.templates, c.template);
      ensure(!t.archived, "Archived templates cannot create new runs.");
      iso(c.date + "T12:00");
      ensure(
        !s.runs.some(
          (r) =>
            r.template === t.id &&
            r.department === t.department &&
            r.date === c.date,
        ),
        "A run already exists for this template, department and date.",
      );
      const id = nextId(s, "CL");
      s.runs.push({
        id,
        template: t.id,
        name: t.name,
        items: structuredClone(t.items),
        department: t.department,
        date: c.date,
        checked: [],
        submitted: false,
      });
      audit(s, "Checklists", id, "Checklist run created", t.name);
      break;
    }
    case "check": {
      const r = lookup(s.runs, c.id);
      access(r.department);
      ensure(!r.submitted, "This checklist has already been submitted.");
      const checked = [...new Set(c.checked)];
      ensure(
        checked.every(
          (i) => Number.isInteger(i) && i >= 0 && i < r.items.length,
        ),
        "Invalid checklist item.",
      );
      if (c.submit)
        ensure(
          r.items.every((item, i) => !item.required || checked.includes(i)),
          "Complete every mandatory item before submitting.",
        );
      r.checked = checked;
      r.submitted = c.submit;
      audit(
        s,
        "Checklists",
        r.id,
        c.submit ? "Checklist submitted" : "Checklist progress saved",
        r.name,
      );
      if (c.submit && s.rules.checklists)
        audit(
          s,
          "Automation",
          r.id,
          "Checklist submission notification",
          r.name,
        );
      break;
    }
    case "movement": {
      manager();
      const { kind, sku, qty, location, destination } = c;
      locationValid(location);
      if (kind === "Stock transferred") locationValid(destination);
      ensure(
        [
          "Stock received",
          "Stock issued",
          "Stock transferred",
          "Positive adjustment",
          "Negative adjustment",
        ].includes(kind),
        "Invalid movement type.",
      );
      const out = [
        "Stock issued",
        "Stock transferred",
        "Negative adjustment",
      ].includes(kind);
      move(s, {
        sku,
        qty,
        kind,
        from: out ? location : "",
        to: kind === "Stock transferred" ? destination : out ? "" : location,
        reason: kind.includes("adjustment")
          ? clean(c.reason, "Adjustment reason")
          : c.reason.trim().slice(0, 500),
      });
      break;
    }
    case "supplier": {
      manager();
      const r = c.record;
      if (r.id) lookup(s.suppliers, r.id);
      const id = r.id || nextId(s, "SUP");
      s.suppliers = [
        ...s.suppliers.filter((x) => x.id !== id),
        {
          ...r,
          id,
          name: clean(r.name, "Supplier name", 100),
          products: clean(r.products, "Products"),
          contact: r.contact.trim().slice(0, 120),
        },
      ];
      audit(s, "Purchasing", id, "Supplier saved", r.name);
      break;
    }
    case "purchase": {
      const r = c.record;
      const prior = r.id ? lookup(s.purchases, r.id) : undefined;
      ensure(
        !prior ||
          (prior.status === "Draft" &&
            (s.role === "Manager" || prior.requester === s.actor)),
        "Only accessible draft requests may be edited.",
      );
      if (s.role === "Employee") active(s.actor);
      lookup(s.suppliers, r.supplier);
      locationValid(r.location);
      ensure(
        r.lines.length > 0 && r.lines.length <= 20,
        "Add between 1 and 20 purchase lines.",
      );
      for (const l of r.lines) {
        lookup(s.items, l.sku);
        positive(l.qty);
        ensure(
          Number.isSafeInteger(l.cents) && l.cents > 0 && l.cents <= 10000000,
          "Enter a unit price between $0.01 and $100,000.00.",
        );
      }
      const id = r.id || nextId(s, "PR");
      s.purchases = [
        ...s.purchases.filter((p) => p.id !== id),
        {
          ...r,
          id,
          requester:
            prior?.requester ?? (s.role === "Employee" ? s.actor : "manager"),
          notes: r.notes.trim().slice(0, 500),
          status: "Draft",
          order: "",
          receipts: [],
          decision: "",
          date: prior?.date ?? new Date().toISOString(),
        },
      ];
      audit(s, "Purchasing", id, "Purchase draft saved", money(total(r)));
      break;
    }
    case "purchaseAction": {
      const r = lookup(s.purchases, c.id);
      if (c.action !== "submit") manager();
      const previous = r.status;
      if (c.action === "submit") {
        ensure(
          r.status === "Draft" &&
            (s.role === "Manager" || r.requester === s.actor),
          "Only accessible drafts can be submitted.",
        );
        r.status = "Submitted";
      } else if (c.action === "approve" || c.action === "reject") {
        ensure(
          r.status === "Submitted",
          "Only submitted requests can be decided.",
        );
        r.status = c.action === "approve" ? "Approved" : "Rejected";
        r.decision =
          c.action === "reject"
            ? clean(c.reason, "Rejection reason")
            : "Approved by Morgan Ellis";
      } else {
        ensure(
          c.action === "order" && r.status === "Approved" && !r.order,
          "An approved request may generate only one order.",
        );
        r.order = nextId(s, "PO");
        r.status = "Ordered";
      }
      audit(
        s,
        "Purchasing",
        r.id,
        "Purchase " + c.action,
        `${previous} → ${r.status}${r.order ? " · " + r.order : ""}${r.decision ? " · " + r.decision : ""}`,
      );
      break;
    }
    case "receipt": {
      manager();
      const r = lookup(s.purchases, c.id);
      const id = clean(c.receiptId, "Receipt ID", 80);
      ensure(
        !s.purchases.some((p) => p.receipts.some((x) => x.id === id)),
        "This receipt ID has already been used.",
      );
      ensure(
        r.status === "Ordered" || r.status === "Part received",
        "Only outstanding orders can receive goods.",
      );
      ensure(
        Number.isInteger(c.line) && !!r.lines[c.line],
        "Choose a valid order line.",
      );
      positive(c.qty);
      ensure(
        c.qty <= remaining(r, c.line),
        "Quantity exceeds what remains on this order line.",
      );
      r.receipts.push({
        id,
        line: c.line,
        qty: c.qty,
        date: new Date().toISOString(),
      });
      r.status = r.lines.every((_, i) => remaining(r, i) === 0)
        ? "Received"
        : "Part received";
      move(s, {
        sku: r.lines[c.line].sku,
        qty: c.qty,
        from: "",
        to: r.location,
        kind: "Stock received",
        reason: `${r.order} · ${id}`,
      });
      audit(
        s,
        "Purchasing",
        r.id,
        "Goods received",
        `${id} · ${c.qty} units · ${r.status}`,
      );
      if (s.rules.purchasing)
        audit(s, "Automation", r.id, "Order update notification", r.status);
      break;
    }
    case "rule":
      manager();
      ensure(Object.hasOwn(ruleInfo, c.id), "Unknown automation rule.");
      ensure(
        s.rules[c.id] !== c.enabled,
        "This rule already has that setting.",
      );
      s.rules[c.id] = c.enabled;
      audit(
        s,
        "Automation",
        c.id,
        c.enabled ? "Rule enabled" : "Rule disabled",
        ruleInfo[c.id][0],
      );
      if (c.id === "low" && c.enabled) reconcile(s);
      break;
    case "widgets":
      ensure(
        new Set(c.widgets.map((w) => w.id)).size === c.widgets.length &&
          c.widgets.every((w) => [1, 2].includes(w.size)),
        "Invalid dashboard layout.",
      );
      s.widgets = c.widgets;
      audit(
        s,
        "Settings",
        "dashboard",
        "Dashboard layout updated",
        `${c.widgets.length} widgets`,
      );
      break;
    case "business":
      manager();
      s.name = clean(c.name, "Business name", 70);
      s.industry = clean(c.industry, "Industry", 60);
      ensure(
        !c.logo ||
          (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(
            c.logo,
          ) &&
            c.logo.length < 2_800_000),
        "Choose a PNG, JPEG or WebP logo under 2 MB.",
      );
      ensure(
        c.departments.length === s.departments.length,
        "All department names are required.",
      );
      const names = c.departments.map((n) => clean(n, "Department name", 40));
      ensure(
        new Set(names.map((n) => n.toLowerCase())).size === names.length,
        "Use distinct department names.",
      );
      s.departments = s.departments.map((d, i) => ({ ...d, name: names[i] }));
      s.logo = c.logo;
      s.tips = c.tips;
      audit(s, "Settings", "business", "Business profile updated", s.name);
      break;
  }
  return s;
}
