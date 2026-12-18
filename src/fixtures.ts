import { DEFAULT_COMPANY_NAME } from "./company-name";
import {
  addDays,
  dateKey,
  defaultWidgets,
  iso,
  reconcile,
  statuses,
  type State,
  type Purchase,
} from "./domain";

const people = [
  "Olivia Bennett",
  "Noah Mitchell",
  "Amelia Hart",
  "Jack Sullivan",
  "Isla Brooks",
  "Oliver Reed",
  "Mia Collins",
  "Leo Parker",
  "Charlotte Hayes",
  "Lucas Nguyen",
  "Grace Patel",
  "Henry Foster",
  "Sophie Martin",
  "Thomas Clarke",
  "Evie Wilson",
  "Max Turner",
];
const jobs = [
  "Production Lead",
  "Machine Operator",
  "Assembly Technician",
  "Production Operator",
  "Warehouse Lead",
  "Forklift Operator",
  "Dispatch Coordinator",
  "Stock Controller",
  "Quality Lead",
  "Quality Inspector",
  "Compliance Officer",
  "Lab Technician",
  "Maintenance Lead",
  "Mechanical Fitter",
  "Electrician",
  "Service Technician",
];
const materials = [
  ["BRK-100", "Mounting bracket M10", "Hardware", "units"],
  ["BLT-220", "Hex head bolt M8", "Fasteners", "units"],
  ["NUT-310", "Nyloc nut M8", "Fasteners", "units"],
  ["WSH-110", "Flat washer M8", "Fasteners", "units"],
  ["STL-410", "Mild steel sheet 2 mm", "Raw materials", "sheets"],
  ["ALU-210", "Aluminium angle 25 mm", "Raw materials", "lengths"],
  ["SHM-120", "Shim pack stainless", "Hardware", "packs"],
  ["RVT-110", "Blind rivet 4 mm", "Fasteners", "units"],
  ["BRG-620", "Sealed bearing 6204", "Mechanical", "units"],
  ["BLT-440", "Timing belt HTD", "Mechanical", "units"],
  ["SEA-104", "Oil seal 30 mm", "Mechanical", "units"],
  ["SPR-101", "Compression spring", "Mechanical", "units"],
  ["LUB-150", "Machine lubricant ISO 46", "Consumables", "litres"],
  ["GRS-120", "Lithium grease", "Consumables", "tubes"],
  ["SOL-102", "Degreasing solvent", "Consumables", "litres"],
  ["GLV-210", "Cut-resistant gloves", "Safety", "pairs"],
  ["GLS-220", "Safety glasses", "Safety", "pairs"],
  ["EAR-130", "Ear plugs", "Safety", "packs"],
  ["MSK-230", "P2 dust mask", "Safety", "units"],
  ["TAP-180", "Packing tape", "Packaging", "rolls"],
  ["BOX-400", "Double-wall carton", "Packaging", "units"],
  ["PAL-116", "Hardwood pallet", "Packaging", "units"],
  ["WRP-125", "Pallet stretch film", "Packaging", "rolls"],
  ["LBL-150", "Thermal shipping labels", "Packaging", "rolls"],
  ["CON-140", "DIN rail connector", "Electrical", "units"],
  ["FUS-115", "Cartridge fuse 5 A", "Electrical", "units"],
  ["CAB-320", "Control cable 4 core", "Electrical", "metres"],
  ["SEN-310", "Proximity sensor", "Electrical", "units"],
  ["SWI-190", "Emergency stop switch", "Electrical", "units"],
  ["GAU-104", "Digital pressure gauge", "Inspection", "units"],
  ["CAL-105", "Vernier calliper", "Inspection", "units"],
  ["PAD-207", "Absorbent spill pads", "Safety", "packs"],
  ["FLT-108", "Air line filter", "Mechanical", "units"],
  ["GSK-402", "Flange gasket", "Mechanical", "units"],
  ["DRL-165", "HSS drill bit 6 mm", "Tooling", "units"],
];
const taskNames = [
  "Prepare Line 2 for the morning run",
  "Verify press guard alignment",
  "Review Line 1 output variance",
  "Replace worn fixture pads",
  "Reconcile batch labels",
  "Stage the afternoon assembly kits",
  "Inspect inbound steel shipment",
  "Cycle count aisle B3",
  "Pack the Bendigo dispatch",
  "Confirm pallet labels",
  "Reorganise receiving bay two",
  "Inspect forklift charging station",
  "Check finish on batch IW-412",
  "Review dimensional sample results",
  "Verify gauge calibration dates",
  "Update batch release records",
  "Inspect incoming fasteners",
  "Review quarantine register",
  "Service the Line 1 conveyor",
  "Check hydraulic fluid levels",
  "Replace air line filters",
  "Inspect emergency stop switches",
  "Review preventive maintenance plan",
  "Log workshop equipment faults",
];
const checklistNames = [
  "Production start-up",
  "Warehouse opening inspection",
  "Quality release checks",
  "Equipment safety round",
  "End-of-day warehouse close",
  "Production changeover",
];
const checklistItems = [
  [
    "Check guards and interlocks",
    "Confirm work order and materials",
    "Record machine start readings",
    "Clean the operator station",
  ],
  [
    "Clear pedestrian aisles",
    "Inspect forklift condition",
    "Confirm inbound delivery list",
    "Tidy packing benches",
  ],
  [
    "Verify batch identification",
    "Check sample measurements",
    "Record sign-off in batch log",
    "Review spare labels",
  ],
  [
    "Check emergency stops",
    "Check hydraulic and air pressure",
    "Inspect electrical leads",
    "Return spare tools",
  ],
  [
    "Secure dispatch doors",
    "Clear receiving lanes",
    "Confirm overnight deliveries",
    "Sweep packing area",
  ],
  [
    "Isolate equipment safely",
    "Verify new tooling",
    "Run the first piece inspection",
    "Return old fixtures",
  ],
];
export function seed(clock = new Date().toISOString()): State {
  const day = dateKey(clock);
  const at = (offset: number, t: string) => iso(addDays(day, offset) + "T" + t);
  const departments = [
    "Production",
    "Warehouse",
    "Quality Control",
    "Maintenance",
  ].map((name, i) => ({ id: "D" + i, name }));
  const employees = people.map((name, i) => ({
    id: "EMP-" + (101 + i),
    name,
    department: "D" + Math.floor(i / 4),
    role: jobs[i],
    status: "Active" as const,
  }));
  const suppliers = [
    "Southern Steel & Fasteners",
    "Banksia Industrial Supply",
    "Yarra Bearings & Drives",
    "Wattle Safety Supplies",
    "Bass Strait Electrical",
    "Mallee Packaging Co.",
    "Kestrel Tool & Gauge",
    "Silvergum Engineering",
  ].map((name, i) => ({
    id: "SUP-" + (101 + i),
    name,
    products: [
      "Steel and fasteners",
      "Hardware and consumables",
      "Bearings and belts",
      "Personal protective equipment",
      "Switches and connectors",
      "Cartons and labels",
      "Inspection and tooling",
      "Fittings and spares",
    ][i],
    contact: `orders@supplier-${i + 1}.example`,
  }));
  const items = materials.map(([id, name, category, unit], i) => ({
    id,
    name,
    category,
    unit,
    threshold: i === 0 ? 10 : 5 + (i % 6),
    supplier: suppliers[i % 8].id,
  }));
  const movements: State["movements"] = items.map((x, i) => ({
    id: "MV-" + (101 + i),
    sku: x.id,
    from: "",
    to: "Main Warehouse",
    qty: i === 0 ? 15 : i % 11 === 0 ? 4 : 18 + ((i * 13) % 120),
    kind: "Opening stock",
    date: at(-28, "08:00"),
    reason: "Opening balance",
  }));
  for (let i = 0; i < 23; i++)
    movements.push({
      id: "MV-" + (136 + i),
      sku: items[i].id,
      from: "",
      to: "Production Store",
      qty: i === 0 ? 22 : i % 7 === 0 ? 3 : 13 + ((i * 7) % 40),
      kind: "Opening stock",
      date: at(-28, "08:00"),
      reason: "Opening balance",
    });
  movements.push({
    id: "MV-159",
    sku: items[9].id,
    from: "",
    to: "Production Store",
    qty: 5,
    kind: "Stock received",
    date: at(-2, "10:00"),
    reason: "PO-103 · RC-103",
  });
  movements.push({
    id: "MV-160",
    sku: items[10].id,
    from: "",
    to: "Main Warehouse",
    qty: 20,
    kind: "Stock received",
    date: at(-5, "11:00"),
    reason: "PO-104 · RC-104",
  });
  const templates = checklistNames.map((name, i) => ({
    id: "CT-" + (101 + i),
    name,
    department: "D" + [0, 1, 2, 3, 1, 0][i],
    items: checklistItems[i].map((label, j) => ({ label, required: j < 3 })),
    archived: false,
  }));
  const runs = Array.from({ length: 12 }, (_, i) => {
    const t = templates[i % 6];
    return {
      id: "CL-" + (101 + i),
      template: t.id,
      name: t.name,
      department: t.department,
      items: structuredClone(t.items),
      date: addDays(day, i < 6 ? -1 : 0),
      checked: i < 8 ? [0, 1, 2, 3] : i === 8 ? [0, 1] : [],
      submitted: i < 8,
    };
  });
  const purchases: Purchase[] = Array.from({ length: 10 }, (_, i) => {
    const sku = items[i + 6];
    const status: Purchase["status"] = (
      [
        "Draft",
        "Submitted",
        "Approved",
        "Part received",
        "Received",
        "Rejected",
        "Submitted",
        "Ordered",
        "Draft",
        "Submitted",
      ] as const
    )[i];
    return {
      id: "PR-" + (101 + i),
      requester: employees[(i + 4) % 16].id,
      supplier: sku.supplier,
      location: i === 3 ? "Production Store" : "Main Warehouse",
      lines: [{ sku: sku.id, qty: 20, cents: 475 + i * 215 }],
      notes: [
        "Restock before the next production run.",
        "Replenish workshop supplies.",
        "For planned maintenance work.",
      ][i % 3],
      status,
      decision:
        i === 5
          ? "Existing stock will cover the next run."
          : [2, 3, 4, 7].includes(i)
            ? "Approved by Morgan Ellis"
            : "",
      order: [3, 4, 7].includes(i)
        ? "PO-" + (i === 3 ? 103 : i === 4 ? 104 : 107)
        : "",
      receipts:
        i === 3
          ? [{ id: "RC-103", line: 0, qty: 5, date: at(-2, "10:00") }]
          : i === 4
            ? [{ id: "RC-104", line: 0, qty: 20, date: at(-5, "11:00") }]
            : [],
      date: at(-i - 1, "09:00"),
    };
  });
  const s: State = {
    clock,
    seq: 1000,
    role: "Manager",
    actor: employees[0].id,
    name: DEFAULT_COMPANY_NAME,
    industry: "Manufacturing",
    logo: "",
    tips: true,
    departments,
    employees,
    items,
    movements,
    suppliers,
    purchases,
    templates,
    runs,
    alerts: [],
    events: [],
    rules: { low: true, tasks: true, checklists: true, purchasing: true },
    widgets: structuredClone(defaultWidgets),
    tasks: taskNames.map((title, i) => {
      const status = i % 6 === 0 ? "Done" : statuses[i % 3];
      return {
        id: "TK-" + (101 + i),
        title,
        description:
          "Follow the department procedure and record any exceptions in the completion note.",
        department: "D" + Math.floor(i / 6),
        employee: employees[Math.floor(i / 6) * 4 + (i % 4)].id,
        priority: i % 4 === 0 ? "High" : i % 5 === 0 ? "Low" : "Normal",
        due: at(i < 4 ? -1 : i < 16 ? 0 : 2, i % 2 ? "16:00" : "12:00"),
        status,
        note: status === "Done" ? "Checked and signed off." : "",
      };
    }),
    shifts: [],
  };
  for (let dayOffset = -7; dayOffset <= 13; dayOffset++) {
    for (let i = 0; i < 16; i++) {
      const on = i < 12 ? (i + dayOffset + 21) % 7 !== 0 : i % 2 === 0;
      if (!on) continue;
      const type = i % 4 === 3 ? "Night" : i % 4 === 2 ? "Evening" : "Day";
      const start = at(
        dayOffset,
        type === "Night" ? "22:00" : type === "Evening" ? "14:00" : "06:00",
      );
      const end = at(
        dayOffset + (type === "Night" ? 1 : 0),
        type === "Night" ? "06:00" : type === "Evening" ? "22:00" : "14:00",
      );
      s.shifts.push({
        id: `SH-${dayOffset + 7}-${i}`,
        department: employees[i].department,
        employee: employees[i].id,
        start,
        end,
        type,
      });
    }
    if (dayOffset >= 0 && dayOffset < 5)
      s.shifts.push({
        id: "SH-OPEN-" + dayOffset,
        department: "D1",
        employee: "",
        start: at(dayOffset, "14:00"),
        end: at(dayOffset, "22:00"),
        type: "Evening",
      });
  }
  reconcile(s);
  s.events = [
    {
      id: "EV-101",
      date: at(-1, "16:20"),
      actor: "Isla Brooks",
      role: "Employee",
      module: "Checklists",
      entity: "CL-102",
      action: "Warehouse checklist submitted",
      details: "Warehouse opening inspection",
    },
    {
      id: "EV-102",
      date: at(-1, "14:45"),
      actor: "Morgan Ellis",
      role: "Manager",
      module: "Purchasing",
      entity: "PR-102",
      action: "Purchase request submitted",
      details: "Industrial hardware replenishment",
    },
    {
      id: "EV-103",
      date: at(-2, "10:00"),
      actor: "Morgan Ellis",
      role: "Manager",
      module: "Inventory",
      entity: "BLT-440",
      action: "Stock received",
      details: "5 timing belts · Production Store",
    },
    {
      id: "EV-104",
      date: at(-2, "08:42"),
      actor: "Olivia Bennett",
      role: "Employee",
      module: "Tasks",
      entity: "TK-101",
      action: "Task completed",
      details: "Prepare Line 2 for the morning run",
    },
  ];
  return s;
}
