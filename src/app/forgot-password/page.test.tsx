import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API_URL, server } from "@/test/server";
import ForgotPasswordPage from "./page";

describe("ForgotPasswordPage", () => {
  it("asks the API for a reset link and confirms without revealing the account", async () => {
    let sent: unknown;
    server.use(
      http.post(`${API_URL}/auth/forgot-password`, async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    render(<ForgotPasswordPage />);
    await userEvent.type(screen.getByLabelText(/work email/i), "nurse@example.test");
    await userEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    expect(await screen.findByText(/if an account exists/i)).toBeInTheDocument();
    expect(screen.getByText(/15 minutes/i)).toBeInTheDocument();
    expect(sent).toEqual({ email: "nurse@example.test" });
  });

  it("shows an error when the request fails", async () => {
    server.use(
      http.post(`${API_URL}/auth/forgot-password`, () =>
        HttpResponse.json({ message: "Server error", statusCode: 500 }, { status: 500 }),
      ),
    );

    render(<ForgotPasswordPage />);
    await userEvent.type(screen.getByLabelText(/work email/i), "nurse@example.test");
    await userEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn.t send/i);
    expect(screen.queryByText(/if an account exists/i)).not.toBeInTheDocument();
  });
});
