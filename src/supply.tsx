"use client";
import { CompanyLogo } from "./company";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Package,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { useDemo } from "./context";
import {
  employee,
  fmt,
  locations,
  money,
  remaining,
  stock,
  total,
  type Line,
  type Purchase,
  type Supplier,
} from "./domain";
import {
  Action,
  Badge,
  Field,
  Modal,
  Notes,
  Numeric,
  OpenRecord,
  PageTitle,
  Panel,
  SearchBar,
  Select,
  Table,
  Tabs,
  Text,
  matches,
  number,
  option,
  value,
} from "./ui";

const movementTypes = [
  "Stock received",
  "Stock issued",
  "Stock transferred",
  "Positive adjustment",
  "Negative adjustment",
];
const purchaseStatuses = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Ordered",
  "Part received",
  "Received",
];
const stockTone = (qty: number, t: number) => (qty < t ? "peach" : "green");
const purchaseTone = (status: string) =>
  ["Approved", "Received"].includes(status)
    ? "green"
    : ["Submitted", "Part received"].includes(status)
      ? "pink"
      : status === "Rejected"
        ? "peach"
        : "plum";
const skuOptions = (s: ReturnType<typeof useDemo>["s"]) =>
  s.items.map((x) => option(x.id, x.id + " · " + x.name));

