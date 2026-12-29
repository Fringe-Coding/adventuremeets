import { PickType } from "@nestjs/swagger";
import { UpsertOrgHomepageDto } from "./upsert-org-homepage.dto";

export class UploadOrgHomepageDto extends PickType(UpsertOrgHomepageDto, [
  "slug",
] as const) {}
