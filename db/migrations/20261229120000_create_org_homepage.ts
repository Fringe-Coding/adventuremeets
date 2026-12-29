import type { Knex } from "knex";

const reservedSlugs = [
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
];

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("org_homepage", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("organization_id")
      .notNullable()
      .references("id")
      .inTable("organizations")
      .onDelete("CASCADE")
      .unique();
    table.string("slug", 63).notNullable().unique();
    table.text("content").notNullable();
    table.check(
      "slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'",
      undefined,
      "org_homepage_slug_format_check",
    );
    table.check(
      `slug not in (${reservedSlugs.map((slug) => `'${slug}'`).join(", ")})`,
      undefined,
      "org_homepage_slug_reserved_check",
    );
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("org_homepage");
}
