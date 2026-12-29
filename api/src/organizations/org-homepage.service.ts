import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { UpsertOrgHomepageDto } from "./dto/upsert-org-homepage.dto";
import { OrgHomepageRepository } from "./org-homepage.repository";

const reservedSlugs = new Set([
  "admin",
  "api",
  "assets",
  "calendar",
  "docs",
  "forgot-password",
  "login",
  "meet",
  "meets",
  "oauth",
  "payments",
  "plan",
  "privacy",
  "privacy-policy",
  "register",
  "request-account-deletion",
  "reset-password",
  "share",
  "splash",
  "static",
  "terms-and-conditions",
  "tnc",
]);

export type UploadedHtml = {
  originalname: string;
  buffer: Buffer;
};

@Injectable()
export class OrgHomepageService {
  constructor(private readonly repository: OrgHomepageRepository) {}

  async findBySlug(slug: string) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new NotFoundException("Homepage not found");
    }
    const homepage = await this.repository.findBySlug(slug);
    if (!homepage) throw new NotFoundException("Homepage not found");
    return homepage;
  }

  async findByOrganizationId(organizationId: string) {
    return this.repository.findByOrganizationId(organizationId);
  }

  async upsert(organizationId: string, dto: UpsertOrgHomepageDto) {
    if (reservedSlugs.has(dto.slug)) {
      throw new BadRequestException("Slug is reserved for an existing route");
    }
    try {
      return await this.repository.upsert(
        organizationId,
        dto.slug,
        dto.content,
      );
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        throw new ConflictException("Slug is already in use");
      }
      throw error;
    }
  }

  async upload(organizationId: string, slug: string, file?: UploadedHtml) {
    if (!file || !/\.html?$/i.test(file.originalname) || !file.buffer?.length) {
      throw new BadRequestException("Choose a non-empty HTML file to upload");
    }

    let content: string;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(file.buffer);
    } catch {
      throw new BadRequestException("HTML file must be UTF-8 encoded");
    }

    return this.upsert(organizationId, { slug, content });
  }
}
