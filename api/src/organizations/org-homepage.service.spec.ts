import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { OrgHomepageRepository } from "./org-homepage.repository";
import { OrgHomepageService } from "./org-homepage.service";

describe("OrgHomepageService", () => {
  const repository = {
    findBySlug: jest.fn(),
    findByOrganizationId: jest.fn(),
    upsert: jest.fn(),
  } as unknown as OrgHomepageRepository;
  const service = new OrgHomepageService(repository);

  beforeEach(() => jest.clearAllMocks());

  it("returns a public homepage by its slug", async () => {
    const homepage = {
      id: "homepage-1",
      organizationId: "org-1",
      slug: "summit-explorers",
      content: "<h1>Summit Explorers</h1>",
    };
    (repository.findBySlug as jest.Mock).mockResolvedValue(homepage);

    await expect(service.findBySlug("summit-explorers")).resolves.toEqual(
      homepage,
    );
    expect(repository.findBySlug).toHaveBeenCalledWith("summit-explorers");
  });

  it("returns the current homepage summary for an organisation", async () => {
    const homepage = {
      id: "homepage-1",
      organizationId: "org-1",
      slug: "club",
    };
    (repository.findByOrganizationId as jest.Mock).mockResolvedValue(homepage);

    await expect(service.findByOrganizationId("org-1")).resolves.toEqual(
      homepage,
    );
    expect(repository.findByOrganizationId).toHaveBeenCalledWith("org-1");
  });

  it("returns 404 for an unknown or invalid slug", async () => {
    (repository.findBySlug as jest.Mock).mockResolvedValue(null);

    await expect(service.findBySlug("missing")).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.findBySlug("bad/slug")).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repository.findBySlug).toHaveBeenCalledTimes(1);
  });

  it.each(["login", "meets", "admin", "privacy-policy", "api"])(
    "rejects the existing route slug %s",
    async (slug) => {
      await expect(
        service.upsert("org-1", { slug, content: "<h1>Test</h1>" }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.upsert).not.toHaveBeenCalled();
    },
  );

  it("maps a competing organisation's slug to a conflict", async () => {
    (repository.upsert as jest.Mock).mockRejectedValue({ code: "23505" });

    await expect(
      service.upsert("org-1", {
        slug: "summit-explorers",
        content: "<h1>Test</h1>",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("updates the homepage for the owning organisation", async () => {
    const homepage = {
      id: "homepage-1",
      organizationId: "org-1",
      slug: "summit-explorers",
      content: "<h1>Updated</h1>",
    };
    (repository.upsert as jest.Mock).mockResolvedValue(homepage);

    await expect(
      service.upsert("org-1", {
        slug: homepage.slug,
        content: homepage.content,
      }),
    ).resolves.toEqual(homepage);
    expect(repository.upsert).toHaveBeenCalledWith(
      "org-1",
      homepage.slug,
      homepage.content,
    );
  });

  it("stores uploaded HTML content through the existing upsert", async () => {
    const content = "<!doctype html><h1>Club</h1>";
    const homepage = { slug: "club", content };
    (repository.upsert as jest.Mock).mockResolvedValue(homepage);

    await expect(
      service.upload("org-1", "club", {
        originalname: "club.html",
        buffer: Buffer.from(content),
      }),
    ).resolves.toEqual(homepage);
    expect(repository.upsert).toHaveBeenCalledWith("org-1", "club", content);
  });

  it("rejects missing, non-HTML, empty and invalid UTF-8 uploads", async () => {
    const file = (originalname: string, buffer: Buffer) => ({
      originalname,
      buffer,
    });

    for (const upload of [
      undefined,
      file("club.txt", Buffer.from("<h1>Club</h1>")),
      file("club.html", Buffer.alloc(0)),
      file("club.html", Buffer.from([0xff])),
    ]) {
      await expect(
        service.upload("org-1", "club", upload),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(repository.upsert).not.toHaveBeenCalled();
  });
});
