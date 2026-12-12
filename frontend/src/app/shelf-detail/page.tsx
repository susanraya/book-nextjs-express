// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
"use client";
// Generated screens hold state and handle events, which a server component
// cannot do. Next.js renders on the server unless a module says otherwise.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { DataList } from "@/blocks";

const { Button, Separator, Input, Label } = UI;

const { Plus, X, Trash, ArrowLeft, AlertCircle, CheckCircle } = Icons;

const MAX_BOOKS_PER_SHELF = 50;

const SHELF = {
  id: "shf_4821",
  name: "Winter reading 2026",
  created_at_display: "Created 14 November 2026",
};

const SIGNED_IN_AS = "susan.raya@quorq.ai";

function formatAdded(iso) {
  try {
    return (
      "Added " +
      new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    );
  } catch {
    return "Added";
  }
}

const HAIRLINE =
  "color-mix(in srgb, " + brand.neutralColor + " 32%, " + brand.backgroundColor + ")";
const SURFACE = "color-mix(in srgb, " + brand.neutralColor + " 7%, " + brand.backgroundColor + ")";
const SLOT_EMPTY =
  "color-mix(in srgb, " + brand.neutralColor + " 20%, " + brand.backgroundColor + ")";
const SCRIM = "color-mix(in srgb, " + brand.primaryColor + " 48%, transparent)";

const CSS = `
@keyframes bnxRise { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
@keyframes bnxFade { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: none; } }
.bnx-rise { animation: bnxRise 220ms ease-in-out both; }
.bnx-fade { animation: bnxFade 200ms ease-in-out both; }
.bnx-focus:focus-visible { outline: 2px solid ${brand.primaryColor}; outline-offset: 2px; border-radius: 6px; }
.bnx-slot { transition: background-color 200ms ease-in-out, border-color 200ms ease-in-out; }
@media (prefers-reduced-motion: reduce) {
  .bnx-rise, .bnx-fade { animation: none; }
  .bnx-slot { transition: none; }
}
`;

