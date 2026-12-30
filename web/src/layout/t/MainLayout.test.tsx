import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import MainLayout from "../MainLayout";
import { ThemeModeProvider } from "../../context/ThemeModeContext";
import { NotistackProvider } from "../../components/NotistackProvider";
import { AuthContext } from "../../context/authContext";
import { OrganizationContext } from "../../context/organizationContext";

const setMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

vi.mock("../../hooks/useFetchOrganization", () => ({
  useFetchOrganization: () => ({
    data: {
      id: "org-1",
      name: "Adventure Meets",
      theme: null,
    },
    isLoading: false,
    error: null,
  }),
}));

vi.mock("../../components/auth/ChooseOrganizationModal", () => ({
  ChooseOrganizationModal: () => null,
}));

vi.mock("../../components/auth/PendingInvitePromptModal", () => ({
  PendingInvitePromptModal: () => null,
}));

vi.mock("../../components/admin/UploadMeetDialog", () => ({
  UploadMeetDialog: ({ open }: { open: boolean }) =>
    open ? <div role="dialog">Upload meet form</div> : null,
}));

describe("MainLayout", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const renderLayout = ({
    userOrganizations = { "org-1": "admin" },
    currentOrganizationRole = "admin",
    maintenanceMsg,
  }: {
    userOrganizations?: Record<string, string>;
    currentOrganizationRole?: string;
    maintenanceMsg?: string;
  } = {}) => {
    const queryClient = new QueryClient();

    return render(
      <ThemeModeProvider>
        <QueryClientProvider client={queryClient}>
          <NotistackProvider>
            <AuthContext.Provider
              value={{
                user: {
                  id: "user-1",
                  firstName: "Alice",
                  lastName: "Walker",
                  email: "alice@example.com",
                  organizations: userOrganizations,
                  pendingInvites: [],
                  maintenanceMsg,
                } as any,
                isLoading: false,
                isAuthenticated: true,
                meUpdatedAt: 0,
                refreshSession: vi.fn(),
                logout: vi.fn(),
              }}
            >
              <OrganizationContext.Provider
                value={{
                  organizationIds: ["org-1"],
                  currentOrganizationId: "org-1",
                  currentOrganizationName: "Adventure Meets",
                  currentOrganizationRole,
                  setCurrentOrganizationId: vi.fn(),
                }}
              >
                <MemoryRouter
                  future={{
                    v7_startTransition: true,
                    v7_relativeSplatPath: true,
                  }}
                >
                  <MainLayout />
                </MemoryRouter>
              </OrganizationContext.Provider>
            </AuthContext.Provider>
          </NotistackProvider>
        </QueryClientProvider>
      </ThemeModeProvider>,
    );
  };

  it("opens the organisation modal from the desktop account menu", () => {
    setMatchMedia(false);
    renderLayout();

    fireEvent.click(screen.getByLabelText("Open account menu"));
    fireEvent.click(screen.getByRole("menuitem", { name: "Organisation" }));

    expect(screen.getByTestId("organization-modal")).toBeInTheDocument();
  });

  it("opens Support below T&C's in the desktop account menu", async () => {
    vi.stubEnv("VITE_APP_VERSION", "0.8.18");
    setMatchMedia(false);
    renderLayout();

    fireEvent.click(screen.getByLabelText("Open account menu"));
    const support = screen.getByRole("menuitem", { name: "Support" });
    expect(
      screen.getByRole("menuitem", { name: "T&C's" }).nextElementSibling,
    ).toBe(support);
    fireEvent.click(support);

    const dialog = screen.getByRole("dialog", {
      name: "AdventureMeets Support",
    });
    expect(dialog).toHaveTextContent("Adventuremeets 0.8.18");
    expect(dialog).toHaveTextContent(
      "Please contact support@adventuremeets.com if you require assistance.",
    );
    expect(
      screen.getByRole("link", { name: "support@adventuremeets.com" }),
    ).toHaveAttribute("href", "mailto:support@adventuremeets.com");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "AdventureMeets Support" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("opens Support from mobile navigation", () => {
    setMatchMedia(true);
    renderLayout();

    fireEvent.click(screen.getByLabelText("Open navigation"));
    const support = screen.getByRole("button", { name: "Support" });
    expect(
      screen.getByRole("button", { name: "T&C's" }).nextElementSibling,
    ).toBe(support);
    fireEvent.click(support);

    expect(
      screen.getByRole("dialog", { name: "AdventureMeets Support" }),
    ).toBeInTheDocument();
  });

  it("shows and dismisses the maintenance notice", () => {
    setMatchMedia(false);
    renderLayout({ maintenanceMsg: "Maintenance starts at 8 PM." });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Maintenance starts at 8 PM.",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss maintenance notice" }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("opens the organisation drawer from the mobile account section", () => {
    setMatchMedia(true);
    renderLayout();

    fireEvent.click(screen.getByLabelText("Open navigation"));
    fireEvent.click(screen.getByRole("button", { name: "Organisation" }));

    expect(screen.getByTestId("organization-drawer")).toBeInTheDocument();
  });

  it("does not show the organisation menu item for non-admin users on desktop", () => {
    setMatchMedia(false);
    renderLayout({
      userOrganizations: { "org-1": "member" },
      currentOrganizationRole: "member",
    });

    fireEvent.click(screen.getByLabelText("Open account menu"));

    expect(
      screen.queryByRole("menuitem", { name: "Organisation" }),
    ).not.toBeInTheDocument();
  });

  it("hides Admin when the selected organisation has a member role", () => {
    setMatchMedia(false);
    renderLayout({
      userOrganizations: { "org-1": "member", "org-2": "admin" },
      currentOrganizationRole: "member",
    });

    expect(
      screen.queryByRole("button", { name: "Admin" }),
    ).not.toBeInTheDocument();
  });

  it("does not show the organisation menu item for non-admin users on mobile", () => {
    setMatchMedia(true);
    renderLayout({
      userOrganizations: { "org-1": "member" },
      currentOrganizationRole: "member",
    });

    fireEvent.click(screen.getByLabelText("Open navigation"));

    expect(
      screen.queryByRole("button", { name: "Organisation" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Admin" }),
    ).not.toBeInTheDocument();
  });

  it("opens Upload meet from the desktop Admin menu", () => {
    setMatchMedia(false);
    renderLayout();

    fireEvent.click(screen.getByText("Admin"));
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Upload meet report..." }),
    );

    expect(screen.getByRole("dialog", { name: "" })).toHaveTextContent(
      "Upload meet form",
    );
  });

  it("shows Templates under Admin for organisers", () => {
    setMatchMedia(false);
    renderLayout({
      userOrganizations: { "org-1": "organizer" },
      currentOrganizationRole: "organizer",
    });

    expect(
      screen.queryByRole("button", { name: "Templates" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    expect(screen.getByRole("menuitem", { name: "Templates" })).toBeEnabled();
    expect(
      screen.getByRole("menuitem", { name: "Upload meet report..." }),
    ).toBeEnabled();
    expect(
      screen.queryByRole("menuitem", { name: "Users" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Upload meet report..." }),
    );
    expect(screen.getByText("Upload meet form")).toBeInTheDocument();
  });

  it("shows Templates under Admin in mobile navigation for organisers", () => {
    setMatchMedia(true);
    renderLayout({
      userOrganizations: { "org-1": "organizer" },
      currentOrganizationRole: "organizer",
    });

    fireEvent.click(screen.getByLabelText("Open navigation"));
    expect(
      screen.queryByRole("button", { name: "Templates" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    expect(
      screen.getByRole("button", { name: "Templates" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Upload meet report..." }),
    ).toBeInTheDocument();
  });

  it("opens Upload meet from mobile navigation", () => {
    setMatchMedia(true);
    renderLayout();

    fireEvent.click(screen.getByLabelText("Open navigation"));
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Upload meet report..." }),
    );

    expect(screen.getByText("Upload meet form")).toBeInTheDocument();
  });
});
