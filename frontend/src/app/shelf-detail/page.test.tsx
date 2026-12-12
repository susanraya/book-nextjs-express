import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Page from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
}));

describe("Shelf view", () => {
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
});
