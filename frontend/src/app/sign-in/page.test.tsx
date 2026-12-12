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

const setSessionTokenMock = vi.fn();
vi.mock("@/lib/api", () => ({
  setSessionToken: (...args: unknown[]) => setSessionTokenMock(...args),
}));

function submitButton() {
  const buttons = screen.getAllByRole("button", { name: "Create account" });
  return buttons[buttons.length - 1];
}

function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(submitButton());
}

describe("Sign in / Create account - registration", () => {
  beforeEach(() => {
    postMock.mockReset();
    setSessionTokenMock.mockReset();
    push.mockReset();
  });

  it("[AC-001] creates the account, signs the visitor in and routes to shelves on a valid submission", async () => {
    postMock.mockResolvedValue({
      data: {
        token: crypto.randomUUID(),
        user: { id: crypto.randomUUID(), email: "rosa@fastmail.com" },
      },
      error: undefined,
      response: { status: 201 },
    });

    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fillAndSubmit("rosa@fastmail.com", "a-strong-password");

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith("/auth/register", {
        body: { email: "rosa@fastmail.com", password: "a-strong-password" },
      }),
    );
    await waitFor(() => expect(setSessionTokenMock).toHaveBeenCalled());
    expect(await screen.findByText("Account created")).toBeInTheDocument();
  });

  it("[AC-002] shows the already-registered-email message and does not sign the visitor in", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { error: "email already in use" },
      response: { status: 409 },
    });

    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fillAndSubmit("marta.oyelaran@fastmail.com", "a-strong-password");

    expect(await screen.findByText("email already in use")).toBeInTheDocument();
    expect(setSessionTokenMock).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("[AC-003] rejects a malformed email with a validation message and does not call the API", async () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "not-an-email" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "a-strong-password" } });
    fireEvent.click(submitButton());

    expect(
      await screen.findByText("That address needs an @ and a domain, like rosa@fastmail.com."),
    ).toBeInTheDocument();
    expect(postMock).not.toHaveBeenCalled();
  });

  it("[AC-003] rejects an empty password with a validation message and does not call the API", async () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "rosa@fastmail.com" },
    });
    fireEvent.click(submitButton());

    expect(await screen.findByText("Choose a password for your shelves.")).toBeInTheDocument();
    expect(postMock).not.toHaveBeenCalled();
  });
});

function signInSubmitButton() {
  const buttons = screen.getAllByRole("button", { name: "Sign in" });
  return buttons[buttons.length - 1];
}

function fillAndSubmitSignIn(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(signInSubmitButton());
}

describe("Sign in / Create account - sign in", () => {
  beforeEach(() => {
    postMock.mockReset();
    setSessionTokenMock.mockReset();
    push.mockReset();
  });

  it("[AC-004] signs the visitor in and routes to shelves on a correct email and password", async () => {
    const token = crypto.randomUUID();
    postMock.mockResolvedValue({
      data: { token, user: { id: crypto.randomUUID(), email: "rosa@fastmail.com" } },
      error: undefined,
      response: { status: 200 },
    });

    render(<Page />);
    fillAndSubmitSignIn("rosa@fastmail.com", "a-strong-password");

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith("/auth/login", {
        body: { email: "rosa@fastmail.com", password: "a-strong-password" },
      }),
    );
    await waitFor(() => expect(setSessionTokenMock).toHaveBeenCalledWith(token));
    expect(await screen.findByText("Signed in")).toBeInTheDocument();
  });

  it("[AC-005] rejects a wrong email/password pair with the generic invalid-credentials message", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { error: "invalid email or password" },
      response: { status: 401 },
    });

    render(<Page />);
    fillAndSubmitSignIn("rosa@fastmail.com", "a-wrong-password");

    expect(await screen.findByText("invalid email or password")).toBeInTheDocument();
    expect(setSessionTokenMock).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});

describe("Sign in / Create account - no password reset", () => {
  it("[AC-011] offers no 'forgot password' or recovery-email link on the sign-in page", () => {
    render(<Page />);

    expect(screen.queryByText("Forgot password?")).not.toBeInTheDocument();
    expect(screen.queryByText(/forgot password/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /reset|recover/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /reset|recover/i })).not.toBeInTheDocument();
  });
});
