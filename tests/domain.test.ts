import assert from "node:assert/strict";
import { test } from "node:test";
import {
  apply,
  dateKey,
  iso,
  locations,
  reconcile,
  remaining,
  stock,
  type Purchase,
  type State,
} from "../src/domain";
import { seed } from "../src/fixtures";
import { validateTheme } from "../src/integrations";
const init = () => seed("2026-04-16T01:00:00.000Z");
const local = locations[0];
const balance = (s: State, loc: string = local) => stock(s, "BRK-100", loc);
const issue = (s: State, qty: number) =>
  apply(s, {
    type: "movement",
    sku: "BRK-100",
    location: local,
    destination: "",
    qty,
    kind: "Stock issued",
    reason: "",
  });

test("exact fixture counts and linked opening receipts", () => {
  const s = init();
  assert.deepEqual(
    [
      s.employees.length,
      s.departments.length,
      s.tasks.length,
      s.templates.length,
      s.runs.length,
      s.items.length,
      locations.length,
      s.suppliers.length,
      s.purchases.length,
      s.movements.length,
    ],
    [16, 4, 24, 6, 12, 35, 2, 8, 10, 60],
  );
  assert.equal(balance(s), 15);
  for (const p of s.purchases)
    for (const r of p.receipts)
      assert.ok(
        s.movements.some(
          (m) =>
            m.sku === p.lines[r.line].sku &&
            m.qty === r.qty &&
            m.to === p.location &&
            m.reason.includes(r.id),
        ),
      );
  for (const i of s.items)
    for (const l of locations) assert.ok(stock(s, i.id, l) >= 0);
});
test("assign, simulated employee completion, reopen reason, audit and permissions", () => {
  let s = init();
  const e = s.employees[0];
  s = apply(s, {
    type: "task",
    record: {
      id: "",
      title: "Inspect line",
      description: "",
      department: e.department,
      employee: e.id,
      priority: "High",
      due: iso("2026-04-16T15:00"),
      status: "Done",
      note: "Ignored",
    },
  });
  const task = s.tasks.at(-1)!;
  assert.equal(task.status, "To do");
  s = apply(s, { type: "role", role: "Employee", actor: e.id });
  assert.throws(() => issue(s, 1), /Manager/);
  assert.throws(
    () =>
      apply(s, { type: "transition", id: task.id, status: "Done", note: " " }),
    /Completion note/,
  );
  s = apply(s, {
    type: "transition",
    id: task.id,
    status: "Done",
    note: "Checked guards",
  });
  assert.equal(s.tasks.at(-1)?.note, "Checked guards");
  assert.ok(
    s.events.some(
      (event) =>
        event.entity === task.id &&
        event.actor === e.name &&
        event.action === "Task status changed",
    ),
  );
  assert.throws(
    () =>
      apply(s, {
        type: "transition",
        id: task.id,
        status: "Blocked",
        note: "Reason",
      }),
    /Reopen/,
  );
  assert.throws(
    () =>
      apply(s, { type: "transition", id: task.id, status: "To do", note: "" }),
    /Reopening reason/,
  );
});
test("mandatory checklist, snapshot, duplicate runs and repeat submission", () => {
  let s = init();
  const r = s.runs.find((r) => !r.submitted)!;
  assert.throws(
    () => apply(s, { type: "run", template: r.template, date: r.date }),
    /already exists/,
  );
  const template = s.templates.find((t) => t.id === r.template)!;
  s = apply(s, {
    type: "template",
    record: { ...template, items: [{ label: "Replacement", required: true }] },
  });
  assert.deepEqual(s.runs.find((x) => x.id === r.id)?.items, r.items);
  const e = s.employees.find((x) => x.department === r.department)!;
  s = apply(s, { type: "role", role: "Employee", actor: e.id });
  assert.throws(
    () => apply(s, { type: "check", id: r.id, checked: [0], submit: true }),
    /mandatory/,
  );
  s = apply(s, { type: "check", id: r.id, checked: [0, 1, 2], submit: true });
  assert.throws(
    () =>
      apply(s, { type: "check", id: r.id, checked: [0, 1, 2], submit: true }),
    /already been submitted/,
  );
});
test("BRK-100 alert, approval, partial receipts, ledger and atomic transfer", () => {
  let s = issue(init(), 7);
  const alerts = () =>
    s.alerts.filter(
      (x) => x.sku === "BRK-100" && x.location === local && !x.closed,
    );
  assert.equal(balance(s), 8);
  assert.equal(alerts().length, 1);
  reconcile(s, "BRK-100");
  assert.equal(alerts().length, 1);
  const draft: Purchase = {
    id: "",
    requester: "",
    supplier: s.suppliers[0].id,
    location: local,
    lines: [{ sku: "BRK-100", qty: 20, cents: 475 }],
    notes: "",
    status: "Draft",
    decision: "",
    order: "",
    receipts: [],
    date: "",
  };
  s = apply(s, { type: "role", role: "Employee", actor: s.employees[0].id });
  s = apply(s, { type: "purchase", record: draft });
  const id = s.purchases.at(-1)!.id;
  s = apply(s, { type: "purchaseAction", action: "submit", id, reason: "" });
  assert.throws(
    () =>
      apply(s, { type: "purchaseAction", action: "approve", id, reason: "" }),
    /Manager/,
  );
  s = apply(s, { type: "role", role: "Manager", actor: s.actor });
  s = apply(s, { type: "purchaseAction", action: "approve", id, reason: "" });
  s = apply(s, { type: "purchaseAction", action: "order", id, reason: "" });
  assert.throws(
    () => apply(s, { type: "purchaseAction", action: "order", id, reason: "" }),
    /only one/,
  );
  s = apply(s, { type: "receipt", id, receiptId: "RC-TEST", line: 0, qty: 12 });
  assert.equal(balance(s), 20);
  assert.equal(alerts().length, 0);
  assert.equal(s.purchases.at(-1)?.status, "Part received");
  assert.equal(remaining(s.purchases.at(-1)!, 0), 8);
  const snapshot = structuredClone(s);
  assert.throws(
    () =>
      apply(s, { type: "receipt", id, receiptId: "RC-TEST", line: 0, qty: 8 }),
    /already been used/,
  );
  assert.throws(
    () =>
      apply(s, { type: "receipt", id, receiptId: "RC-NEW", line: 0, qty: 9 }),
    /remains/,
  );
  assert.deepEqual(s, snapshot);
  s = apply(s, { type: "receipt", id, receiptId: "RC-NEW", line: 0, qty: 8 });
  assert.equal(balance(s), 28);
  assert.equal(s.purchases.at(-1)?.status, "Received");
  assert.equal(remaining(s.purchases.at(-1)!, 0), 0);
  for (const n of [29, 0, -2, 2.5, NaN, Infinity])
    assert.throws(() => issue(s, n));
  const other = balance(s, locations[1]),
    prev = s.movements.length;
  assert.throws(() =>
    apply(s, {
      type: "movement",
      sku: "BRK-100",
      location: local,
      destination: "fake",
      qty: 5,
      kind: "Stock transferred",
      reason: "",
    }),
  );
  assert.equal(s.movements.length, prev);
  s = apply(s, {
    type: "movement",
    sku: "BRK-100",
    location: local,
    destination: locations[1],
    qty: 5,
    kind: "Stock transferred",
    reason: "",
  });
  assert.equal(balance(s), 23);
  assert.equal(balance(s, locations[1]), other + 5);
  assert.equal(s.movements.length, prev + 1);
});
test("multiline receipt and low-stock disable/enable/reopen", () => {
  let s = init();
  s = apply(s, { type: "rule", id: "low", enabled: false });
  s = issue(s, 7);
  assert.equal(
    s.alerts.filter((a) => !a.closed && a.sku === "BRK-100").length,
    0,
  );
  s = apply(s, { type: "rule", id: "low", enabled: true });
  assert.equal(
    s.alerts.filter((a) => !a.closed && a.sku === "BRK-100").length,
    1,
  );
  const p = s.purchases.find((p) => p.status === "Ordered")!;
  p.lines.push({ sku: "BRK-100", qty: 3, cents: 100 });
  s = apply(s, { type: "receipt", id: p.id, receiptId: "A", line: 0, qty: 20 });
  assert.equal(s.purchases.find((x) => x.id === p.id)?.status, "Part received");
  s = apply(s, { type: "receipt", id: p.id, receiptId: "B", line: 1, qty: 3 });
  assert.equal(s.purchases.find((x) => x.id === p.id)?.status, "Received");
  assert.equal(
    s.alerts.filter((a) => !a.closed && a.sku === "BRK-100").length,
    0,
  );
  s = issue(s, 2);
  assert.equal(s.alerts.filter((a) => a.sku === "BRK-100").length, 2);
});
test("overnight conflicts, invalid references and Melbourne dates", () => {
  let s = init();
  const e = s.employees[0];
  const shift = {
    id: "",
    employee: e.id,
    department: e.department,
    start: iso("2026-06-20T22:00"),
    end: iso("2026-06-21T06:00"),
    type: "Night" as const,
  };
  s = apply(s, { type: "shift", record: shift });
  assert.equal(dateKey(s.shifts.at(-1)!.end), "2026-06-21");
  assert.throws(
    () =>
      apply(s, {
        type: "shift",
        record: {
          ...shift,
          start: iso("2026-06-21T05:00"),
          end: iso("2026-06-21T08:00"),
        },
      }),
    /overlapping/,
  );
  assert.throws(
    () =>
      apply(s, { type: "shift", record: { ...shift, employee: "invalid" } }),
    /not be found/,
  );
  assert.throws(() => iso("2026-02-30T10:00"), /exist/);
  assert.throws(() => iso("2026-10-04T02:30"), /exist/);
});
test("branding accepts only versioned and legible tokens", () => {
  assert.deepEqual(
    validateTheme({ version: 1, name: "Systemaura", accent: "#653866" }),
    { version: 1, name: "Systemaura", accent: "#653866" },
  );
  assert.equal(
    validateTheme({ version: 2, name: "Systemaura", accent: "#653866" }),
    null,
  );
  assert.equal(
    validateTheme({ version: 1, name: "Systemaura", accent: "#ffffff" }),
    null,
  );
  assert.equal(
    validateTheme({
      version: 1,
      name: "Systemaura",
      accent: "url(https://example.com)",
    }),
    null,
  );
});
