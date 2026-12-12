import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Page from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
}));

const postMock = vi.fn();
const getMock = vi.fn();
const patchMock = vi.fn();
const deleteMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
    DELETE: (...args: unknown[]) => deleteMock(...args),
    PATCH: (...args: unknown[]) => patchMock(...args),
  },
}));

const SEVEN_BOOKS = [
  {
    id: "bk_7741",
    title: "The Bee Sting",
    author: "Paul Murray",
    isRead: false,
    createdAt: "2026-12-11T00:00:00.000Z",
  },
  {
    id: "bk_7730",
    title: "Orbital",
    author: "Samantha Harvey",
    isRead: true,
    createdAt: "2026-12-09T00:00:00.000Z",
  },
  {
    id: "bk_7722",
    title: "Piranesi",
    author: "Susanna Clarke",
    isRead: true,
    createdAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "bk_7719",
    title: "The Covenant of Water",
    author: "Abraham Verghese",
    isRead: false,
    createdAt: "2026-12-05T00:00:00.000Z",
  },
  {
    id: "bk_7705",
    title: "Trust",
    author: "Hernan Diaz",
    isRead: true,
    createdAt: "2026-12-02T00:00:00.000Z",
  },
  {
    id: "bk_7698",
    title: "Small Things Like These",
    author: "Claire Keegan",
    isRead: false,
    createdAt: "2026-11-28T00:00:00.000Z",
  },
  {
    id: "bk_7681",
    title: "Weather",
    author: "Jenny Offill",
    isRead: false,
    createdAt: "2026-11-24T00:00:00.000Z",
  },
];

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
    getMock.mockReset();
    patchMock.mockReset();
    deleteMock.mockReset();
    getMock.mockResolvedValue({
      data: SEVEN_BOOKS,
      error: undefined,
      response: { status: 200 },
    });
  });

  describe("the book list", () => {
    it("[AC-028] lists the shelf's books newest-first, each with title, author and read status", async () => {
      render(<Page />);
      await waitForReady();

      expect(getMock).toHaveBeenCalledWith("/shelves/shf_4821/books");

      const titles = screen.getAllByText(
        /The Bee Sting|Orbital|Piranesi|The Covenant of Water|Trust|Small Things Like These|Weather/,
      );
      expect(titles.map((el) => el.textContent)).toEqual([
        "The Bee Sting",
        "Orbital",
        "Piranesi",
        "The Covenant of Water",
        "Trust",
        "Small Things Like These",
        "Weather",
      ]);

      expect(screen.getByText("Paul Murray")).toBeInTheDocument();
      expect(screen.getAllByText("Read").length).toBe(3);
      expect(screen.getAllByText("Not read").length).toBe(4);
    });

    it("[AC-029] shows an empty list without error when the shelf has no books", async () => {
      getMock.mockReset();
      getMock.mockResolvedValue({ data: [], error: undefined, response: { status: 200 } });

      render(<Page />);

      expect(
        await screen.findByText(
          "Nothing on this shelf yet. Add a book with its title and author and it will show here, newest first.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByText("0 on this shelf")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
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

  describe("editing and moving books", () => {
    it("[AC-035] offers no edit control for a book's title or author", async () => {
      render(<Page />);
      await waitForReady();

      expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/edit title/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/edit author/i)).not.toBeInTheDocument();
      expect(
        screen.getByText(
          "Titles and authors stay as they were typed, and a book stays on the shelf it was added to. To correct one, delete it and add it again.",
        ),
      ).toBeInTheDocument();
    });

    it("[AC-035] offers no control to move a book to another shelf", async () => {
      render(<Page />);
      await waitForReady();

      expect(screen.queryByRole("button", { name: /move/i })).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/move to/i)).not.toBeInTheDocument();
      expect(screen.queryByRole("combobox", { name: /shelf/i })).not.toBeInTheDocument();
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

  describe("toggling read status", () => {
    it("[AC-030] marks a not-read book as read and shows the new status", async () => {
      patchMock.mockResolvedValue({
        data: {
          id: "bk_7741",
          title: "The Bee Sting",
          author: "Paul Murray",
          isRead: true,
          createdAt: "2026-12-11T00:00:00.000Z",
        },
        error: undefined,
        response: { status: 200 },
      });

      render(<Page />);
      await waitForReady();

      fireEvent.click(screen.getByRole("button", { name: "Read or not read The Bee Sting" }));

      await waitFor(() => expect(patchMock).toHaveBeenCalledWith("/books/bk_7741"));
      expect(await screen.findByText("The Bee Sting is now marked read.")).toBeInTheDocument();
      expect(screen.getAllByText("Read").length).toBe(4);
    });

    it("[AC-031] marks a read book as not-read and shows the new status", async () => {
      patchMock.mockResolvedValue({
        data: {
          id: "bk_7730",
          title: "Orbital",
          author: "Samantha Harvey",
          isRead: false,
          createdAt: "2026-12-09T00:00:00.000Z",
        },
        error: undefined,
        response: { status: 200 },
      });

      render(<Page />);
      await waitForReady();

      fireEvent.click(screen.getByRole("button", { name: "Read or not read Orbital" }));

      await waitFor(() => expect(patchMock).toHaveBeenCalledWith("/books/bk_7730"));
      expect(await screen.findByText("Orbital is now marked not read.")).toBeInTheDocument();
      expect(screen.getAllByText("Not read").length).toBe(5);
    });

    it("[AC-030] shows an error message and leaves the status unchanged when the toggle call fails", async () => {
      patchMock.mockResolvedValue({
        data: undefined,
        error: { error: "not found" },
        response: { status: 404 },
      });

      render(<Page />);
      await waitForReady();

      fireEvent.click(screen.getByRole("button", { name: "Read or not read The Bee Sting" }));

      await waitFor(() => expect(patchMock).toHaveBeenCalledWith("/books/bk_7741"));
      expect(
        await screen.findByText("Something went wrong updating The Bee Sting. Try again."),
      ).toBeInTheDocument();
      expect(screen.getAllByText("Not read").length).toBe(4);
    });
  });

  describe("deleting a book", () => {
    it("[AC-032] removes the book from the shelf after confirming deletion at the prompt", async () => {
      deleteMock.mockResolvedValue({ data: {}, error: undefined, response: { status: 200 } });

      render(<Page />);
      await waitForReady();

      fireEvent.click(screen.getByRole("button", { name: "Delete The Bee Sting" }));

      expect(await screen.findByText("Delete this book?")).toBeInTheDocument();
      expect(
        screen.getByText(
          "The Bee Sting by Paul Murray will be removed from Winter reading 2026 straight away. There is no undo and no trash to restore it from.",
        ),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Delete book" }));

      await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("/books/bk_7741"));
      expect(screen.queryByText("Delete this book?")).not.toBeInTheDocument();
      expect(screen.queryByText("The Bee Sting")).not.toBeInTheDocument();
      expect(
        await screen.findByText(
          "Removed The Bee Sting from Winter reading 2026. There is no undo.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByText("6 on this shelf")).toBeInTheDocument();
    });

    it("[AC-033] leaves the book unchanged on the shelf when deletion is cancelled at the prompt", async () => {
      render(<Page />);
      await waitForReady();

      fireEvent.click(screen.getByRole("button", { name: "Delete The Bee Sting" }));
      expect(await screen.findByText("Delete this book?")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Keep the book" }));

      expect(screen.queryByText("Delete this book?")).not.toBeInTheDocument();
      expect(deleteMock).not.toHaveBeenCalled();
      expect(screen.getByText("The Bee Sting")).toBeInTheDocument();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });

    it("[AC-034] offers no undo or trash option once a book has been deleted", async () => {
      deleteMock.mockResolvedValue({ data: {}, error: undefined, response: { status: 200 } });

      render(<Page />);
      await waitForReady();

      fireEvent.click(screen.getByRole("button", { name: "Delete The Bee Sting" }));
      fireEvent.click(screen.getByRole("button", { name: "Delete book" }));

      await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("/books/bk_7741"));
      expect(
        await screen.findByText(
          "Removed The Bee Sting from Winter reading 2026. There is no undo.",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /undo/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /trash/i })).not.toBeInTheDocument();
      expect(screen.queryByText(/restore/i)).not.toBeInTheDocument();
    });

    it("[AC-032] shows an error and leaves the book on the shelf when the delete call fails", async () => {
      deleteMock.mockResolvedValue({
        data: undefined,
        error: { error: "not found" },
        response: { status: 404 },
      });

      render(<Page />);
      await waitForReady();

      fireEvent.click(screen.getByRole("button", { name: "Delete The Bee Sting" }));
      fireEvent.click(screen.getByRole("button", { name: "Delete book" }));

      await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("/books/bk_7741"));
      expect(
        await screen.findByText("Something went wrong deleting The Bee Sting. Try again."),
      ).toBeInTheDocument();
      expect(screen.getByText("The Bee Sting")).toBeInTheDocument();
      expect(screen.getByText("7 on this shelf")).toBeInTheDocument();
    });
  });
});
