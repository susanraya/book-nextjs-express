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

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function Screen() {
  const navigate = useNavigate();
  const fg = brand.primaryColor;
  const muted = brand.neutralColor;
  const line = brand.neutralColor + "33";
  const tint = brand.neutralColor + "14";
  const paper = brand.backgroundColor;

  const [shelves, setShelves] = React.useState([]);
  const [listState, setListState] = React.useState("loading");
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState(null);
  const [signingOut, setSigningOut] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState(null);
  const [deleting, setDeleting] = React.useState(false);
  const nameRef = React.useRef(null);
  const cancelDeleteRef = React.useRef(null);

  const loadShelves = React.useCallback(async () => {
    setListState("loading");
    try {
      const { data, error: err } = await api.GET("/shelves");
      if (err) {
        setListState("error");
        return;
      }
      setShelves(data ?? []);
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, []);

  React.useEffect(() => {
    loadShelves();
  }, [loadShelves]);

  React.useEffect(() => {
    if (!pendingDelete) return;
    if (cancelDeleteRef.current) cancelDeleteRef.current.focus();
    const onKey = (e) => {
      if (e.key === "Escape") setPendingDelete(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pendingDelete]);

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

  const items = shelves.map((s) => ({
    id: s.id,
    title: s.name,
    meta: "Created " + formatDate(s.createdAt),
  }));

  function handleShelfAction(key, item) {
    if (key !== "delete") return;
    const shelf = shelves.find((s) => s.id === item.id);
    if (!shelf) return;
    setPendingDelete(shelf);
  }

  async function confirmDeleteShelf() {
    if (deleting || !pendingDelete) return;
    const shelf = pendingDelete;
    setDeleting(true);
    try {
      const { error: err } = await api.DELETE("/shelves/" + shelf.id);
      if (err) {
        setDeleting(false);
        setPendingDelete(null);
        setNotice({
          tone: "alert",
          title: "The shelf was not deleted",
          body: "Something went wrong talking to the server. Try again.",
        });
        return;
      }
      setShelves((prev) => prev.filter((s) => s.id !== shelf.id));
      setPendingDelete(null);
      setDeleting(false);
      setNotice({
        tone: "done",
        title: 'Shelf "' + shelf.name + '" deleted',
        body: "It and its books are gone for good. There is no undo or trash to restore them from.",
      });
    } catch {
      setDeleting(false);
      setPendingDelete(null);
      setNotice({
        tone: "alert",
        title: "The shelf was not deleted",
        body: "Something went wrong talking to the server. Try again.",
      });
    }
  }

  async function submitShelf(e) {
    e.preventDefault();
    if (saving) return;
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

    setSaving(true);
    try {
      const {
        data,
        error: err,
        response,
      } = await api.POST("/shelves", {
        body: { name: value },
      });
      if (err) {
        setSaving(false);
        if (response && response.status === 409) {
          setError('That name is taken. You already have a shelf called "' + value + '".');
        } else {
          setError(err.error || "Give the shelf a name of 100 characters or fewer.");
        }
        if (nameRef.current) nameRef.current.focus();
        return;
      }
      setShelves((prev) => [data, ...prev]);
      setName("");
      setError(null);
      setSaving(false);
      setListState("ready");
      setNotice({
        tone: "done",
        title: 'Shelf "' + data.name + '" created',
        body: "It starts empty. Open it to add a title and an author.",
      });
    } catch {
      setSaving(false);
      setNotice({
        tone: "alert",
        title: "The shelf was not created",
        body: "Something went wrong talking to the server. Try again.",
      });
    }
  }

  const over = name.trim().length > 100;

  return (
    <div
      className="mx-auto w-full max-w-[1024px] px-6 pb-16 pt-6"
      style={{ fontFamily: brand.fontBody, backgroundColor: paper, color: fg }}
    >
      <style>{`
        @keyframes shelfIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
        .shelf-in { animation: shelfIn 200ms ease-in-out both; }
        .shelf-focus:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) {
          .shelf-in { animation: none; }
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

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 order-2 lg:order-1" aria-labelledby="shelf-list-heading">
          <h2
            id="shelf-list-heading"
            className="mb-4"
            style={{ fontFamily: brand.fontHeading, fontSize: 21 }}
          >
            Your shelves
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
            state={listState}
            emptyText="No shelves yet. Name one on the right, something like 'Read in 2027', and it shows up here."
            onItemClick={() => navigate("shelf-detail")}
            actions={[{ key: "delete", label: "Delete" }]}
            onAction={handleShelfAction}
          />
        </section>

        <aside className="order-1 lg:order-2" aria-labelledby="new-shelf-heading">
          <div style={{ border: "1px solid " + line, borderRadius: 6, overflow: "hidden" }}>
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
          </div>
        </aside>
      </div>

      {pendingDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ backgroundColor: brand.neutralColor + "66" }}
          onClick={() => (deleting ? null : setPendingDelete(null))}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-shelf-title"
            aria-describedby="delete-shelf-body"
            className="shelf-in w-full max-w-[420px] p-6"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: paper,
              border: "1px solid " + line,
              borderRadius: 6,
            }}
          >
            <h2
              id="delete-shelf-title"
              style={{ fontFamily: brand.fontHeading, fontSize: 21, color: fg }}
            >
              Delete "{pendingDelete.name}"?
            </h2>
            <p
              id="delete-shelf-body"
              className="mt-2"
              style={{ fontSize: 14, color: muted, lineHeight: 1.5 }}
            >
              This shelf and every book on it will be removed straight away. There is no undo and no
              trash to restore them from.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                ref={cancelDeleteRef}
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="shelf-focus h-11 rounded-full px-4 transition-colors duration-200 disabled:opacity-50"
                style={{
                  fontSize: 14,
                  backgroundColor: "transparent",
                  color: fg,
                  border: "1px solid " + line,
                }}
              >
                Keep the shelf
              </Button>
              <Button
                onClick={confirmDeleteShelf}
                disabled={deleting}
                className="shelf-focus inline-flex h-11 items-center gap-2 rounded-full px-4 transition-opacity duration-200 hover:opacity-90 disabled:opacity-50"
                style={{
                  fontSize: 14,
                  backgroundColor: fg,
                  color: paper,
                  border: "1px solid " + fg,
                }}
              >
                <Trash className="h-4 w-4" aria-hidden="true" />
                {deleting ? "Deleting shelf" : "Delete shelf"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
