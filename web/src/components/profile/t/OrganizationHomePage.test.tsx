import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { OrganizationHomePage } from "../OrganizationHomePage";

const state = vi.hoisted(() => ({
  data: null as { id: string; organizationId: string; slug: string } | null,
  uploadHomepage: vi.fn(),
}));

vi.mock("../../../context/organizationContext", () => ({
  useCurrentOrganization: () => ({ currentOrganizationId: "org-1" }),
}));

vi.mock("../../../hooks/useOrganizationHomepage", () => ({
  useOrganizationHomepage: () => ({
    data: state.data,
    isLoading: false,
    error: null,
    uploadHomepage: state.uploadHomepage,
    isUploading: false,
    uploadError: null,
  }),
}));

describe("OrganizationHomePage", () => {
  beforeEach(() => {
    state.data = null;
    state.uploadHomepage.mockReset();
    state.uploadHomepage.mockResolvedValue({ slug: "hike4fun" });
  });

  it("prefills the saved slug and links to the public page", () => {
    state.data = { id: "homepage-1", organizationId: "org-1", slug: "club" };
    render(<OrganizationHomePage />);

    expect(screen.getByRole("textbox", { name: "Page address" })).toHaveValue(
      "club",
    );
    expect(screen.getByRole("link", { name: "/club" })).toHaveAttribute(
      "href",
      "/club",
    );
  });

  it("uploads the selected HTML file and slug", async () => {
    const { container } = render(<OrganizationHomePage />);
    const file = new File(["<!doctype html><h1>Club</h1>"], "club.html", {
      type: "text/html",
    });

    fireEvent.change(screen.getByRole("textbox", { name: "Page address" }), {
      target: { value: "hike4fun" },
    });
    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Upload home page" }));

    await waitFor(() =>
      expect(state.uploadHomepage).toHaveBeenCalledWith({
        slug: "hike4fun",
        file,
      }),
    );
    expect(await screen.findByText("Home page uploaded.")).toBeInTheDocument();
  });

  it("rejects an oversized or non-HTML file before upload", () => {
    const { container } = render(<OrganizationHomePage />);
    const input = container.querySelector('input[type="file"]')!;

    fireEvent.change(input, {
      target: { files: [new File(["text"], "notes.txt")] },
    });
    expect(
      screen.getByText("Choose an .html or .htm file."),
    ).toBeInTheDocument();

    fireEvent.change(input, {
      target: {
        files: [new File(["x".repeat(2 * 1024 * 1024 + 1)], "large.html")],
      },
    });
    expect(
      screen.getByText("The HTML file must be between 1 byte and 2 MB."),
    ).toBeInTheDocument();
    expect(state.uploadHomepage).not.toHaveBeenCalled();
  });
});
