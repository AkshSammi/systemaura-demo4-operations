"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  Factory,
  House,
  ListTodo,
  Menu,
  Package,
  Play,
  Settings2,
  ShoppingBag,
  UsersRound,
  X,
} from "lucide-react";
import { apply, employee, fmt, type Command, type State } from "./domain";
import { seed } from "./fixtures";
import { Context } from "./context";
import { Action, Badge, Modal, Select, option } from "./ui";
import { Dashboard } from "./overview";
import { Hero } from "./hero";
import {
  CompanyLogo,
  DEFAULT_COMPANY_NAME,
  SOFTWARE_PROVIDER,
} from "./company";
import { loadTheme, track } from "./integrations";

const nav = [
  ["/", "Overview", House],
  ["/employees", "Team", UsersRound],
  ["/schedule", "Scheduling", CalendarDays],
  ["/tasks", "Tasks", ClipboardCheck],
  ["/inventory", "Inventory", Package],
  ["/purchasing", "Purchasing", ShoppingBag],
  ["/reports", "Reports", ChartNoAxesCombined],
  ["/settings", "Settings", Settings2],
] as const;
const pages: Record<string, React.ElementType> = {
  "/": Dashboard,
  "/employees": dynamic(() => import("./operations").then((m) => m.Employees)),
  "/schedule": dynamic(() => import("./operations").then((m) => m.Schedule)),
  "/tasks": dynamic(() => import("./operations").then((m) => m.Tasks)),
  "/checklists": dynamic(() =>
    import("./operations").then((m) => m.Checklists),
  ),
  "/inventory": dynamic(() => import("./supply").then((m) => m.Inventory)),
  "/purchasing": dynamic(() => import("./supply").then((m) => m.Purchasing)),
  "/reports": dynamic(() => import("./reports").then((m) => m.Reports)),
  "/settings": dynamic(() => import("./reports").then((m) => m.Settings)),
};
const Tour = dynamic(() => import("./tour").then((m) => m.Tour));

