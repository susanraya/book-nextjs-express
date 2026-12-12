import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Page from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
}));

const postMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: vi.fn(),
    POST: (...args: unknown[]) => postMock(...args),
    DELETE: vi.fn(),
    PATCH: vi.fn(),
  },
}));

function openAddForm() {
  fireEvent.click(screen.getByRole("button", { name: "Add a book" }));
}

function titleInput() {
  return screen.getByLabelText("Title *");
}

function authorInput() {
  return screen.getByLabelText("Author *");
}

function submitButton() {
  return screen.getByRole("button", { name: "Add to this shelf" });
}

async function waitForReady() {
  expect(await screen.findByText("7 on this shelf")).toBeInTheDocument();
}

describe("Shelf view", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  describe("renaming", () => {
    it("[AC-019] offers no edit or rename control for the shelf name", () => {
      render(<Page />);

      expect(screen.getByText("Winter reading 2026")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /rename/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/rename/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/shelf name/i)).not.toBeInTheDocument();
    });
  });

  describe("adding a book", () => {
    it("[AC-023] adds a book with a title and author, marks it not read, and shows it in the shelf's book list", async () => {
      postMock.mockResolvedValue({
        data: {
          id: "99999999-9999-9999-9999-999999999999",
          title: "Demon Copperhead",
          author: "Barbara Kingsolver",
          isRead: false,
          createdAt: "2026-12-13T00:00:00.000Z",
        },
        error: undefined,
        response: { status: 201 },
      });

      render(<Page />);
      await waitForReady();

      openAddForm();
      fireEvent.change(titleInput(), { target: { value: "Demon Copperhead" } });
      fireEvent.change(authorInput(), { target: { value: "Barbara Kingsolver" } });
      fireEvent.click(submitButton());

      await waitFor(() =>
        expect(postMock).toHaveBeenCalledWith("/shelves/shf_4821/books", {
          body: { title: "Demon Copperhead", author: "Barbara Kingsolver" },
        }),
      );

      expect(await screen.findByText("Demon Copperhead")).toBeInTheDocument();
      expect(
        await screen.findByText("Added Demon Copperhead by Barbara Kingsolver, marked not read."),
      ).toBeInTheDocument();
      expect(screen.getByText("8 on this shelf")).toBeInTheDocument();
    });

    it("[AC-024] rejects an empty title with a validation message and adds no book", async () => {
      render(<Page />);
      await waitForReady();

      openAddForm();
      fireEvent.change(authorInput(), { target: { value: "Barbara Kingsolver" } });
      fireEvent.click(submitButton());

      expect(await screen.findByText("Enter the title.")).toBeInTheDocument();
      expect(postMock).not.toHaveBeenCalled();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });

    it("[AC-024] rejects an empty author with a validation message and adds no book", async () => {
      render(<Page />);
      await waitForReady();

      openAddForm();
      fireEvent.change(titleInput(), { target: { value: "Demon Copperhead" } });
      fireEvent.click(submitButton());

      expect(await screen.findByText("Enter the author.")).toBeInTheDocument();
      expect(postMock).not.toHaveBeenCalled();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });

    it("[AC-025] rejects a title over 255 characters with a validation message and adds no book", async () => {
      render(<Page />);
      await waitForReady();

      const longTitle = "a".repeat(256);
      openAddForm();
      fireEvent.change(titleInput(), { target: { value: longTitle } });
      fireEvent.change(authorInput(), { target: { value: "Barbara Kingsolver" } });
      fireEvent.click(submitButton());

      expect(
        await screen.findByText("That title is 256 characters. Titles stop at 255, so take off 1."),
      ).toBeInTheDocument();
      expect(postMock).not.toHaveBeenCalled();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });

    it("[AC-025] rejects an author over 255 characters with a validation message and adds no book", async () => {
      render(<Page />);
      await waitForReady();

      const longAuthor = "b".repeat(300);
      openAddForm();
      fireEvent.change(titleInput(), { target: { value: "Demon Copperhead" } });
      fireEvent.change(authorInput(), { target: { value: longAuthor } });
      fireEvent.click(submitButton());

      expect(
        await screen.findByText(
          "That author is 300 characters. Authors stop at 255, so take off 45.",
        ),
      ).toBeInTheDocument();
      expect(postMock).not.toHaveBeenCalled();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });

    it("[AC-026] shows the shelf-full message and adds no book when the shelf is full", async () => {
      postMock.mockResolvedValue({
        data: undefined,
        error: { error: "shelf is full" },
        response: { status: 409 },
      });

      render(<Page />);
      await waitForReady();

      openAddForm();
      fireEvent.change(titleInput(), { target: { value: "Demon Copperhead" } });
      fireEvent.change(authorInput(), { target: { value: "Barbara Kingsolver" } });
      fireEvent.click(submitButton());

      expect(
        await screen.findByText(
          "This shelf is full. It holds 50 books (MAX_BOOKS_PER_SHELF). Delete a book here, or start another shelf.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });

    it("[AC-023] shows a server error and adds no book when the add call fails", async () => {
      postMock.mockResolvedValue({
        data: undefined,
        error: { error: "something went wrong" },
        response: { status: 500 },
      });

      render(<Page />);
      await waitForReady();

      openAddForm();
      fireEvent.change(titleInput(), { target: { value: "Demon Copperhead" } });
      fireEvent.change(authorInput(), { target: { value: "Barbara Kingsolver" } });
      fireEvent.click(submitButton());

      expect(
        await screen.findByText("Something went wrong adding this book. Try again."),
      ).toBeInTheDocument();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });
  });
});
