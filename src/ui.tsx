"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";
import {
  X,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  ChevronDown,
} from "lucide-react";
import { type State, department } from "./domain";

export function Badge({
  children,
  tone = "plum",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"badge " + tone}>{children}</span>;
}
export function Action({
  children,
  onClick,
  variant = "",
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={"button " + variant}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      <header className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="actions">{action}</div>}
    </div>
  );
}
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return rows.length ? (
    <div
      className="table-wrap"
      tabIndex={0}
      role="region"
      aria-label={head[0] + " records"}
    >
      <table>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty">
      <Search size={23} />
      <strong>No matching records</strong>
      <span>Clear the filters or try a different search.</span>
    </div>
  );
}
export function OpenRecord({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button className="record-link" onClick={onClick}>
      {label}
      <ArrowUpRight size={14} />
    </button>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export type Option = { value: string; label: string };
export function Select({
  options,
  value,
  onChange,
  name,
  aria,
  required = false,
}: {
  options: (Option | string)[];
  value?: string;
  onChange?: (v: string) => void;
  name?: string;
  aria?: string;
  required?: boolean;
}) {
  return (
    <span className="select-wrap">
      <select
        aria-label={aria}
        name={name}
        {...(onChange
          ? {
              value,
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
                onChange(e.target.value),
            }
          : { defaultValue: value })}
        required={required}
      >
        {options.map((x) =>
          typeof x === "string" ? (
            <option key={x}>{x}</option>
          ) : (
            <option key={x.value} value={x.value}>
              {x.label}
            </option>
          ),
        )}
      </select>
      <ChevronDown size={14} aria-hidden />
    </span>
  );
}
export const option = (value: string, label: string) => ({ value, label });
export const deptOptions = (s: State, all = false) => [
  ...(all ? [option("", "All departments")] : []),
  ...s.departments.map((d) => option(d.id, department(s, d.id))),
];
export const matches = (q: string, ...values: (string | number)[]) =>
  values.join(" ").toLowerCase().includes(q.trim().toLowerCase());
export function SearchBar({
  query,
  setQuery,
  children,
  clear,
}: {
  query: string;
  setQuery: (v: string) => void;
  children?: ReactNode;
  clear: () => void;
}) {
  return (
    <div className="filters">
      <label className="search">
        <Search size={16} />
        <input
          aria-label="Search records"
          placeholder="Search records…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {children}
      <button className="button subtle" onClick={clear}>
        <SlidersHorizontal size={14} /> Clear filters
      </button>
    </div>
  );
}
export function Tabs({
  items,
  active,
  onChange,
  label = "Display options",
}: {
  items: string[];
  active: string;
  onChange: (v: string) => void;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="tabs">
      {items.map((x) => (
        <button
          type="button"
          key={x}
          aria-pressed={active === x}
          onClick={() => onChange(x)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  title,
  close,
  children,
  submit,
  submitLabel = "Save changes",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  submit?: (f: FormData) => void;
  submitLabel?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    const origin = document.activeElement as HTMLElement | null;
    element?.showModal();
    return () => {
      element?.close();
      origin?.focus();
    };
  }, []);
  const dismiss = () => {
    if (!dirty.current || window.confirm("Discard unsaved changes?")) close();
  };
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      submit?.(new FormData(e.currentTarget));
      close();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save this change.",
      );
    }
  };
  return (
    <dialog
      ref={dialog}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      className="dialog"
    >
      <header className="dialog-head">
        <h2 id="modal-title">{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={dismiss}
        >
          <X size={20} />
        </button>
      </header>
      {submit ? (
        <form
          onSubmit={send}
          onChange={() => {
            dirty.current = true;
          }}
        >
          <div className="dialog-body">
            {children}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </div>
          <footer className="dialog-actions">
            <Action onClick={dismiss}>Cancel</Action>
            <button className="button primary" type="submit">
              {submitLabel}
            </button>
          </footer>
        </form>
      ) : (
        <div className="dialog-body">{children}</div>
      )}
    </dialog>
  );
}
export const value = (f: FormData, key: string) => String(f.get(key) ?? "");
export const number = (f: FormData, key: string) => Number(value(f, key));
export function Text({
  label,
  name,
  initial = "",
  type = "text",
  required = true,
  max = 120,
}: {
  label: string;
  name: string;
  initial?: string;
  type?: string;
  required?: boolean;
  max?: number;
}) {
  return (
    <Field label={label}>
      <input
        name={name}
        defaultValue={initial}
        type={type}
        required={required}
        maxLength={max}
      />
    </Field>
  );
}
export function Notes({
  label,
  name,
  initial = "",
  required = false,
}: {
  label: string;
  name: string;
  initial?: string;
  required?: boolean;
}) {
  return (
    <Field label={label}>
      <textarea
        name={name}
        defaultValue={initial}
        required={required}
        maxLength={500}
        rows={3}
      />
    </Field>
  );
}
export function Numeric({
  label,
  name,
  initial,
  min = 1,
  max = 1000000,
  step = 1,
}: {
  label: string;
  name: string;
  initial?: number;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        name={name}
        defaultValue={initial}
        min={min}
        max={max}
        step={step}
        required
      />
    </Field>
  );
}
export function exportCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][],
) {
  const encode = (raw: string | number) => {
    const text = String(raw);
    const safe =
      typeof raw === "string" && /^\s*[=+\-@]|^[\t\r\n]/.test(text)
        ? "'" + text
        : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const data = [
    headers.concat("Data classification"),
    ...rows.map((r) => [...r, "Fictional demonstration data"]),
  ]
    .map((r) => r.map(encode).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + data], { type: "text/csv;charset=utf-8;" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "ironwood-demo-" + filename + ".csv";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
