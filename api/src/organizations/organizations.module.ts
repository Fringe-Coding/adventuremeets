import { Module, forwardRef } from "@nestjs/common";
import { OrganizationsController } from "./organizations.controller";
import { OrganizationsService } from "./organizations.service";
import { DatabaseModule } from "../database/database.module";
import { AuthModule } from "../auth/auth.module";
import { EmailModule } from "../email/email.module";
import { AuditLogModule } from "../audit/audit-log.module";
import { ObjectStorageService } from "../storage/object-storage.service";
import { OrganizationWhatsappController } from "./organization-whatsapp.controller";
import { OrganizationWhatsappService } from "./organization-whatsapp.service";
import { OrgHomepageController } from "./org-homepage.controller";
import { OrgHomepageService } from "./org-homepage.service";
import { OrgHomepageRepository } from "./org-homepage.repository";

@Module({
  imports: [
    DatabaseModule,
    forwardRef(() => AuthModule),
    EmailModule,
    AuditLogModule,
  ],
  controllers: [
    OrganizationsController,
    OrganizationWhatsappController,
    OrgHomepageController,
  ],
  providers: [
    OrganizationsService,
    ObjectStorageService,
    OrganizationWhatsappService,
    OrgHomepageService,
    OrgHomepageRepository,
  ],
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
