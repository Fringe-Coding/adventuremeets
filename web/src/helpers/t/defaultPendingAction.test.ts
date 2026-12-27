import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultPendingAction } from "../defaultPendingAction";
import MeetStatusEnum from "../../types/MeetStatusEnum";
import { MeetActionsEnum } from "../../types/MeetActionsEnum";

const meet = {
  startTime: new Date(2026, 4, 1, 9),
  endTime: new Date(2026, 4, 1, 17),
  checkinCompleted: false,
};
const canManageMeet = { canManageMeet: true };

describe("defaultPendingAction", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("defaults closed meets before meet day to attendees", () => {
    vi.setSystemTime(new Date(2026, 3, 30, 12));

    expect(
      defaultPendingAction(MeetStatusEnum.Closed, true, meet, canManageMeet),
    ).toBe(MeetActionsEnum.Attendees);
  });

  it("defaults to check-in for the organiser on meet day", () => {
    vi.setSystemTime(new Date(2026, 4, 1, 8));

    expect(
      defaultPendingAction(MeetStatusEnum.Closed, true, meet, canManageMeet),
    ).toBe(MeetActionsEnum.Checkin);
  });

  it("keeps check-in as the organiser default after end time until completed", () => {
    vi.setSystemTime(new Date(2026, 4, 2, 8));

    expect(
      defaultPendingAction(MeetStatusEnum.Closed, true, meet, canManageMeet),
    ).toBe(MeetActionsEnum.Checkin);
  });

  it("defaults to attendees for another manager before check-in is complete", () => {
    vi.setSystemTime(new Date(2026, 4, 1, 8));

    expect(
      defaultPendingAction(MeetStatusEnum.Closed, false, meet, canManageMeet),
    ).toBe(MeetActionsEnum.Attendees);
  });

  it("opens details when check-in is completed", () => {
    vi.setSystemTime(new Date(2026, 4, 1, 12));

    expect(
      defaultPendingAction(
        MeetStatusEnum.Closed,
        true,
        { ...meet, checkinCompleted: true },
        canManageMeet,
      ),
    ).toBe(MeetActionsEnum.Details);
    expect(
      defaultPendingAction(
        MeetStatusEnum.Closed,
        false,
        { ...meet, checkinCompleted: true },
        canManageMeet,
      ),
    ).toBe(MeetActionsEnum.Details);
  });

  it("opens details for a closed meet the user cannot manage", () => {
    vi.setSystemTime(new Date(2026, 4, 1, 8));

    expect(
      defaultPendingAction(MeetStatusEnum.Closed, false, meet, {
        canManageMeet: false,
      }),
    ).toBe(MeetActionsEnum.Details);
  });

  it("defaults completed meets to details", () => {
    expect(
      defaultPendingAction(MeetStatusEnum.Completed, true, meet, canManageMeet),
    ).toBe(MeetActionsEnum.Details);
  });

  it("defaults draft meets to edit for admins who can manage the meet", () => {
    expect(
      defaultPendingAction(MeetStatusEnum.Draft, false, meet, canManageMeet),
    ).toBe(MeetActionsEnum.Edit);
  });

  it("defaults open meets to attendees for admins who can manage the meet", () => {
    expect(
      defaultPendingAction(MeetStatusEnum.Open, false, meet, canManageMeet),
    ).toBe(MeetActionsEnum.Attendees);
  });
});
