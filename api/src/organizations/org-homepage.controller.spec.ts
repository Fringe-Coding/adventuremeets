import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { UserProfile } from "../users/dto/user-profile.dto";
import { OrgHomepageController } from "./org-homepage.controller";
import { OrgHomepageService } from "./org-homepage.service";

describe("OrgHomepageController", () => {
  const service = {
    findBySlug: jest.fn(),
    findByOrganizationId: jest.fn(),
    upsert: jest.fn(),
    upload: jest.fn(),
  } as unknown as OrgHomepageService;
  const authService = { hasRole: jest.fn() } as unknown as AuthService;
  const controller = new OrgHomepageController(service, authService);
  const user = {
    id: "user-1",
    email: "admin@example.com",
    organizations: { "org-1": "admin" },
    pendingInvites: [],
  } as UserProfile;

  beforeEach(() => jest.clearAllMocks());

  it("reads the homepage without a user", async () => {
    const homepage = { slug: "club", content: "<h1>Club</h1>" };
    (service.findBySlug as jest.Mock).mockResolvedValue(homepage);

    await expect(controller.findBySlug("club")).resolves.toBe(homepage.content);
  });

  it("only lets an organisation admin read the current homepage slug", async () => {
    await expect(
      controller.findByOrganizationId("org-1"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    (authService.hasRole as jest.Mock).mockReturnValue(false);
    await expect(
      controller.findByOrganizationId("org-1", user),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(service.findByOrganizationId).not.toHaveBeenCalled();

    (authService.hasRole as jest.Mock).mockReturnValue(true);
    (service.findByOrganizationId as jest.Mock).mockResolvedValue({
      id: "homepage-1",
      organizationId: "org-1",
      slug: "club",
    });
    await expect(
      controller.findByOrganizationId("org-1", user),
    ).resolves.toEqual({
      homepage: { id: "homepage-1", organizationId: "org-1", slug: "club" },
    });
  });

  it("requires an organisation admin to save the homepage", async () => {
    const dto = { slug: "club", content: "<h1>Club</h1>" };
    await expect(controller.upsert("org-1", dto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    (authService.hasRole as jest.Mock).mockReturnValue(false);
    await expect(controller.upsert("org-1", dto, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(service.upsert).not.toHaveBeenCalled();

    (authService.hasRole as jest.Mock).mockReturnValue(true);
    (service.upsert as jest.Mock).mockResolvedValue(dto);
    await expect(controller.upsert("org-1", dto, user)).resolves.toEqual({
      homepage: dto,
    });
    expect(service.upsert).toHaveBeenCalledWith("org-1", dto);
  });

  it("requires an organisation admin to upload an HTML file", async () => {
    const file = {
      originalname: "homepage.html",
      buffer: Buffer.from("<h1>Club</h1>"),
    };
    const dto = { slug: "club" };

    await expect(controller.upload("org-1", dto, file)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    (authService.hasRole as jest.Mock).mockReturnValue(false);
    await expect(
      controller.upload("org-1", dto, file, user),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(service.upload).not.toHaveBeenCalled();

    (authService.hasRole as jest.Mock).mockReturnValue(true);
    (service.upload as jest.Mock).mockResolvedValue({
      id: "homepage-1",
      organizationId: "org-1",
      slug: "club",
      content: "<h1>Club</h1>",
    });
    await expect(controller.upload("org-1", dto, file, user)).resolves.toEqual({
      homepage: { id: "homepage-1", organizationId: "org-1", slug: "club" },
    });
    expect(service.upload).toHaveBeenCalledWith("org-1", "club", file);
  });
});
