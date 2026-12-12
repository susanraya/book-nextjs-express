import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Page from "./app/sign-in/page";
import RootLayout from "./app/layout";

// The page is a client component and may navigate. There is no App Router
// outside the app, so the two hooks it can reach are stubbed.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => pathnameMock(),
}));

const pushMock = vi.fn();
const pathnameMock = vi.fn(() => "/shelves");

const authGuardMock = vi.fn();
vi.mock("@/lib/auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => authGuardMock(...args),
}));

describe("Sign in / Create account", () => {
  it("renders without crashing", () => {
    const { container } = render(<Page />);
    expect(container.firstChild).not.toBeNull();
  });
});

describe("[AC-009] SPA session gate and redirect", () => {
  beforeEach(() => {
    pushMock.mockReset();
    pathnameMock.mockReset();
    pathnameMock.mockReturnValue("/shelves");
    authGuardMock.mockReset();
  });

  it("[AC-009] withholds protected content while the session check is in progress", () => {
    authGuardMock.mockReturnValue({ status: "checking" });

    render(
      <RootLayout>
        <div data-testid="protected-content">My collection</div>
      </RootLayout>,
    );

    expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("[AC-009] redirects an expired session to the sign-in screen instead of the collection", async () => {
    authGuardMock.mockReturnValue({ status: "signed-out" });

    render(
      <RootLayout>
        <div data-testid="protected-content">My collection</div>
      </RootLayout>,
    );

    expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument();
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/sign-in"));
  });

  it("[AC-009] reaches the collection when the session is confirmed valid", async () => {
    authGuardMock.mockReturnValue({ status: "authenticated" });

    render(
      <RootLayout>
        <div data-testid="protected-content">My collection</div>
      </RootLayout>,
    );

    await waitFor(() => expect(screen.getByTestId("protected-content")).toBeInTheDocument());
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("[AC-009] does not redirect away from the standalone sign-in route, even when signed out", () => {
    pathnameMock.mockReturnValue("/sign-in");
    authGuardMock.mockReturnValue({ status: "signed-out" });

    render(
      <RootLayout>
        <div data-testid="sign-in-content">Sign in</div>
      </RootLayout>,
    );

    expect(screen.getByTestId("sign-in-content")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