export function Demo() {
  const [s, setState] = useState<State | null>(null);
  const state = useRef<State | null>(null);
  const unsaved = useRef(false);
  const setUnsaved = useCallback((dirty: boolean) => {
    unsaved.current = dirty;
  }, []);
  const [flash, setFlash] = useState("");
  const [filter, setFilter] = useState("");
  const [revision, bump] = useState(0);
  const [more, setMore] = useState(false);
  const [role, setRole] = useState(false);
  const [reset, setReset] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [brand, setBrand] = useState(SOFTWARE_PROVIDER);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!state.current) {
      const initial = seed();
      state.current = initial;
      setState(initial);
      track("visit");
    }
    const abort = new AbortController();
    loadTheme(abort.signal).then((theme) => {
      if (theme) {
        setBrand(theme.name);
        document.documentElement.style.setProperty(
          "--brand-accent",
          theme.accent,
        );
      }
    });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    track("module", path);
  }, [path]);
  useEffect(() => {
    if (!flash) return;
    const timeout = setTimeout(() => setFlash(""), 4500);
    return () => clearTimeout(timeout);
  }, [flash]);
  function go(next: string, f = "") {
    if (unsaved.current && !window.confirm("Discard unsaved profile changes?"))
      return false;
    unsaved.current = false;
    setFilter(f);
    bump((x) => x + 1);
    setMore(false);
    if (path !== next) router.push(next);
    return true;
  }
  function send(c: Command, message = "Changes saved") {
    if (!state.current) return;
    const updated = apply(state.current, c);
    state.current = updated;
    setState(updated);
    setFlash(message);
    if (["check", "receipt", "transition"].includes(c.type))
      track("workflow", c.type);
  }
  function startTour() {
    if (!go("/")) return;
    setStep(0);
    track("tour-start");
  }
  const View = pages[path];
  const activePath = path === "/checklists" ? "/tasks" : path;
  const roleLabel = s?.role ?? "Manager";
  const companyName = s?.name ?? DEFAULT_COMPANY_NAME;
  return (
    <Context.Provider
      value={
        s
          ? {
              s,
              send,
              notify: setFlash,
              go,
              setUnsaved,
              filter,
              reset: () => setReset(true),
              tour: startTour,
            }
          : null
      }
    >
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="shell-head">
        <div className="header-inner">
          <button
            className="brand"
            onClick={() => go("/")}
            aria-label={companyName + " overview"}
          >
            <span className="brand-mark">
              <CompanyLogo logo={s?.logo} />
            </span>
            <span className="brand-copy">
              <strong>{companyName}</strong>
              <small>Powered by {brand}</small>
            </span>
          </button>
          <div className="header-context">
            <span></span>
            <span>Business Operations</span>
          </div>
          <div className="header-actions">
            <Action onClick={startTour} variant="tour-button" disabled={!s}>
              <Play size={15} /> <span className="tour-label">Guided tour</span>
            </Action>
            <button
              className="role-button"
              aria-label={roleLabel + " View"}
              disabled={!s}
              onClick={() => setRole(true)}
            >
              <span className="avatar plum">
                {!s || s.role === "Manager"
                  ? "ME"
                  : employee(s, s.actor)
                      .split(" ")
                      .map((v) => v[0])
                      .slice(0, 2)
                      .join("")}
              </span>
              <span>{roleLabel} View</span>
              <ChevronDown size={15} />
            </button>
          </div>
        </div>
      </header>
      <main
        id="main"
        className={step !== null ? "shell-main touring" : "shell-main"}
      >
        <div className="demo-strip">
          <span className="demo-icon">
            <CircleHelp size={13} />
          </span>
          <span>
            <b>Interactive demo</b> — fictional data. Do not enter real customer
            information.
          </span>
          <a
            href="https://systemaura.com.au/"
            target="_blank"
            rel="noreferrer"
            onClick={() => track("contact")}
          >
            Contact Systemaura <ArrowUpRight size={13} />
          </a>
        </div>
        {path === "/" && <Hero s={s} />}
        <div key={path + revision} className="page-content">
          {s && View ? (
            <View />
          ) : (
            path !== "/" && <p className="loading">Loading module…</p>
          )}
        </div>
        {s && (
          <footer className="site-footer">
            <span>
              <Factory size={14} /> {s.name} · Melbourne, VIC
            </span>
            <span>{fmt(s.clock)} · Australia/Melbourne</span>
          </footer>
        )}
      </main>
      <nav className="dock" aria-label="Primary navigation">
        {nav.map(([url, label, Icon], i) => (
          <button
            key={url}
            aria-current={activePath === url ? "page" : undefined}
            className={i > 3 ? "dock-extra" : ""}
            onClick={() => go(url)}
          >
            <Icon size={21} />
            <span>{label}</span>
          </button>
        ))}
        <button
          className="dock-more"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          {more ? <X size={21} /> : <Menu size={21} />}
          <span>More</span>
        </button>
      </nav>
      {more && (
        <aside className="more-menu" aria-label="More modules">
          {nav.slice(4).map(([url, label, Icon]) => (
            <Action key={url} onClick={() => go(url)}>
              <Icon size={19} />
              {label}
            </Action>
          ))}
          <Action onClick={() => go("/checklists")}>
            <ListTodo size={19} />
            Daily checklists
          </Action>
        </aside>
      )}
      {s && role && (
        <Modal
          title="Switch simulated view"
          close={() => setRole(false)}
          submit={(f) =>
            send(
              {
                type: "role",
                role: f.get("role") === "Employee" ? "Employee" : "Manager",
                actor: String(f.get("actor")),
              },
              "Simulated view switched",
            )
          }
          submitLabel="Switch view"
        >
          <p>
            Explore workflows as a manager or fictional employee. These
            simulated roles do not provide authentication or production
            security.
          </p>
          <label className="field">
            <span>View</span>
            <Select
              name="role"
              value={s.role}
              options={["Manager", "Employee"]}
            />
          </label>
          <label className="field">
            <span>Fictional employee</span>
            <Select
              name="actor"
              value={s.actor}
              options={s.employees
                .filter((e) => e.status === "Active")
                .map((e) => option(e.id, e.name))}
            />
          </label>
        </Modal>
      )}
      {s && reset && (
        <Modal
          title="Reset the demonstration?"
          close={() => setReset(false)}
          submit={() => {
            const initial = seed(state.current?.clock);
            state.current = initial;
            setState(initial);
            setStep(null);
            setUnsaved(false);
            go("/");
            setFlash(
              "Demo reset. The original fictional records are restored.",
            );
          }}
          submitLabel="Reset demo"
        >
          <p>
            This clears all changes from this tab and returns to the original
            dashboard.
          </p>
        </Modal>
      )}
      {s && step !== null && <Tour step={step} setStep={setStep} path={path} />}
      {flash && (
        <div className="toast" role="status">
          <Badge tone="green">
            <Activity size={14} />
          </Badge>
          {flash}
          <button
            aria-label="Dismiss notification"
            onClick={() => setFlash("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
