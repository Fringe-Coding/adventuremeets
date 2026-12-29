import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../database/database.service";

export type OrgHomepage = {
  id: string;
  organizationId: string;
  slug: string;
  content: string;
};

type OrgHomepageRow = {
  id: string;
  organization_id: string;
  slug: string;
  content: string;
};

function toHomepage(row: OrgHomepageRow): OrgHomepage {
  return {
    id: row.id,
    organizationId: row.organization_id,
    slug: row.slug,
    content: row.content,
  };
}

@Injectable()
export class OrgHomepageRepository {
  constructor(private readonly database: DatabaseService) {}

  async findBySlug(slug: string): Promise<OrgHomepage | null> {
    const row = await this.database
      .getClient()("org_homepage")
      .where({ slug })
      .first<OrgHomepageRow>("id", "organization_id", "slug", "content");
    return row ? toHomepage(row) : null;
  }

  async findByOrganizationId(
    organizationId: string,
  ): Promise<Pick<OrgHomepage, "id" | "organizationId" | "slug"> | null> {
    const row = await this.database
      .getClient()("org_homepage")
      .where({ organization_id: organizationId })
      .first<
        Pick<OrgHomepageRow, "id" | "organization_id" | "slug">
      >("id", "organization_id", "slug");
    return row
      ? { id: row.id, organizationId: row.organization_id, slug: row.slug }
      : null;
  }

  async upsert(
    organizationId: string,
    slug: string,
    content: string,
  ): Promise<OrgHomepage> {
    const [row] = await this.database
      .getClient()("org_homepage")
      .insert({ organization_id: organizationId, slug, content })
      .onConflict("organization_id")
      .merge(["slug", "content"])
      .returning<
        OrgHomepageRow[]
      >(["id", "organization_id", "slug", "content"]);
    return toHomepage(row);
  }
}
