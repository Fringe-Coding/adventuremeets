import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import OrgHomepagePage from "../OrgHomepagePage";

const query = vi.hoisted(() => ({
  data: undefined as any,
  isLoading: false,
  isError: false,
  error: null as { status?: number } | null,
}));

vi.mock("../../hooks/useOrgHomepageQuery", () => ({
  useOrgHomepageQuery: () => query,
}));

function renderPage(slug: string) {
  render(
    <MemoryRouter initialEntries={[`/${slug}`]}>
      <Routes>
        <Route path="/:slug" element={<OrgHomepagePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("OrgHomepagePage", () => {
  beforeEach(() => {
    query.data = undefined;
    query.isLoading = false;
    query.isError = false;
    query.error = null;
  });

  it("displays the saved HTML in an isolated frame", () => {
    query.data = {
      slug: "club",
      content: "<h1>Club home</h1><script>alert(1)</script>",
    };
    renderPage("club");

    const frame = screen.getByTitle("club homepage");
    expect(frame).toHaveAttribute("srcdoc", query.data.content);
    expect(frame).toHaveAttribute(
      "sandbox",
      "allow-top-navigation-by-user-activation",
    );
    expect(screen.queryByText("Club home")).not.toBeInTheDocument();
  });

  it("shows a not found state when the slug has no homepage", () => {
    query.isError = true;
    query.error = { status: 404 };
    renderPage("missing");
    expect(screen.getByText("Page not found")).toBeInTheDocument();
  });

  it("shows a loading error without calling it a missing page", () => {
    query.isError = true;
    query.error = { status: 500 };
    renderPage("club");
    expect(screen.getByText("Could not load homepage")).toBeInTheDocument();
  });
});
