// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
"use client";
// Generated screens hold state and handle events, which a server component
// cannot do. Next.js renders on the server unless a module says otherwise.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { clearSessionToken } from "@/lib/api";
import { api } from "@/api/client";
import { DataList } from "@/blocks";

const { Button, Input, Label } = UI;

const { Plus, X, Trash, AlertCircle, CheckCircle } = Icons;

const ACCOUNT = { email: "susan.raya@quorq.ai" };
const MAX_BOOKS_PER_SHELF = 50;

const INITIAL_SHELVES = [
  { id: "shf_7526", name: "Night reading", books: 0, read: 0, created: "9 Dec 2026" },
  { id: "shf_7510", name: "Reread someday", books: 18, read: 18, created: "30 Nov 2026" },
  {
    id: "shf_7489",
    name: "Cookbooks and kitchen notes",
    books: 7,
    read: 2,
    created: "27 Oct 2026",
  },
  { id: "shf_7455", name: "Borrowed from Mira", books: 3, read: 1, created: "14 Sep 2026" },
  { id: "shf_7402", name: "Poetry, slow mornings", books: 12, read: 12, created: "8 Jun 2026" },
  {
    id: "shf_7318",
    name: "Systems and distributed computing",
    books: 50,
    read: 16,
    created: "22 Mar 2026",
  },
  { id: "shf_7301", name: "Read in 2026", books: 41, read: 29, created: "4 Jan 2026" },
];

