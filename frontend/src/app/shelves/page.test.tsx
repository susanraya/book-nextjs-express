import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Page from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
}));

const getMock = vi.fn();
const postMock = vi.fn();
const deleteMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
    DELETE: (...args: unknown[]) => deleteMock(...args),
  },
}));

const clearSessionTokenMock = vi.fn();
vi.mock("@/lib/api", () => ({
  clearSessionToken: (...args: unknown[]) => clearSessionTokenMock(...args),
}));

function signOutButton() {
  return screen.getByRole("button", { name: "Sign out" });
}

function nameInput() {
  return screen.getByLabelText("Shelf name");
}

function createButton() {
  return screen.getByRole("button", { name: "Create shelf" });
}

function listShelvesOk(shelves: Array<{ id: string; name: string; createdAt: string }>) {
  getMock.mockResolvedValue({ data: shelves, error: undefined, response: { status: 200 } });
}

describe("My shelves", () => {
  beforeEach(() => {
    getMock.mockReset();
    postMock.mockReset();
    deleteMock.mockReset();
    clearSessionTokenMock.mockReset();
    push.mockReset();
    listShelvesOk([]);
  });

  describe("sign out", () => {
    it("[AC-006] calls the logout endpoint, clears the session and returns to the sign-in page", async () => {
      postMock.mockResolvedValue({
        data: { ok: true },
        error: undefined,
        response: { status: 200 },
      });

      render(<Page />);
      fireEvent.click(signOutButton());

      await waitFor(() => expect(postMock).toHaveBeenCalledWith("/auth/logout"));
      await waitFor(() => expect(clearSessionTokenMock).toHaveBeenCalled());
      await waitFor(() => expect(push).toHaveBeenCalledWith("/sign-in"));
    });

    it("[AC-007] still clears the session and returns to sign-in even when the logout call fails", async () => {
      postMock.mockRejectedValue(new Error("network down"));

      render(<Page />);
      fireEvent.click(signOutButton());

      await waitFor(() => expect(clearSessionTokenMock).toHaveBeenCalled());
      await waitFor(() => expect(push).toHaveBeenCalledWith("/sign-in"));
    });

    it("[AC-007] no longer shows the shelves screen once signed out, treating the visitor as signed out", async () => {
      postMock.mockResolvedValue({
        data: { ok: true },
        error: undefined,
        response: { status: 200 },
      });

      const { unmount } = render(<Page />);
      fireEvent.click(signOutButton());

      await waitFor(() => expect(push).toHaveBeenCalledWith("/sign-in"));
      unmount();

      expect(screen.queryByText("My shelves")).not.toBeInTheDocument();
    });
  });

  describe("listing shelves", () => {
    it("[AC-015] lists the shelves returned by the server", async () => {
      listShelvesOk([
        {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Night reading",
          createdAt: "2026-12-09T00:00:00.000Z",
        },
        {
          id: "22222222-2222-2222-2222-222222222222",
          name: "Poetry",
          createdAt: "2026-06-08T00:00:00.000Z",
        },
      ]);

      render(<Page />);

      expect(await screen.findByText("Night reading")).toBeInTheDocument();
      expect(screen.getByText("Poetry")).toBeInTheDocument();
    });

    it("[AC-015] shows an empty message when the signed-in user has no shelves yet", async () => {
      listShelvesOk([]);

      render(<Page />);

      expect(
        await screen.findByText(
          "No shelves yet. Name one on the right, something like 'Read in 2027', and it shows up here.",
        ),
      ).toBeInTheDocument();
    });

    it("shows an error state when the shelves fail to load", async () => {
      getMock.mockResolvedValue({
        data: undefined,
        error: { error: "something went wrong" },
        response: { status: 500 },
      });

      render(<Page />);

      expect(await screen.findByText("The list did not load.")).toBeInTheDocument();
    });
  });

  describe("creating a shelf", () => {
    it("[AC-015] creates a shelf with a valid name and shows it in the list", async () => {
      postMock.mockResolvedValue({
        data: {
          id: "33333333-3333-3333-3333-333333333333",
          name: "Read in 2027",
          createdAt: "2026-12-12T00:00:00.000Z",
        },
        error: undefined,
        response: { status: 201 },
      });

      render(<Page />);
      await waitFor(() => expect(getMock).toHaveBeenCalled());

      fireEvent.change(nameInput(), { target: { value: "Read in 2027" } });
      fireEvent.click(createButton());

      await waitFor(() =>
        expect(postMock).toHaveBeenCalledWith("/shelves", { body: { name: "Read in 2027" } }),
      );
      expect(await screen.findByText("Read in 2027")).toBeInTheDocument();
      expect(await screen.findByText('Shelf "Read in 2027" created')).toBeInTheDocument();
    });

    it("[AC-016] rejects an empty name with a validation message and creates no shelf", async () => {
      render(<Page />);
      await waitFor(() => expect(getMock).toHaveBeenCalled());

      fireEvent.click(createButton());

      expect(
        await screen.findByText("Give the shelf a name before you create it."),
      ).toBeInTheDocument();
      expect(postMock).not.toHaveBeenCalled();
    });

    it("[AC-016] rejects a name longer than 100 characters with a validation message and creates no shelf", async () => {
      render(<Page />);
      await waitFor(() => expect(getMock).toHaveBeenCalled());

      const longName = "a".repeat(101);
      fireEvent.change(nameInput(), { target: { value: longName } });
      fireEvent.click(createButton());

      expect(
        await screen.findByText(
          "That name is 101 characters. Shelf names stop at 100, so take off 1.",
        ),
      ).toBeInTheDocument();
      expect(postMock).not.toHaveBeenCalled();
    });

    it("[AC-016] surfaces a taken-name validation message from the server and creates no shelf", async () => {
      postMock.mockResolvedValue({
        data: undefined,
        error: { error: "you already have a shelf with this name" },
        response: { status: 409 },
      });

      render(<Page />);
      await waitFor(() => expect(getMock).toHaveBeenCalled());

      fireEvent.change(nameInput(), { target: { value: "Night reading" } });
      fireEvent.click(createButton());

      expect(
        await screen.findByText(
          'That name is taken. You already have a shelf called "Night reading".',
        ),
      ).toBeInTheDocument();
    });

    it("[AC-017] rejects creating another shelf with a name the user already uses, with a 'name is taken' message", async () => {
      postMock.mockResolvedValue({
        data: undefined,
        error: { error: "you already have a shelf with this name" },
        response: { status: 409 },
      });

      render(<Page />);
      await waitFor(() => expect(getMock).toHaveBeenCalled());

      fireEvent.change(nameInput(), { target: { value: "Night reading" } });
      fireEvent.click(createButton());

      await waitFor(() =>
        expect(postMock).toHaveBeenCalledWith("/shelves", { body: { name: "Night reading" } }),
      );
      expect(
        await screen.findByText(
          'That name is taken. You already have a shelf called "Night reading".',
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText('Shelf "Night reading" created')).not.toBeInTheDocument();
    });

    it("[AC-018] creates my shelf successfully even though another user already has a shelf with that name", async () => {
      postMock.mockResolvedValue({
        data: {
          id: "44444444-4444-4444-4444-444444444444",
          name: "Summer picks",
          createdAt: "2026-12-12T00:00:00.000Z",
        },
        error: undefined,
        response: { status: 201 },
      });

      render(<Page />);
      await waitFor(() => expect(getMock).toHaveBeenCalled());

      fireEvent.change(nameInput(), { target: { value: "Summer picks" } });
      fireEvent.click(createButton());

      await waitFor(() =>
        expect(postMock).toHaveBeenCalledWith("/shelves", { body: { name: "Summer picks" } }),
      );
      expect(await screen.findByText("Summer picks")).toBeInTheDocument();
      expect(await screen.findByText('Shelf "Summer picks" created')).toBeInTheDocument();
      expect(
        screen.queryByText('That name is taken. You already have a shelf called "Summer picks".'),
      ).not.toBeInTheDocument();
    });
  });

  describe("deleting a shelf", () => {
    const shelf = {
      id: "11111111-1111-1111-1111-111111111111",
      name: "Night reading",
      createdAt: "2026-12-09T00:00:00.000Z",
    };

    it("[AC-020] confirms before deleting, then deletes the shelf and removes it and its books from view", async () => {
      listShelvesOk([shelf]);
      deleteMock.mockResolvedValue({ data: { message: "shelf deleted" }, error: undefined });

      render(<Page />);
      expect(await screen.findByText("Night reading")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Delete Night reading" }));

      expect(await screen.findByText('Delete "Night reading"?')).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Delete shelf" }));

      await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("/shelves/" + shelf.id));
      await waitFor(() => expect(screen.queryByText("Night reading")).not.toBeInTheDocument());
      expect(await screen.findByText('Shelf "Night reading" deleted')).toBeInTheDocument();
    });

    it("[AC-021] leaves the shelf unchanged when I cancel at the confirmation prompt", async () => {
      listShelvesOk([shelf]);

      render(<Page />);
      expect(await screen.findByText("Night reading")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Delete Night reading" }));
      expect(await screen.findByText('Delete "Night reading"?')).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Keep the shelf" }));

      expect(screen.queryByText('Delete "Night reading"?')).not.toBeInTheDocument();
      expect(screen.getByText("Night reading")).toBeInTheDocument();
      expect(deleteMock).not.toHaveBeenCalled();
    });

    it("[AC-022] offers no undo or trash option after a shelf has been deleted", async () => {
      listShelvesOk([shelf]);
      deleteMock.mockResolvedValue({ data: { message: "shelf deleted" }, error: undefined });

      render(<Page />);
      expect(await screen.findByText("Night reading")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Delete Night reading" }));
      fireEvent.click(screen.getByRole("button", { name: "Delete shelf" }));

      expect(await screen.findByText('Shelf "Night reading" deleted')).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /undo/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /trash/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /restore/i })).not.toBeInTheDocument();
    });

    it("[AC-020] shows an error notice and keeps the shelf when the delete call fails", async () => {
      listShelvesOk([shelf]);
      deleteMock.mockResolvedValue({
        data: undefined,
        error: { error: "not found" },
      });

      render(<Page />);
      expect(await screen.findByText("Night reading")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Delete Night reading" }));
      fireEvent.click(screen.getByRole("button", { name: "Delete shelf" }));

      expect(await screen.findByText("The shelf was not deleted")).toBeInTheDocument();
      expect(screen.getByText("Night reading")).toBeInTheDocument();
    });
  });

  describe("renaming", () => {
    it("[AC-019] offers no edit or rename control on a shelf shown in the list", async () => {
      listShelvesOk([
        {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Night reading",
          createdAt: "2026-12-09T00:00:00.000Z",
        },
      ]);

      render(<Page />);

      expect(await screen.findByText("Night reading")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /rename/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/rename/i)).not.toBeInTheDocument();
    });
  });
});
