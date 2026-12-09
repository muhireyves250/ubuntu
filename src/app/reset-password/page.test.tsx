import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { API_URL, server } from "@/test/server";

let token: string | null = "reset-token";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => ({ get: () => token }),
}));

import ResetPasswordPage from "./page";

async function fillAndSubmit(password = "NewPassword1") {
  await userEvent.type(screen.getByPlaceholderText("Enter new password"), password);
  await userEvent.type(screen.getByPlaceholderText("Re-enter new password"), password);
  await userEvent.click(screen.getByRole("button", { name: /reset password/i }));
}

describe("ResetPasswordPage", () => {
  it("sends the token and new password to the API", async () => {
    token = "reset-token";
    let sent: unknown;
    server.use(
      http.post(`${API_URL}/auth/reset-password`, async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    render(<ResetPasswordPage />);
    await fillAndSubmit();

    expect(await screen.findByText(/password reset successfully/i)).toBeInTheDocument();
    expect(sent).toEqual({ token: "reset-token", newPassword: "NewPassword1" });
  });

  it("says the link has expired when the API refuses the token", async () => {
    token = "old-token";
    server.use(
      http.post(`${API_URL}/auth/reset-password`, () =>
        HttpResponse.json({ message: "Reset token is invalid or expired", statusCode: 400 }, { status: 400 }),
      ),
    );

    render(<ResetPasswordPage />);
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(/invalid or has expired/i);
    expect(screen.queryByText(/password reset successfully/i)).not.toBeInTheDocument();
  });

  it("does not submit a password shorter than 8 characters", async () => {
    token = "reset-token";
    const called = vi.fn();
    server.use(
      http.post(`${API_URL}/auth/reset-password`, () => {
        called();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    render(<ResetPasswordPage />);
    await fillAndSubmit("short1");

    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(called).not.toHaveBeenCalled();
  });
});
