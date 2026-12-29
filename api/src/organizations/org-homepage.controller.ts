import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Param,
  Put,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { AuthService } from "../auth/auth.service";
import { Public } from "../auth/decorators/public.decorator";
import { User } from "../auth/decorators/user.decorator";
import { UserProfile } from "../users/dto/user-profile.dto";
import { UploadOrgHomepageDto } from "./dto/upload-org-homepage.dto";
import { UpsertOrgHomepageDto } from "./dto/upsert-org-homepage.dto";
import { OrgHomepageService, UploadedHtml } from "./org-homepage.service";

@ApiTags("Organization Homepages")
@Controller("org-homepages")
export class OrgHomepageController {
  constructor(
    private readonly service: OrgHomepageService,
    private readonly authService: AuthService,
  ) {}

  @Public()
  @Get(":slug")
  @Header("Content-Type", "text/html; charset=utf-8")
  @Header("Content-Security-Policy", "sandbox")
  @Header("X-Content-Type-Options", "nosniff")
  async findBySlug(@Param("slug") slug: string) {
    const homepage = await this.service.findBySlug(slug);
    return homepage.content;
  }

  @ApiBearerAuth()
  @Get("organization/:organizationId")
  async findByOrganizationId(
    @Param("organizationId") organizationId: string,
    @User() user?: UserProfile,
  ) {
    this.assertAdmin(organizationId, user);
    return {
      homepage: await this.service.findByOrganizationId(organizationId),
    };
  }

  @ApiBearerAuth()
  @Put(":organizationId")
  async upsert(
    @Param("organizationId") organizationId: string,
    @Body() dto: UpsertOrgHomepageDto,
    @User() user?: UserProfile,
  ) {
    this.assertAdmin(organizationId, user);
    return { homepage: await this.service.upsert(organizationId, dto) };
  }

  @ApiBearerAuth()
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["slug", "file"],
      properties: {
        slug: { type: "string", example: "hike4fun" },
        file: { type: "string", format: "binary" },
      },
    },
  })
  @Put(":organizationId/upload")
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: 2 * 1024 * 1024 } }),
  )
  async upload(
    @Param("organizationId") organizationId: string,
    @Body() dto: UploadOrgHomepageDto,
    @UploadedFile() file: UploadedHtml,
    @User() user?: UserProfile,
  ) {
    this.assertAdmin(organizationId, user);
    const homepage = await this.service.upload(organizationId, dto.slug, file);
    return {
      homepage: {
        id: homepage.id,
        organizationId: homepage.organizationId,
        slug: homepage.slug,
      },
    };
  }

  private assertAdmin(organizationId: string, user?: UserProfile) {
    if (!user) throw new UnauthorizedException();
    if (!this.authService.hasRole(user, organizationId, "admin")) {
      throw new ForbiddenException(
        "You are not an administrator for this organization",
      );
    }
  }
}
