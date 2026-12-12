import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthForm } from "./auth-form";

describe("AuthForm", () => {
  it("[AC-011] offers no 'forgot password' or recovery-email link on the sign-in mode", () => {
    render(<AuthForm />);

    expect(screen.queryByText("Forgot password?")).not.toBeInTheDocument();
    expect(screen.queryByText(/forgot/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/reset.*password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/recover/i)).not.toBeInTheDocument();
  });

  it("[AC-011] has no password-reset or recovery mode to switch into", () => {
    render(<AuthForm />);

    expect(screen.queryByRole("button", { name: /reset/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /reset your password/i })).not.toBeInTheDocument();
  });
});