export function Inventory() {
  const { s, send, go, filter } = useDemo();
  const [tab, setTab] = useState(
    filter.startsWith("Alerts") ? "Alerts" : "Stock",
  );
  const [q, setQ] = useState(
    filter.startsWith("Search|") ? filter.split("|")[1] : "",
  );
  const [loc, setLoc] = useState("");
  const [low, setLow] = useState("");
  const [sort, setSort] = useState("SKU");
  const [detail, setDetail] = useState(
    s.items.some((x) => x.id === filter) ? filter : "",
  );
  const [movement, setMovement] = useState("");
  const manager = s.role === "Manager";
  const [kind, setKind] = useState(movementTypes[0]);
  const [sku, setSku] = useState("");
  const rows = s.items
    .flatMap((i) => locations.map((l) => ({ i, l, qty: stock(s, i.id, l) })))
    .filter(
      ({ i, l, qty }) =>
        (!loc || l === loc) &&
        (!low ||
          (low === "Low stock" ? qty < i.threshold : qty >= i.threshold)) &&
        matches(q, i.id, i.name, i.category, l),
    )
    .sort((a, b) =>
      sort === "Lowest stock"
        ? a.qty - b.qty
        : sort === "Item name"
          ? a.i.name.localeCompare(b.i.name)
          : a.i.id.localeCompare(b.i.id),
    );
  const alerts = s.alerts.filter(
    (a) =>
      !a.closed &&
      (!loc || loc === a.location) &&
      matches(
        q,
        a.sku,
        s.items.find((i) => i.id === a.sku)?.name ?? "",
        a.location,
      ),
  );
  const movements = s.movements
    .filter(
      (m) =>
        (!loc || [m.from, m.to].includes(loc)) &&
        matches(q, m.sku, m.kind, m.reason),
    )
    .slice()
    .reverse();
  const record = s.items.find((i) => i.id === detail);
  const summary = [
    ["Inventory SKUs", s.items.length],
    ["Stock locations", locations.length],
    ["Open low-stock alerts", s.alerts.filter((a) => !a.closed).length],
  ];
  const start = (id = s.items[0].id) => {
    setSku(id);
    setKind(movementTypes[0]);
    setMovement(id);
  };
  return (
    <>
      <PageTitle
        title="Inventory"
        description="Track stock across both locations and investigate movement history."
        action={
          manager && (
            <Action variant="primary" onClick={() => start()}>
              <ArrowLeftRight size={17} />
              Record movement
            </Action>
          )
        }
      />
      <div className="stats-grid supply-stats">
        {summary.map(([label, n]) => (
          <div className="stat" key={label}>
            <span className="metric-icon lavender">
              <Package size={19} />
            </span>
            <span>{label}</span>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <Panel
        title="Stock control"
        subtitle="Balances calculated from the stock ledger"
        action={
          <Tabs
            items={["Stock", "Alerts", "Movements"]}
            active={tab}
            onChange={setTab}
          />
        }
      >
        <SearchBar
          query={q}
          setQuery={setQ}
          clear={() => {
            setQ("");
            setLoc("");
            setLow("");
            setSort("SKU");
          }}
        >
          <Select
            aria="Stock location"
            value={loc}
            onChange={setLoc}
            options={[option("", "All locations"), ...locations]}
          />
          {tab === "Stock" && (
            <>
              <Select
                aria="Stock status"
                value={low}
                onChange={setLow}
                options={[
                  option("", "All stock statuses"),
                  "Low stock",
                  "Healthy stock",
                ]}
              />
              <Select
                aria="Sort stock"
                value={sort}
                onChange={setSort}
                options={["SKU", "Lowest stock", "Item name"]}
              />
            </>
          )}
        </SearchBar>
        {tab === "Stock" && (
          <Table
            head={[
              "Item",
              "Category",
              "Location",
              "On hand",
              "Reorder at",
              "Status",
            ]}
            rows={rows.map(({ i, l, qty }) => [
              <div key={i.id}>
                <OpenRecord label={i.name} onClick={() => setDetail(i.id)} />
                <small className="muted block">{i.id}</small>
              </div>,
              i.category,
              l,
              qty + " " + i.unit,
              i.threshold + " " + i.unit,
              <Badge tone={stockTone(qty, i.threshold)} key="status">
                {qty < i.threshold ? "Low stock" : "In stock"}
              </Badge>,
            ])}
          />
        )}
        {tab === "Alerts" && (
          <Table
            head={[
              "SKU",
              "Item",
              "Location",
              "On hand",
              "Reorder at",
              "Action",
            ]}
            rows={alerts.map((a) => {
              const i = s.items.find((x) => x.id === a.sku)!;
              return [
                <OpenRecord
                  key={a.id}
                  label={a.sku}
                  onClick={() => setDetail(a.sku)}
                />,
                i.name,
                a.location,
                stock(s, a.sku, a.location) + " " + i.unit,
                i.threshold,
                <Action
                  key="request"
                  onClick={() =>
                    go("/purchasing", "new|" + a.sku + "|" + a.location)
                  }
                >
                  Create request
                </Action>,
              ];
            })}
          />
        )}
        {tab === "Movements" && <MovementTable movements={movements} />}
      </Panel>
      {s.tips && (
        <details className="tip">
          <summary>How stock alerts work</summary>
          <p>
            An alert opens when the location balance is strictly below the
            reorder threshold. It resolves at or above that threshold. Disabling
            the rule pauses alert changes until it is re-enabled.
          </p>
        </details>
      )}
      {!manager && (
        <p className="tip">
          <AlertTriangle size={15} /> Switch to Manager View to record stock
          movements.
        </p>
      )}
      {record && !movement && (
        <Modal title={record.name} close={() => setDetail("")}>
          <p>
            {record.id} · {record.category} · {record.unit}
          </p>
          <Table
            head={["Location", "On hand", "Reorder at"]}
            rows={locations.map((l) => [
              l,
              stock(s, record.id, l),
              record.threshold,
            ])}
          />
          <div className="actions">
            {manager && (
              <Action onClick={() => start(record.id)}>Record movement</Action>
            )}
            <Action
              onClick={() =>
                go(
                  "/purchasing",
                  "new|" + record.id + "|" + (loc || locations[0]),
                )
              }
            >
              Create purchase request
            </Action>
          </div>
          <h3>Movement history</h3>
          <MovementTable
            movements={s.movements
              .filter((m) => m.sku === record.id)
              .slice()
              .reverse()}
          />
        </Modal>
      )}
      {movement && (
        <Modal
          title="Record stock movement"
          close={() => setMovement("")}
          submit={(f) =>
            send(
              {
                type: "movement",
                sku,
                location: value(f, "location"),
                destination: value(f, "destination"),
                qty: number(f, "qty"),
                kind,
                reason: value(f, "reason"),
              },
              "Stock movement recorded",
            )
          }
          submitLabel="Record movement"
        >
          <Field label="Movement type">
            <Select options={movementTypes} value={kind} onChange={setKind} />
          </Field>
          <Field label="Inventory item">
            <Select options={skuOptions(s)} value={sku} onChange={setSku} />
          </Field>
          <Field
            label={
              kind === "Stock transferred"
                ? "Source location"
                : "Stock location"
            }
          >
            <Select
              name="location"
              options={[...locations]}
              value={loc || locations[0]}
            />
          </Field>
          {kind === "Stock transferred" && (
            <Field label="Destination location">
              <Select
                name="destination"
                options={[...locations]}
                value={locations[1]}
              />
            </Field>
          )}
          <Numeric
            label={
              "Quantity (" +
              (s.items.find((i) => i.id === sku)?.unit ?? "units") +
              ")"
            }
            name="qty"
          />
          <Notes
            label={
              kind.includes("adjustment")
                ? "Adjustment reason"
                : "Reference or note"
            }
            name="reason"
            required={kind.includes("adjustment")}
          />
        </Modal>
      )}
    </>
  );
}
function MovementTable({
  movements,
}: {
  movements: ReturnType<typeof useDemo>["s"]["movements"];
}) {
  const { s } = useDemo();
  return (
    <Table
      head={["Movement", "SKU", "Quantity", "From", "To", "Date", "Reference"]}
      rows={movements.map((m) => [
        <span key={m.id}>
          {m.kind}
          <small className="block muted">{m.id}</small>
        </span>,
        m.sku,
        m.qty + " " + (s.items.find((i) => i.id === m.sku)?.unit ?? ""),
        m.from || "—",
        m.to || "—",
        fmt(m.date),
        m.reason || "—",
      ])}
    />
  );
}

export function Purchasing() {
  const { s, send, filter } = useDemo();
  const pieces = filter.split("|");
  const newSku = s.items.find((i) => i.id === pieces[1]);
  const manager = s.role === "Manager";
  const [tab, setTab] = useState(
    pieces[0] === "Orders"
      ? "Orders"
      : pieces[0].startsWith("SUP-")
        ? "Suppliers"
        : "Requests",
  );
  const [q, setQ] = useState("");
  const [st, setSt] = useState(
    purchaseStatuses.includes(pieces[0]) ? pieces[0] : "",
  );
  const [supplier, setSupplier] = useState("");
  const [sort, setSort] = useState("Newest first");
  const [detail, setDetail] = useState(
    pieces[0].startsWith("PR-") ? pieces[0] : "",
  );
  const [supplierId, setSupplierId] = useState(
    pieces[0].startsWith("SUP-") ? pieces[0] : "",
  );
  const [edit, setEdit] = useState<Purchase | null>(
    pieces[0] === "new"
      ? makePurchase(newSku?.id, newSku?.supplier, pieces[2])
      : null,
  );
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [action, setAction] = useState<
    "approve" | "reject" | "submit" | "order" | "receipt" | "document" | null
  >(null);
  const supplierName = (id: string) =>
    s.suppliers.find((x) => x.id === id)?.name ?? "Unknown supplier";
  const accessible = (p: Purchase) => manager || p.requester === s.actor;
  const shown = s.purchases
    .filter(
      (p) =>
        accessible(p) &&
        (!st || p.status === st) &&
        (!supplier || p.supplier === supplier) &&
        (tab !== "Orders" || !!p.order) &&
        matches(
          q,
          p.id,
          p.order,
          supplierName(p.supplier),
          p.notes,
          ...p.lines.map((l) => l.sku),
        ),
    )
    .sort((a, b) =>
      sort === "Highest value"
        ? total(b) - total(a)
        : sort === "Oldest first"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
    );
  const selected = s.purchases.find((p) => p.id === detail && accessible(p));
  const supplierRecord = s.suppliers.find((x) => x.id === supplierId);
  const needed = s.purchases.filter(
    (p) => accessible(p) && p.status === "Submitted",
  ).length;
  const open = s.purchases.filter(
    (p) => accessible(p) && ["Ordered", "Part received"].includes(p.status),
  ).length;
  const requester = (id: string) =>
    id === "manager" ? "Morgan Ellis" : employee(s, id);
  const orderRows = (records: Purchase[]) =>
    records.map((p) => [
      <OpenRecord
        key={p.id}
        label={tab === "Orders" ? p.order : p.id}
        onClick={() => {
          setSupplierId("");
          setDetail(p.id);
        }}
      />,
      supplierName(p.supplier),
      requester(p.requester),
      fmt(p.date),
      money(total(p)),
      <Badge key="status" tone={purchaseTone(p.status)}>
        {p.status}
      </Badge>,
    ]);
  return (
    <>
      <PageTitle
        title="Purchasing"
        description="Manage suppliers, approvals and incoming stock."
        action={
          <>
            {manager && tab === "Suppliers" && (
              <Action
                onClick={() =>
                  setEditSupplier({
                    id: "",
                    name: "",
                    products: "",
                    contact: "",
                  })
                }
              >
                Add supplier
              </Action>
            )}
            <Action variant="primary" onClick={() => setEdit(makePurchase())}>
              <Plus size={17} />
              New purchase request
            </Action>
          </>
        }
      />
      <div className="stats-grid supply-stats">
        {[
          ["Pending approvals", needed],
          ["Outstanding orders", open],
          ["Suppliers", s.suppliers.length],
        ].map(([label, n]) => (
          <button
            className="stat stat-button"
            key={label}
            onClick={() => {
              setTab(
                label === "Suppliers"
                  ? "Suppliers"
                  : label === "Outstanding orders"
                    ? "Orders"
                    : "Requests",
              );
              setSt(label === "Pending approvals" ? "Submitted" : "");
              setQ("");
              setSupplier("");
            }}
          >
            <span className="metric-icon lavender">
              <ShoppingBag size={19} />
            </span>
            <span>{label}</span>
            <strong>{n}</strong>
          </button>
        ))}
      </div>
      <Panel
        title="Purchasing workspace"
        subtitle="All purchasing activity is simulated."
        action={
          <Tabs
            items={["Requests", "Orders", "Suppliers"]}
            active={tab}
            onChange={(v) => {
              setTab(v);
              setSt("");
              setQ("");
              setSupplier("");
              setSort("Newest first");
            }}
          />
        }
      >
        <SearchBar
          query={q}
          setQuery={setQ}
          clear={() => {
            setQ("");
            setSt("");
            setSupplier("");
            setSort("Newest first");
          }}
        >
          {tab !== "Suppliers" ? (
            <>
              <Select
                aria="Purchase status"
                options={[
                  option("", "All statuses"),
                  ...(tab === "Orders"
                    ? purchaseStatuses.slice(4)
                    : purchaseStatuses),
                ]}
                value={st}
                onChange={setSt}
              />
              <Select
                aria="Supplier"
                options={[
                  option("", "All suppliers"),
                  ...s.suppliers.map((x) => option(x.id, x.name)),
                ]}
                value={supplier}
                onChange={setSupplier}
              />
              <Select
                aria="Sort purchases"
                options={["Newest first", "Oldest first", "Highest value"]}
                value={sort}
                onChange={setSort}
              />
            </>
          ) : (
            <Select
              aria="Sort suppliers"
              options={["Newest first", "Name A–Z", "Name Z–A"]}
              value={sort}
              onChange={setSort}
            />
          )}
        </SearchBar>
        {tab === "Suppliers" ? (
          <Table
            head={["Supplier", "Products", "Fictional contact", "Requests"]}
            rows={s.suppliers
              .filter((x) => matches(q, x.name, x.products, x.id))
              .sort((a, b) =>
                sort === "Name Z–A"
                  ? b.name.localeCompare(a.name)
                  : sort === "Name A–Z"
                    ? a.name.localeCompare(b.name)
                    : b.id.localeCompare(a.id),
              )
              .map((x) => [
                <OpenRecord
                  key={x.id}
                  label={x.name}
                  onClick={() => setSupplierId(x.id)}
                />,
                x.products,
                x.contact || "—",
                s.purchases.filter((p) => p.supplier === x.id && accessible(p))
                  .length,
              ])}
          />
        ) : (
          <Table
            head={[
              tab === "Orders" ? "Order" : "Request",
              "Supplier",
              "Requester",
              "Created",
              "Value (AUD)",
              "Status",
            ]}
            rows={orderRows(shown)}
          />
        )}
      </Panel>
      {s.tips && (
        <details className="tip">
          <summary>Why approval workflows help</summary>
          <p>
            Separating requests, decisions and receipts gives teams visibility
            over purchasing commitments and keeps stock records accurate.
          </p>
        </details>
      )}
      {selected && !edit && !action && (
        <Modal
          title={selected.order || selected.id}
          close={() => setDetail("")}
        >
          <div className="detail-heading">
            <strong>{supplierName(selected.supplier)}</strong>
            <Badge tone={purchaseTone(selected.status)}>
              {selected.status}
            </Badge>
          </div>
          <p>
            {selected.id} · {requester(selected.requester)} ·{" "}
            {selected.location}
          </p>
          <p>{selected.notes}</p>
          {selected.decision && (
            <p>
              <b>Decision</b> {selected.decision}
            </p>
          )}
          <Table
            head={["SKU", "Ordered", "Unit price", "Remaining"]}
            rows={selected.lines.map((l, i) => [
              l.sku,
              l.qty,
              money(l.cents),
              remaining(selected, i),
            ])}
          />
          <p>
            <strong>Total {money(total(selected))} AUD</strong>
          </p>
          <div className="actions">
            {selected.status === "Draft" && (
              <>
                <Action onClick={() => setEdit(selected)}>Edit draft</Action>
                <Action variant="primary" onClick={() => setAction("submit")}>
                  Submit request
                </Action>
              </>
            )}
            {selected.status === "Submitted" && manager && (
              <>
                <Action variant="primary" onClick={() => setAction("approve")}>
                  Approve request
                </Action>
                <Action variant="danger" onClick={() => setAction("reject")}>
                  Reject request
                </Action>
              </>
            )}
            {selected.status === "Approved" && manager && (
              <Action variant="primary" onClick={() => setAction("order")}>
                Generate purchase order
              </Action>
            )}
            {selected.order && (
              <Action onClick={() => setAction("document")}>
                Purchase order document
              </Action>
            )}
            {manager &&
              ["Ordered", "Part received"].includes(selected.status) && (
                <Action variant="primary" onClick={() => setAction("receipt")}>
                  Receive stock
                </Action>
              )}
          </div>
          {!manager &&
            ["Submitted", "Approved", "Ordered", "Part received"].includes(
              selected.status,
            ) && (
              <p>Switch to Manager View to approve, order or receive stock.</p>
            )}
          {selected.receipts.length > 0 && (
            <>
              <h3>Receipt history</h3>
              <Table
                head={["Receipt", "SKU", "Quantity", "Date"]}
                rows={selected.receipts.map((r) => [
                  r.id,
                  selected.lines[r.line].sku,
                  r.qty,
                  fmt(r.date),
                ])}
              />
            </>
          )}
        </Modal>
      )}
      {edit && (
        <PurchaseDialog
          purchase={edit}
          close={() => setEdit(null)}
          onSave={() => {
            setTab("Requests");
            setSt("");
            setQ("");
            setSupplier("");
          }}
        />
      )}
      {selected && action && action !== "document" && (
        <Modal
          title={
            {
              approve: "Approve purchase request",
              reject: "Reject purchase request",
              order: "Generate purchase order",
              submit: "Submit purchase request",
              receipt: "Receive stock",
            }[action]
          }
          close={() => setAction(null)}
          submitLabel={
            action === "receipt"
              ? "Record receipt"
              : action === "order"
                ? "Generate order"
                : action === "submit"
                  ? "Submit request"
                  : action === "approve"
                    ? "Approve request"
                    : "Reject request"
          }
          submit={(f) => {
            if (action === "receipt")
              send(
                {
                  type: "receipt",
                  id: selected.id,
                  receiptId: value(f, "receipt"),
                  line: number(f, "line"),
                  qty: number(f, "qty"),
                },
                "Receipt recorded and stock updated",
              );
            else
              send(
                {
                  type: "purchaseAction",
                  id: selected.id,
                  action,
                  reason: value(f, "reason"),
                },
                action === "order"
                  ? "Purchase order generated · DEMO — Not sent."
                  : "Purchase status updated",
              );
          }}
        >
          <p>
            {selected.id} · {supplierName(selected.supplier)} ·{" "}
            {money(total(selected))}
          </p>
          {action === "reject" && (
            <Notes label="Rejection reason" name="reason" required />
          )}
          {action === "order" && <Badge>DEMO — Not sent.</Badge>}
          {action === "receipt" && (
            <>
              <Text
                label="Receipt ID"
                name="receipt"
                initial={`RC-${selected.id}-${selected.receipts.length + 1}`}
              />
              <Field label="Order line">
                <Select
                  options={selected.lines
                    .map((l, i) =>
                      option(
                        String(i),
                        l.sku + " · " + remaining(selected, i) + " remaining",
                      ),
                    )
                    .filter((_, i) => remaining(selected, i) > 0)}
                  name="line"
                />
              </Field>
              <Numeric label="Received quantity" name="qty" />
            </>
          )}
        </Modal>
      )}
      {selected && action === "document" && (
        <Modal
          title={"Purchase order " + selected.order}
          close={() => setAction(null)}
        >
          <div id="print-order">
            <h3 className="company-identity">
              <CompanyLogo logo={s.logo} size={26} />
              <span>
                {s.name} · {selected.order}
              </span>
            </h3>
            <p>
              <strong>DEMO — Not sent.</strong>
            </p>
            <p>
              {supplierName(selected.supplier)} · Destination{" "}
              {selected.location}
            </p>
            <Table
              head={["SKU", "Quantity", "Unit price (AUD)", "Line total (AUD)"]}
              rows={selected.lines.map((l) => [
                l.sku,
                l.qty,
                money(l.cents),
                money(l.qty * l.cents),
              ])}
            />
            <p>
              <b>Order total {money(total(selected))} AUD</b>
            </p>
          </div>
          <Action onClick={() => window.print()}>Print simulated order</Action>
        </Modal>
      )}
      {supplierRecord && !editSupplier && (
        <Modal title={supplierRecord.name} close={() => setSupplierId("")}>
          <p>
            {supplierRecord.id} · {supplierRecord.products}
          </p>
          <p>{supplierRecord.contact}</p>
          {manager && (
            <Action onClick={() => setEditSupplier(supplierRecord)}>
              Edit supplier
            </Action>
          )}
          <h3>Associated purchases</h3>
          <Table
            head={[
              "Request",
              "Supplier",
              "Requester",
              "Created",
              "Value (AUD)",
              "Status",
            ]}
            rows={orderRows(
              s.purchases.filter(
                (p) => p.supplier === supplierRecord.id && accessible(p),
              ),
            )}
          />
          <h3>Supplier activity</h3>
          <ul className="plain-list">
            {s.events
              .filter(
                (e) =>
                  e.entity === supplierRecord.id ||
                  s.purchases.some(
                    (p) =>
                      p.id === e.entity &&
                      p.supplier === supplierRecord.id &&
                      accessible(p),
                  ),
              )
              .map((e) => (
                <li key={e.id}>
                  {fmt(e.date)} · {e.action}
                </li>
              ))}
          </ul>
        </Modal>
      )}
      {editSupplier && (
        <Modal
          title={editSupplier.id ? "Edit supplier" : "Add supplier"}
          close={() => setEditSupplier(null)}
          submit={(f) =>
            send({
              type: "supplier",
              record: {
                ...editSupplier,
                name: value(f, "name"),
                products: value(f, "products"),
                contact: value(f, "contact"),
              },
            })
          }
        >
          <Text label="Supplier name" name="name" initial={editSupplier.name} />
          <Notes
            label="Products supplied"
            name="products"
            initial={editSupplier.products}
            required
          />
          <Text
            label="Fictional contact"
            name="contact"
            initial={editSupplier.contact}
            required={false}
          />
        </Modal>
      )}
    </>
  );
}
function makePurchase(
  sku = "BRK-100",
  supplier = "SUP-101",
  location: string = locations[0],
): Purchase {
  return {
    id: "",
    requester: "",
    supplier,
    location,
    lines: [{ sku, qty: 1, cents: 500 }],
    notes: "",
    status: "Draft",
    decision: "",
    order: "",
    receipts: [],
    date: "",
  };
}
function PurchaseDialog({
  purchase,
  close,
  onSave,
}: {
  purchase: Purchase;
  close: () => void;
  onSave: () => void;
}) {
  const { s, send } = useDemo();
  const [lines, setLines] = useState(
    purchase.lines.map((l, i) => ({ key: i, ...l })),
  );
  const [next, setNext] = useState(lines.length);
  return (
    <Modal
      title={purchase.id ? "Edit purchase draft" : "New purchase request"}
      close={close}
      submitLabel="Save draft"
      submit={(f) => {
        const records: Line[] = lines.map((l) => ({
          sku: value(f, "sku" + l.key),
          qty: number(f, "qty" + l.key),
          cents: Math.round(number(f, "price" + l.key) * 100),
        }));
        send(
          {
            type: "purchase",
            record: {
              ...purchase,
              supplier: value(f, "supplier"),
              location: value(f, "location"),
              notes: value(f, "notes"),
              lines: records,
            },
          },
          "Purchase draft saved",
        );
        onSave();
      }}
    >
      <Field label="Supplier">
        <Select
          options={s.suppliers.map((x) => option(x.id, x.name))}
          name="supplier"
          value={purchase.supplier}
        />
      </Field>
      <Field label="Destination location">
        <Select
          options={[...locations]}
          name="location"
          value={purchase.location}
        />
      </Field>
      {lines.map((l, i) => (
        <fieldset className="purchase-line" key={l.key}>
          <legend>Line {i + 1}</legend>
          <Field label="Inventory item">
            <Select
              options={skuOptions(s)}
              name={"sku" + l.key}
              value={l.sku}
            />
          </Field>
          <div className="field-grid">
            <Numeric label="Quantity" name={"qty" + l.key} initial={l.qty} />
            <Numeric
              label="Unit price (AUD)"
              name={"price" + l.key}
              initial={l.cents / 100}
              min={0.01}
              max={100000}
              step={0.01}
            />
          </div>
          {lines.length > 1 && (
            <Action
              onClick={() => setLines(lines.filter((x) => x.key !== l.key))}
            >
              Remove line {i + 1}
            </Action>
          )}
        </fieldset>
      ))}
      <Action
        onClick={() => {
          setLines([
            ...lines,
            { key: next, sku: s.items[0].id, qty: 1, cents: 500 },
          ]);
          setNext(next + 1);
        }}
        disabled={lines.length >= 20}
      >
        <Plus size={16} />
        Add line
      </Action>
      <Notes label="Request notes" name="notes" initial={purchase.notes} />
    </Modal>
  );
}