export default function Screen() {
  const navigate = useNavigate();
  const fg = brand.primaryColor;
  const muted = brand.neutralColor;
  const line = brand.neutralColor + "33";
  const tint = brand.neutralColor + "14";
  const paper = brand.backgroundColor;

  const [shelves, setShelves] = React.useState(INITIAL_SHELVES);
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState({
    tone: "alert",
    title: "That shelf is not in your library",
    body: "The link you followed points to a shelf on another account, or to one that was deleted. Nothing was opened.",
  });
  const [pendingDelete, setPendingDelete] = React.useState(null);
  const [signingOut, setSigningOut] = React.useState(false);
  const cancelRef = React.useRef(null);
  const nameRef = React.useRef(null);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await api.POST("/auth/logout");
    } catch {
      // Even if the request fails, the session ends locally and the visitor
      // is sent back to the sign-in page: there is nothing to retry here.
    } finally {
      clearSessionToken();
      navigate("sign-in");
    }
  }

  React.useEffect(() => {
    if (!pendingDelete) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setPendingDelete(null);
    };
    document.addEventListener("keydown", onKey);
    if (cancelRef.current) cancelRef.current.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [pendingDelete]);

  const totals = shelves.reduce(
    (acc, s) => ({ books: acc.books + s.books, read: acc.read + s.read }),
    { books: 0, read: 0 },
  );

  const items = shelves.map((s) => ({
    id: s.id,
    title: s.name,
    subtitle:
      s.books === 0
        ? "No books yet. Open the shelf to add the first one."
        : s.read + " of " + s.books + " read",
    meta: "Created " + s.created,
    badge: s.books >= MAX_BOOKS_PER_SHELF ? "Full" : undefined,
  }));

  function openShelf(id) {
    const shelf = shelves.find((s) => s.id === id);
    if (!shelf) {
      setNotice({
        tone: "alert",
        title: "That shelf is no longer here",
        body: "It was deleted from this account. Deletes are immediate, so there is nothing to restore.",
      });
      return;
    }
    navigate("shelf-detail");
  }

  function submitShelf(e) {
    e.preventDefault();
    const value = name.trim();
    if (!value) {
      setError("Give the shelf a name before you create it.");
      if (nameRef.current) nameRef.current.focus();
      return;
    }
    if (value.length > 100) {
      setError(
        "That name is " +
          value.length +
          " characters. Shelf names stop at 100, so take off " +
          (value.length - 100) +
          ".",
      );
      if (nameRef.current) nameRef.current.focus();
      return;
    }
    const clash = shelves.find((s) => s.name.toLowerCase() === value.toLowerCase());
    if (clash) {
      setError('That name is taken. You already have a shelf called "' + clash.name + '".');
      if (nameRef.current) nameRef.current.focus();
      return;
    }
    setSaving(true);
    const shelf = {
      id: "shf_" + (7600 + shelves.length),
      name: value,
      books: 0,
      read: 0,
      created: "12 Dec 2026",
    };
    setShelves([shelf, ...shelves]);
    setName("");
    setError(null);
    setSaving(false);
    setNotice({
      tone: "done",
      title: 'Shelf "' + value + '" created',
      body: "It starts empty. Open it to add a title and an author.",
    });
  }

  function confirmDelete() {
    const shelf = pendingDelete;
    setShelves(shelves.filter((s) => s.id !== shelf.id));
    setPendingDelete(null);
    setNotice({
      tone: "done",
      title: 'Deleted "' + shelf.name + '"',
      body:
        shelf.books > 0
          ? "The " + shelf.books + " books on it went with it. There is no undo and no trash."
          : "The shelf is gone. There is no undo and no trash.",
    });
  }

  const over = name.trim().length > 100;

  return (
    <div
      className="mx-auto w-full max-w-[1024px] px-6 pb-16 pt-6"
      style={{ fontFamily: brand.fontBody, backgroundColor: paper, color: fg }}
    >
      <style>{`
        @keyframes shelfIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
        @keyframes shelfDialogIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes shelfVeilIn { from { opacity: 0; } to { opacity: 1; } }
        .shelf-in { animation: shelfIn 200ms ease-in-out both; }
        .shelf-dialog { animation: shelfDialogIn 220ms ease-in-out both; }
        .shelf-veil { animation: shelfVeilIn 200ms ease-in-out both; }
        .shelf-focus:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) {
          .shelf-in, .shelf-dialog, .shelf-veil { animation: none; }
        }
      `}</style>

      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 style={{ fontFamily: brand.fontHeading, fontSize: 24, lineHeight: 1.2 }}>
            My shelves
          </h1>
          <p className="mt-2 max-w-[62ch]" style={{ fontSize: 14, color: muted, lineHeight: 1.5 }}>
            Every shelf here belongs to this account alone. Nobody else can see them, and shelves
            from other accounts never show up in this list.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="hidden sm:block text-right" style={{ fontSize: 13, color: muted }}>
            Signed in as
            <br />
            <span style={{ color: fg }}>{ACCOUNT.email}</span>
          </p>
          <Button
            onClick={signOut}
            disabled={signingOut}
            className="shelf-focus h-11 rounded-full px-4 transition-colors duration-200 disabled:opacity-50"
            style={{
              fontSize: 14,
              backgroundColor: "transparent",
              color: fg,
              border: "1px solid " + line,
            }}
          >
            Sign out
          </Button>
        </div>
      </header>

      <div className="mt-6 h-px w-full" style={{ backgroundColor: line }} />

      <div
        className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2"
        style={{ fontSize: 13, fontVariantNumeric: "tabular-nums" }}
      >
        <p>
          <span style={{ color: fg }}>{shelves.length}</span>{" "}
          <span style={{ color: muted }}>shelves</span>
        </p>
        <p>
          <span style={{ color: fg }}>{totals.books}</span>{" "}
          <span style={{ color: muted }}>books</span>
        </p>
        <p>
          <span style={{ color: fg }}>{totals.read}</span>{" "}
          <span style={{ color: muted }}>marked read</span>
        </p>
        <p style={{ color: muted }}>Up to {MAX_BOOKS_PER_SHELF} books on each shelf</p>
        <p className="ml-auto" style={{ color: muted }}>
          Synced 10:42
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 order-2 lg:order-1" aria-labelledby="shelf-list-heading">
          <h2
            id="shelf-list-heading"
            className="mb-4"
            style={{ fontFamily: brand.fontHeading, fontSize: 21 }}
          >
            Your shelves, newest first
          </h2>

          {notice ? (
            <div
              role="status"
              className="shelf-in mb-4 flex items-start gap-3 p-4"
              style={{ border: "1px solid " + line, borderRadius: 6, backgroundColor: tint }}
            >
              {notice.tone === "alert" ? (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                  style={{ color: fg }}
                />
              ) : (
                <CheckCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                  style={{ color: fg }}
                />
              )}
              <div className="min-w-0">
                <p style={{ fontSize: 14, color: fg }}>{notice.title}</p>
                <p className="mt-1" style={{ fontSize: 13, color: muted, lineHeight: 1.5 }}>
                  {notice.body}
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss this message"
                onClick={() => setNotice(null)}
                className="shelf-focus ml-auto -mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-opacity duration-200 hover:opacity-60"
                style={{ color: muted }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <DataList
            items={items}
            layout="rows"
            searchable
            state={shelves.length === 0 ? "empty" : "ready"}
            emptyText="No shelves yet. Name one on the right, something like 'Read in 2027', and it shows up here."
            actions={[
              { key: "open", label: "Open" },
              { key: "delete", label: "Delete" },
            ]}
            onItemClick={(item) => openShelf(item.id)}
            onAction={(key, item) => {
              if (key === "open") {
                openShelf(item.id);
                return;
              }
              const shelf = shelves.find((s) => s.id === item.id);
              if (shelf) setPendingDelete(shelf);
            }}
          />

          <p className="mt-4" style={{ fontSize: 13, color: muted, lineHeight: 1.5 }}>
            A shelf keeps the name it was created with. To change one, delete the shelf and create
            it again.
          </p>
        </section>

        <aside className="order-1 lg:order-2" aria-labelledby="new-shelf-heading">
          <div style={{ border: "1px solid " + line, borderRadius: 6, overflow: "hidden" }}>
            <div
              className="px-4 py-2"
              style={{ backgroundColor: tint, borderBottom: "1px solid " + line }}
            >
              <p style={{ fontSize: 13, color: muted }}>
                Shelf card for <span style={{ color: fg }}>{ACCOUNT.email}</span>
              </p>
            </div>
            <form className="p-4" onSubmit={submitShelf} noValidate>
              <h2 id="new-shelf-heading" style={{ fontFamily: brand.fontHeading, fontSize: 21 }}>
                Create a shelf
              </h2>
              <p className="mt-2" style={{ fontSize: 13, color: muted, lineHeight: 1.5 }}>
                Up to 100 characters, and a name you are not already using.
              </p>

              <div className="mt-6">
                <Label htmlFor="shelf-name" style={{ fontSize: 13, color: muted }}>
                  Shelf name
                </Label>
                <Input
                  id="shelf-name"
                  ref={nameRef}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={error ? "true" : "false"}
                  aria-describedby={
                    error ? "shelf-name-error shelf-name-count" : "shelf-name-count"
                  }
                  className="shelf-focus mt-2 w-full transition-colors duration-200"
                  style={{
                    fontSize: 16,
                    color: fg,
                    backgroundColor: "transparent",
                    borderRadius: 0,
                    borderWidth: "0 0 1px 0",
                    borderStyle: "solid",
                    borderColor: error ? fg : line,
                    paddingLeft: 0,
                    paddingRight: 0,
                    boxShadow: "none",
                  }}
                />
                <div className="mt-2 flex items-start justify-between gap-4">
                  {error ? (
                    <p
                      id="shelf-name-error"
                      className="shelf-in"
                      style={{ fontSize: 13, color: fg, lineHeight: 1.5 }}
                    >
                      {error}
                    </p>
                  ) : (
                    <p id="shelf-name-helper" style={{ fontSize: 13, color: muted }}>
                      Names are yours alone, so a repeat of someone else's is fine.
                    </p>
                  )}
                  <p
                    id="shelf-name-count"
                    className="shrink-0"
                    style={{
                      fontSize: 13,
                      color: over ? fg : muted,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {name.trim().length}/100
                  </p>
                </div>
              </div>

              <Button
                type="submit"
                disabled={saving}
                className="shelf-focus mt-6 flex h-11 w-full items-center justify-center gap-2 transition-opacity duration-200 hover:opacity-90 disabled:opacity-50"
                style={{
                  fontSize: 14,
                  borderRadius: 6,
                  backgroundColor: fg,
                  color: paper,
                  border: "1px solid " + fg,
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {saving ? "Creating shelf" : "Create shelf"}
              </Button>
            </form>
            <div aria-hidden="true">
              <div className="h-px" style={{ backgroundColor: line }} />
              <div className="h-6" />
              <div className="h-px" style={{ backgroundColor: line }} />
              <div className="h-6" />
            </div>
          </div>
        </aside>
      </div>

      {pendingDelete ? (
        <div
          className="shelf-veil fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ backgroundColor: fg + "66" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingDelete(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-shelf-title"
            aria-describedby="delete-shelf-body"
            className="shelf-dialog w-full max-w-md p-6"
            style={{
              backgroundColor: paper,
              borderRadius: 6,
              border: "1px solid " + line,
              boxShadow:
                "rgba(0, 0, 0, 0.12) 0px 2px 4px 0px, rgba(0, 0, 0, 0.08) 0px 8px 12px 0px",
            }}
          >
            <h2 id="delete-shelf-title" style={{ fontFamily: brand.fontHeading, fontSize: 21 }}>
              Delete "{pendingDelete.name}"?
            </h2>
            <p
              id="delete-shelf-body"
              className="mt-4"
              style={{ fontSize: 14, color: muted, lineHeight: 1.5 }}
            >
              {pendingDelete.books > 0
                ? "The shelf and the " +
                  pendingDelete.books +
                  " books on it are removed straight away. There is no undo and no trash to pull them back from."
                : "The shelf is removed straight away. There is no undo and no trash to pull it back from."}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                ref={cancelRef}
                onClick={() => setPendingDelete(null)}
                className="shelf-focus h-11 px-4 transition-colors duration-200"
                style={{
                  fontSize: 14,
                  borderRadius: 6,
                  backgroundColor: "transparent",
                  color: fg,
                  border: "1px solid " + line,
                }}
              >
                Keep shelf
              </Button>
              <Button
                onClick={confirmDelete}
                className="shelf-focus flex h-11 items-center justify-center gap-2 px-4 transition-opacity duration-200 hover:opacity-90"
                style={{
                  fontSize: 14,
                  borderRadius: 6,
                  backgroundColor: fg,
                  color: paper,
                  border: "1px solid " + fg,
                }}
              >
                <Trash className="h-4 w-4" aria-hidden="true" />
                Delete shelf
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
