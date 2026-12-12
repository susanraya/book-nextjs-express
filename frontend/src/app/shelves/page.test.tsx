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
  api: { POST: (...args: unknown[]) => postMock(...args) },
}));

const clearSessionTokenMock = vi.fn();
vi.mock("@/lib/api", () => ({
  clearSessionToken: (...args: unknown[]) => clearSessionTokenMock(...args),
}));

function signOutButton() {
  return screen.getByRole("button", { name: "Sign out" });
}

describe("My shelves - sign out", () => {
  beforeEach(() => {
    postMock.mockReset();
    clearSessionTokenMock.mockReset();
    push.mockReset();
  });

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
