import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AttendeeStatusActions } from "../AttendeeStatusActions";
import AttendeeStatusEnum from "../../../types/AttendeeStatusEnum";
import type Meet from "../../../types/MeetModel";

vi.mock("../ContactOrganizerDialog", () => ({
  ContactOrganizerDialog: () => null,
}));
vi.mock("../WithdrawApplicationDialog", () => ({
  WithdrawApplicationDialog: () => null,
}));
vi.mock("../VerifyAttendeeEmailDialog", () => ({
  VerifyAttendeeEmailDialog: () => null,
}));
vi.mock("../../../hooks/useCreateAttendeeStitchPaymentLink", () => ({
  useCreateAttendeeStitchPaymentLink: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

const meet = { id: "meet-1", autoPlacement: false, costCents: 0 } as Meet;

function renderActions(
  amountDueCents: number,
  amountPaidCents: number,
  costCents = 0,
  attendeeStatus = AttendeeStatusEnum.Confirmed,
) {
  render(
    <MemoryRouter>
      <AttendeeStatusActions
        meet={{ ...meet, costCents }}
        meetCode="share-1"
        attendeeId="attendee-1"
        attendeeStatus={attendeeStatus}
        amountDueCents={amountDueCents}
        amountPaidCents={amountPaidCents}
      />
    </MemoryRouter>,
  );
}

describe("AttendeeStatusActions payment status", () => {
  it("shows full payment in the confirmed status without a second label", () => {
    renderActions(10000, 10000);

    expect(
      within(screen.getByRole("alert")).getByText("Confirmed - Paid"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Paid", { exact: true })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "PAY NOW" }),
    ).not.toBeInTheDocument();
  });

  it("keeps a free meet simply confirmed", () => {
    renderActions(0, 0);

    expect(
      within(screen.getByRole("alert")).getByText("Confirmed"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Paid", { exact: true })).not.toBeInTheDocument();
  });

  it("shows a confirmed attendee as paid when a paid meet has no amount due", () => {
    renderActions(0, 0, 10000);

    expect(
      within(screen.getByRole("alert")).getByText("Confirmed - Paid"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "PAY NOW" }),
    ).not.toBeInTheDocument();
  });

  it("does not show paid before an attendee is accepted and the amount due is set", () => {
    renderActions(0, 0, 10000, AttendeeStatusEnum.Pending);

    expect(
      within(screen.getByRole("alert")).getByText("Pending"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Confirmed - Paid")).not.toBeInTheDocument();
  });

  it("keeps PAY NOW inside the status box while payment is outstanding", () => {
    renderActions(10000, 5000);

    const status = screen.getByRole("alert");
    expect(
      within(status).getByText("Confirmed - Payment required"),
    ).toBeInTheDocument();
    expect(
      within(status).getByRole("button", { name: "PAY NOW" }),
    ).toBeInTheDocument();
  });
});
