import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { useAuthGuard } from "./auth-guard";

const getMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: { GET: (...args: unknown[]) => getMock(...args) },
}));

const getSessionTokenMock = vi.fn();
const clearSessionTokenMock = vi.fn();
vi.mock("@/lib/api", () => ({
  getSessionToken: (...args: unknown[]) => getSessionTokenMock(...args),
  clearSessionToken: (...args: unknown[]) => clearSessionTokenMock(...args),
}));

describe("useAuthGuard", () => {
  beforeEach(() => {
    getMock.mockReset();
    getSessionTokenMock.mockReset();
    clearSessionTokenMock.mockReset();
  });

  it("[AC-008] reports signed-out with no API call when there is no stored session token", async () => {
    getSessionTokenMock.mockReturnValue(null);

    const { result } = renderHook(() => useAuthGuard("/shelves"));

    await waitFor(() => expect(result.current.status).toBe("signed-out"));
    expect(getMock).not.toHaveBeenCalled();
  });

  it("[AC-008] starts checking, then reports authenticated when /me confirms the session", async () => {
    getSessionTokenMock.mockReturnValue(crypto.randomUUID());
    getMock.mockResolvedValue({ data: { email: "susan.raya@quorq.ai" }, error: undefined });

    const { result } = renderHook(() => useAuthGuard("/shelves"));

    expect(result.current.status).toBe("checking");
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(getMock).toHaveBeenCalledWith("/me");
    expect(clearSessionTokenMock).not.toHaveBeenCalled();
  });

  it("[AC-008] reports signed-out and clears the session when /me rejects it (expired session)", async () => {
    getSessionTokenMock.mockReturnValue(crypto.randomUUID());
    getMock.mockResolvedValue({ data: undefined, error: { error: "sign in required" } });

    const { result } = renderHook(() => useAuthGuard("/shelf-detail"));

    await waitFor(() => expect(result.current.status).toBe("signed-out"));
    expect(clearSessionTokenMock).toHaveBeenCalled();
  });

  it("[AC-008] reports signed-out and clears the session when /me throws (network failure)", async () => {
    getSessionTokenMock.mockReturnValue(crypto.randomUUID());
    getMock.mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() => useAuthGuard("/shelf-detail"));

    await waitFor(() => expect(result.current.status).toBe("signed-out"));
    expect(clearSessionTokenMock).toHaveBeenCalled();
  });

  it("[AC-008] re-checks the session when the route changes", async () => {
    getSessionTokenMock.mockReturnValue(crypto.randomUUID());
    getMock.mockResolvedValue({ data: { email: "susan.raya@quorq.ai" }, error: undefined });

    const { result, rerender } = renderHook(({ route }) => useAuthGuard(route), {
      initialProps: { route: "/shelves" },
    });

    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(getMock).toHaveBeenCalledTimes(1);

    rerender({ route: "/shelf-detail" });

    await waitFor(() => expect(getMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
  });
});
