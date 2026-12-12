import type { SlotTheme } from "./types";

export const slotTheme: SlotTheme = {
  AuthForm: {
    error: "text-[13px] text-red-600",
    field: "flex flex-col gap-1",
    form: "flex flex-col gap-4",
    input:
      "h-10 w-full px-3 text-[14px] rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    label: "text-[13px] text-[var(--brand-fg-muted)]",
    link: "text-[14px] text-[var(--brand-fg)] underline underline-offset-4 transition-colors duration-200 ease-in-out hover:text-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    notice: "text-[13px] text-[var(--brand-fg-muted)] mt-4",
    root: "w-full max-w-[400px] mx-auto bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[6px] p-6 shadow-[rgba(0,0,0,0.12)_0px_2px_4px_0px] font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    sso: "flex flex-col gap-2 pt-6 border-t border-[var(--brand-border)] mt-6",
    ssoButton:
      "h-10 w-full px-4 text-[14px] rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-fg)] transition-colors duration-200 ease-in-out hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    submit:
      "h-10 w-full px-4 text-[14px] rounded-full bg-[var(--brand-primary)] text-[var(--brand-bg)] transition-colors duration-200 ease-in-out hover:bg-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    title:
      "text-[24px] font-normal text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)] mb-6",
  },
  DataForm: {
    actions: "flex items-center justify-end gap-3 pt-6 border-t border-[var(--brand-border)]",
    checkbox:
      "h-4 w-4 rounded-[4px] border border-[var(--brand-border)] bg-[var(--brand-bg)] accent-[var(--brand-primary)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    error: "text-[13px] text-red-600",
    field: "flex flex-col gap-1",
    input:
      "h-10 w-full px-3 text-[14px] rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    label: "text-[13px] text-[var(--brand-fg-muted)]",
    notice: "text-[13px] text-[var(--brand-fg-muted)]",
    root: "w-full max-w-[1024px] mx-auto bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[6px] p-6 flex flex-col gap-6 font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    select:
      "h-10 w-full px-3 text-[14px] rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    submit:
      "h-10 px-6 text-[14px] rounded-full bg-[var(--brand-primary)] text-[var(--brand-bg)] transition-colors duration-200 ease-in-out hover:bg-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    textarea:
      "w-full min-h-24 p-3 text-[14px] rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
  },
  DataList: {
    action:
      "h-10 px-4 text-[14px] rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-fg)] transition-colors duration-200 ease-in-out hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    badge:
      "inline-flex items-center px-3 py-1 text-[13px] rounded-full border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)]",
    empty: "py-10 text-center text-[14px] text-[var(--brand-fg-muted)]",
    error: "text-[14px] text-red-600",
    image: "h-12 w-12 rounded-[6px] object-cover border border-[var(--brand-border)]",
    item: "flex items-center gap-4 p-4 rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-surface)] transition-colors duration-200 ease-in-out hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    itemMeta: "text-[13px] text-[var(--brand-fg-muted)] ml-auto",
    itemSubtitle: "text-[14px] text-[var(--brand-fg-muted)]",
    itemTitle: "text-[16px] text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)]",
    list: "flex flex-col gap-4",
    root: "w-full max-w-[1024px] mx-auto flex flex-col gap-6 font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    search:
      "h-10 w-full max-w-[320px] px-3 text-[14px] rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    skeleton:
      "h-16 w-full rounded-[6px] bg-[var(--brand-border)] animate-pulse motion-reduce:animate-none",
  },
  DataTable: {
    cell: "px-4 py-3 text-[14px] text-[var(--brand-fg)] align-middle",
    empty: "px-4 py-10 text-center text-[14px] text-[var(--brand-fg-muted)]",
    error: "px-4 py-3 text-[14px] text-red-600",
    filter:
      "h-10 px-3 text-[14px] rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    head: "border-b border-[var(--brand-border)]",
    headCell:
      "text-left px-4 py-3 text-[13px] font-normal text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    pageButton:
      "h-10 min-w-10 px-3 text-[14px] rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-fg)] transition-colors duration-200 ease-in-out hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    pagination: "flex items-center justify-end gap-2 pt-6",
    root: "w-full max-w-[1024px] mx-auto bg-[var(--brand-surface)] text-[var(--brand-fg)] font-[family-name:var(--brand-font-body)] rounded-[6px] border border-[var(--brand-border)] p-6",
    row: "border-b border-[var(--brand-border)] transition-colors duration-200 ease-in-out hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    search:
      "h-10 w-full max-w-[320px] px-3 text-[14px] rounded-[6px] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] transition-colors duration-200 ease-in-out hover:border-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    skeleton:
      "h-4 w-full rounded-[4px] bg-[var(--brand-border)] animate-pulse motion-reduce:animate-none",
    table: "w-full border-collapse text-[14px]",
    toolbar: "flex items-center justify-between gap-4 mb-6",
  },
};
