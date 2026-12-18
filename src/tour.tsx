"use client";
import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { useDemo } from "./context";
import { Action } from "./ui";
import { track } from "./integrations";
const journey = [
  [
    "/",
    "Explore your dashboard",
    "Use the department and period filters to review the current operational snapshot.",
    " .dashboard-heading",
    "",
  ],
  [
    "/tasks",
    "Assign a task",
    "Create a task for Olivia Bennett in Production. Give it a title and save it.",
    ".page-title",
    "",
  ],
  [
    "/tasks",
    "Switch to Employee View",
    "Open the view selector. Choose Employee View and Olivia Bennett.",
    ".role-button",
    "",
  ],
  [
    "/tasks",
    "Complete the assigned task",
    "Open your new task, select Complete task, enter a completion note and save.",
    ".kanban",
    "",
  ],
  [
    "/checklists",
    "Complete a daily checklist",
    "Open the outstanding Production changeover run, tick every mandatory item and submit.",
    ".page-title",
    "",
  ],
  [
    "/inventory",
    "Identify low inventory",
    "Review open stock alerts. To follow the BRK-100 example, switch to Manager View and issue seven units at Main Warehouse, then switch back to Olivia.",
    ".page-title",
    "Alerts",
  ],
  [
    "/inventory",
    "Create a purchase request",
    "In Alerts, use Create request for BRK-100. Request 20 units at Main Warehouse and save the draft.",
    ".page-title",
    "Alerts",
  ],
  [
    "/purchasing",
    "Submit the purchase request",
    "Open the new draft and choose Submit request.",
    ".page-title",
    "Draft",
  ],
  [
    "/purchasing",
    "Switch to Manager View",
    "Open the view selector and select Manager View to review the approval queue.",
    ".role-button",
    "Submitted",
  ],
  [
    "/purchasing",
    "Approve the request",
    "Open the submitted BRK-100 request and approve it.",
    ".page-title",
    "Submitted",
  ],
  [
    "/purchasing",
    "Generate a purchase order",
    "Open the approved request and generate its simulated order.",
    ".page-title",
    "Approved",
  ],
  [
    "/purchasing",
    "Receive part of the order",
    "Open the order and record a receipt for 12 units. Eight units should remain on the line.",
    ".page-title",
    "Orders",
  ],
  [
    "/purchasing",
    "Receive the remaining stock",
    "Record a second receipt for the remaining eight units. The order status changes to Received.",
    ".page-title",
    "Orders",
  ],
  [
    "/inventory",
    "Check the stock balance",
    "Search for BRK-100. Main Warehouse should have 28 units if you followed the example from the original balance.",
    ".page-title",
    "Search|BRK-100",
  ],
  [
    "/",
    "Review the updated dashboard",
    "Check the task, checklist and stock indicators after your changes. Use Customise to add stock or purchasing widgets.",
    ".dashboard-heading",
    "",
  ],
  [
    "/reports",
    "Review the audit trail",
    "Search the activity timeline for your task, purchase or receipt. Download the filtered records if you wish.",
    ".report-tabs",
    "Audit",
  ],
];
export function Tour({
  step,
  setStep,
  path,
}: {
  step: number;
  setStep: (v: number | null) => void;
  path: string;
}) {
  const { go } = useDemo();
  const focus = useRef<HTMLElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  const [route, title, body, selector] = journey[step];
  useEffect(() => {
    origin.current = document.activeElement as HTMLElement | null;
    focus.current?.focus();
    return () => {
      origin.current?.focus();
    };
  }, []);
  useEffect(() => {
    const target =
      path === route ? document.querySelector(selector.trim()) : null;
    target?.classList.add("tour-highlight");
    return () => target?.classList.remove("tour-highlight");
  }, [step, path, route, selector]);
  const navigate = (index: number) => {
    const [url, , , , filter] = journey[index];
    if (!go(url, filter)) return;
    setStep(index);
    focus.current?.focus();
  };
  return (
    <aside
      ref={focus}
      tabIndex={-1}
      className="tour-card"
      aria-label="Guided tour"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          setStep(null);
        }
      }}
    >
      <div className="tour-top">
        <span>
          <Sparkles size={16} /> Guided tour · {step + 1} of {journey.length}
        </span>
        <button
          className="icon-button"
          aria-label="Exit guided tour"
          onClick={() => setStep(null)}
        >
          <X size={17} />
        </button>
      </div>
      <progress value={step + 1} max={journey.length} />
      <h2>{title}</h2>
      <p>{body}</p>
      {path !== route && (
        <Action onClick={() => navigate(step)}>
          Open this module <ArrowRight size={15} />
        </Action>
      )}
      <div className="tour-actions">
        <Action onClick={() => navigate(step - 1)} disabled={!step}>
          <ArrowLeft size={15} />
          Previous
        </Action>
        <Action
          onClick={() =>
            step < journey.length - 1 ? navigate(step + 1) : setStep(null)
          }
          variant="subtle"
        >
          Skip step
        </Action>
        <Action
          onClick={() => {
            if (step < journey.length - 1) {
              navigate(step + 1);
            } else {
              setStep(null);
              track("tour-complete");
            }
          }}
          variant="primary"
        >
          {step < journey.length - 1 ? "Next" : "Finish tour"}
          <ArrowRight size={15} />
        </Action>
      </div>
    </aside>
  );
}