export default function Screen() {
  const navigate = useNavigate();
  const [books, setBooks] = React.useState([]);
  const [phase, setPhase] = React.useState("loading");
  const [addOpen, setAddOpen] = React.useState(false);
  const [formError, setFormError] = React.useState(null);
  const [title, setTitle] = React.useState("");
  const [author, setAuthor] = React.useState("");
  const [titleError, setTitleError] = React.useState(null);
  const [authorError, setAuthorError] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [status, setStatus] = React.useState("");
  const [pendingDelete, setPendingDelete] = React.useState(null);
  const cancelRef = React.useRef(null);
  const titleRef = React.useRef(null);
  const authorRef = React.useRef(null);

  const loadBooks = React.useCallback(async () => {
    setPhase("loading");
    try {
      const { data, error: err } = await api.GET("/shelves/" + SHELF.id + "/books");
      if (err) {
        setPhase("error");
        return;
      }
      setBooks(
        (data ?? []).map((b) => ({
          id: b.id,
          title: b.title,
          author: b.author,
          is_read: b.isRead,
          added: formatAdded(b.createdAt),
        })),
      );
      setPhase("ready");
    } catch {
      setPhase("error");
    }
  }, []);

  React.useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  React.useEffect(() => {
    if (!pendingDelete) return;
    if (cancelRef.current) cancelRef.current.focus();
    const onKey = (e) => {
      if (e.key === "Escape") setPendingDelete(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pendingDelete]);

  const readCount = books.filter((b) => b.is_read).length;
  const isFull = books.length >= MAX_BOOKS_PER_SHELF;
  const slotsLeft = MAX_BOOKS_PER_SHELF - books.length;

  const items = books.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.author,
    meta: b.added,
    badge: b.is_read ? "Read" : "Not read",
  }));

  const listState =
    phase === "loading"
      ? "loading"
      : phase === "error"
        ? "error"
        : books.length === 0
          ? "empty"
          : "ready";

  async function submitAdd(e) {
    e.preventDefault();
    if (submitting) return;

    const t = title.trim();
    const a = author.trim();
    let tErr = null;
    let aErr = null;
    if (!t) {
      tErr = "Enter the title.";
    } else if (t.length > 255) {
      tErr =
        "That title is " +
        t.length +
        " characters. Titles stop at 255, so take off " +
        (t.length - 255) +
        ".";
    }
    if (!a) {
      aErr = "Enter the author.";
    } else if (a.length > 255) {
      aErr =
        "That author is " +
        a.length +
        " characters. Authors stop at 255, so take off " +
        (a.length - 255) +
        ".";
    }
    if (tErr || aErr) {
      setTitleError(tErr);
      setAuthorError(aErr);
      setFormError(null);
      if (tErr && titleRef.current) titleRef.current.focus();
      else if (authorRef.current) authorRef.current.focus();
      return;
    }

    if (isFull) {
      setFormError(
        "This shelf is full. It holds " +
          MAX_BOOKS_PER_SHELF +
          " books (MAX_BOOKS_PER_SHELF). Delete a book here, or start another shelf.",
      );
      return;
    }

    setTitleError(null);
    setAuthorError(null);
    setFormError(null);
    setSubmitting(true);
    try {
      const {
        data,
        error: err,
        response,
      } = await api.POST("/shelves/" + SHELF.id + "/books", {
        body: { title: t, author: a },
      });
      if (err) {
        setSubmitting(false);
        if (response && response.status === 409) {
          setFormError(
            "This shelf is full. It holds " +
              MAX_BOOKS_PER_SHELF +
              " books (MAX_BOOKS_PER_SHELF). Delete a book here, or start another shelf.",
          );
        } else if (response && response.status === 400) {
          setFormError("Title and author are both needed, each 255 characters or fewer.");
        } else {
          setFormError("Something went wrong adding this book. Try again.");
        }
        return;
      }
      const book = {
        id: data.id,
        title: data.title,
        author: data.author,
        is_read: data.isRead,
        added: "Added just now",
      };
      setBooks([book, ...books]);
      setTitle("");
      setAuthor("");
      setAddOpen(false);
      setSubmitting(false);
      setStatus("Added " + book.title + " by " + book.author + ", marked not read.");
    } catch {
      setSubmitting(false);
      setFormError("Something went wrong adding this book. Try again.");
    }
  }

  async function handleAction(key, item) {
    const book = books.find((b) => b.id === item.id);
    if (!book) return;
    if (key === "toggle") {
      try {
        const { data, error: err } = await api.PATCH("/books/" + book.id);
        if (err || !data) {
          setStatus("Something went wrong updating " + book.title + ". Try again.");
          return;
        }
        setBooks(books.map((b) => (b.id === book.id ? { ...b, is_read: data.isRead } : b)));
        setStatus(book.title + " is now marked " + (data.isRead ? "read" : "not read") + ".");
      } catch {
        setStatus("Something went wrong updating " + book.title + ". Try again.");
      }
    }
    if (key === "delete") setPendingDelete(book);
  }

  async function confirmDelete() {
    const book = pendingDelete;
    if (!book) return;
    setPendingDelete(null);
    try {
      const { error: err } = await api.DELETE("/books/" + book.id);
      if (err) {
        setStatus("Something went wrong deleting " + book.title + ". Try again.");
        return;
      }
      setBooks(books.filter((b) => b.id !== book.id));
      setStatus("Removed " + book.title + " from " + SHELF.name + ". There is no undo.");
    } catch {
      setStatus("Something went wrong deleting " + book.title + ". Try again.");
    }
  }

  const metaItem = (text) => (
    <span className="whitespace-nowrap" style={{ fontSize: "13px", color: brand.neutralColor }}>
      {text}
    </span>
  );

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{CSS}</style>

      <div className="mx-auto w-full max-w-[1024px] px-6 py-10">
        <Button
          variant="ghost"
          onClick={() => navigate("shelves")}
          className="bnx-focus -ml-3 inline-flex min-h-[44px] items-center gap-2 px-3"
          style={{ fontSize: "14px", color: brand.neutralColor }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All shelves
        </Button>

        <header className="mt-6">
          <h1 style={{ fontFamily: brand.fontHeading, fontSize: "24px", lineHeight: 1.2 }}>
            {SHELF.name}
          </h1>
          <div
            className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1"
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {metaItem(SHELF.created_at_display)}
            <span aria-hidden="true" style={{ color: SLOT_EMPTY }}>
              |
            </span>
            {metaItem(books.length + " of " + MAX_BOOKS_PER_SHELF + " books")}
            <span aria-hidden="true" style={{ color: SLOT_EMPTY }}>
              |
            </span>
            {metaItem(readCount + " read")}
          </div>
        </header>

        {/* Shelf spine meter: one slot per place on the shelf */}
        <div className="mt-6">
          <div className="flex items-end gap-[4px]" aria-hidden="true">
            {Array.from({ length: MAX_BOOKS_PER_SHELF }).map((_, i) => {
              const book = books[books.length - 1 - i];
              return (
                <div
                  key={i}
                  className="bnx-slot h-6 flex-1"
                  style={{
                    borderRadius: "4px",
                    backgroundColor: book
                      ? book.is_read
                        ? brand.primaryColor
                        : brand.backgroundColor
                      : SLOT_EMPTY,
                    border: book ? "1px solid " + brand.primaryColor : "1px solid transparent",
                    height: book ? "24px" : "12px",
                  }}
                />
              );
            })}
          </div>
          <p
            className="mt-2"
            style={{
              fontSize: "13px",
              color: brand.neutralColor,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {readCount} read, {books.length - readCount} still to read, {slotsLeft} free{" "}
            {slotsLeft === 1 ? "place" : "places"} on this shelf.
          </p>
        </div>

        {/* Add a book */}
        <section className="mt-10" aria-labelledby="add-heading">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="add-heading" style={{ fontFamily: brand.fontHeading, fontSize: "21px" }}>
                Add a book
              </h2>
              <p className="mt-1" style={{ fontSize: "14px", color: brand.neutralColor }}>
                Title and author are both needed. New books land at the top, marked not read.
              </p>
            </div>
            <Button
              onClick={() => {
                setAddOpen(!addOpen);
                setFormError(null);
                setTitleError(null);
                setAuthorError(null);
              }}
              disabled={isFull}
              aria-expanded={addOpen}
              aria-controls="add-panel"
              className="bnx-focus inline-flex min-h-[44px] items-center gap-2 px-4"
              style={{
                backgroundColor: isFull ? SLOT_EMPTY : brand.primaryColor,
                color: isFull ? brand.neutralColor : brand.backgroundColor,
                borderRadius: "6px",
                fontSize: "14px",
                transition: "opacity 200ms ease-in-out",
              }}
            >
              {addOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {addOpen ? "Close the form" : "Add a book"}
            </Button>
          </div>

          {isFull ? (
            <p
              className="mt-4 flex items-start gap-2 p-4"
              style={{
                border: "1px solid " + brand.primaryColor,
                borderRadius: "6px",
                fontSize: "14px",
              }}
            >
              <AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                This shelf is full at {MAX_BOOKS_PER_SHELF} books, the value set for
                MAX_BOOKS_PER_SHELF. Delete a book below, or put the next one on another shelf.
              </span>
            </p>
          ) : null}

          {addOpen && !isFull ? (
            <div
              id="add-panel"
              className="bnx-rise mt-4 p-6"
              style={{
                border: "1px solid " + HAIRLINE,
                borderRadius: "6px",
                backgroundColor: SURFACE,
              }}
            >
              {formError ? (
                <p
                  role="alert"
                  className="mb-4 flex items-start gap-2 p-4"
                  style={{
                    border: "1px solid " + brand.primaryColor,
                    borderRadius: "6px",
                    backgroundColor: brand.backgroundColor,
                    fontSize: "14px",
                  }}
                >
                  <AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </p>
              ) : null}
              <form onSubmit={submitAdd} noValidate>
                <div>
                  <Label htmlFor="add-book-title" style={{ fontSize: "13px" }}>
                    Title *
                  </Label>
                  <Input
                    id="add-book-title"
                    ref={titleRef}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (titleError) setTitleError(null);
                    }}
                    placeholder="Demon Copperhead"
                    aria-invalid={titleError ? "true" : "false"}
                    aria-describedby={titleError ? "add-book-title-error" : undefined}
                    className="bnx-focus mt-2 w-full"
                    style={{ fontSize: "16px" }}
                  />
                  {titleError ? (
                    <p
                      id="add-book-title-error"
                      role="alert"
                      className="mt-2"
                      style={{ fontSize: "13px" }}
                    >
                      {titleError}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4">
                  <Label htmlFor="add-book-author" style={{ fontSize: "13px" }}>
                    Author *
                  </Label>
                  <Input
                    id="add-book-author"
                    ref={authorRef}
                    value={author}
                    onChange={(e) => {
                      setAuthor(e.target.value);
                      if (authorError) setAuthorError(null);
                    }}
                    placeholder="Barbara Kingsolver"
                    aria-invalid={authorError ? "true" : "false"}
                    aria-describedby={authorError ? "add-book-author-error" : undefined}
                    className="bnx-focus mt-2 w-full"
                    style={{ fontSize: "16px" }}
                  />
                  {authorError ? (
                    <p
                      id="add-book-author-error"
                      role="alert"
                      className="mt-2"
                      style={{ fontSize: "13px" }}
                    >
                      {authorError}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="bnx-focus mt-6 inline-flex min-h-[44px] items-center gap-2 px-4"
                  style={{
                    backgroundColor: brand.primaryColor,
                    color: brand.backgroundColor,
                    borderRadius: "6px",
                    fontSize: "14px",
                  }}
                >
                  {submitting ? "Adding book" : "Add to this shelf"}
                </Button>
              </form>
            </div>
          ) : null}
        </section>

        <p
          role="status"
          aria-live="polite"
          className="mt-6 min-h-[20px]"
          style={{ fontSize: "14px", color: status ? brand.primaryColor : "transparent" }}
        >
          {status ? (
            <span className="bnx-fade inline-flex items-center gap-2">
              <CheckCircle className="h-4 w-4" aria-hidden="true" />
              {status}
            </span>
          ) : (
            "."
          )}
        </p>

        <div style={{ borderTop: "1px solid " + HAIRLINE }} className="mt-6" />

        {/* Books */}
        <section className="mt-8" aria-labelledby="books-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="books-heading" style={{ fontFamily: brand.fontHeading, fontSize: "21px" }}>
              Books, newest first
            </h2>
            <p
              style={{
                fontSize: "13px",
                color: brand.neutralColor,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {phase === "loading" ? "Loading your shelf" : books.length + " on this shelf"}
            </p>
          </div>

          <div className="mt-4">
            <DataList
              items={items}
              layout="rows"
              searchable
              state={listState}
              emptyText="Nothing on this shelf yet. Add a book with its title and author and it will show here, newest first."
              actions={[
                { key: "toggle", label: "Read or not read" },
                { key: "delete", label: "Delete" },
              ]}
              onAction={handleAction}
            />
          </div>

          <p className="mt-4" style={{ fontSize: "13px", color: brand.neutralColor }}>
            Titles and authors stay as they were typed, and a book stays on the shelf it was added
            to. To correct one, delete it and add it again.
          </p>
        </section>

        <footer className="mt-10">
          <Separator />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p style={{ fontSize: "13px", color: brand.neutralColor }}>
              book nextjs express. Only you can see this shelf, signed in as {SIGNED_IN_AS}.
            </p>
            <Button
              variant="ghost"
              onClick={() => navigate("shelves")}
              className="bnx-focus min-h-[44px] px-3"
              style={{ fontSize: "13px", color: brand.neutralColor }}
            >
              Back to all shelves
            </Button>
          </div>
        </footer>
      </div>

      {pendingDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ backgroundColor: SCRIM }}
          onClick={() => setPendingDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-body"
            className="bnx-fade w-full max-w-[420px] p-6"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: brand.backgroundColor,
              border: "1px solid " + HAIRLINE,
              borderRadius: "6px",
              boxShadow:
                "rgba(0, 0, 0, 0.12) 0px 2px 4px 0px, rgba(0, 0, 0, 0.08) 0px 8px 12px 0px",
            }}
          >
            <h2 id="confirm-title" style={{ fontFamily: brand.fontHeading, fontSize: "21px" }}>
              Delete this book?
            </h2>
            <p
              id="confirm-body"
              className="mt-2"
              style={{ fontSize: "14px", color: brand.neutralColor }}
            >
              {pendingDelete.title} by {pendingDelete.author} will be removed from {SHELF.name}{" "}
              straight away. There is no undo and no trash to restore it from.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                ref={cancelRef}
                variant="outline"
                onClick={() => setPendingDelete(null)}
                className="bnx-focus min-h-[44px] px-4"
                style={{
                  borderColor: brand.primaryColor,
                  color: brand.primaryColor,
                  borderRadius: "6px",
                  fontSize: "14px",
                }}
              >
                Keep the book
              </Button>
              <Button
                onClick={confirmDelete}
                className="bnx-focus inline-flex min-h-[44px] items-center gap-2 px-4"
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  borderRadius: "6px",
                  fontSize: "14px",
                }}
              >
                <Trash className="h-4 w-4" aria-hidden="true" />
                Delete book
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
