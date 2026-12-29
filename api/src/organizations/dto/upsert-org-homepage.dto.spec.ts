import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { UpsertOrgHomepageDto } from "./upsert-org-homepage.dto";

describe("UpsertOrgHomepageDto", () => {
  it("accepts a lowercase URL slug and HTML content", async () => {
    const dto = plainToInstance(UpsertOrgHomepageDto, {
      slug: "summit-explorers",
      content: "<h1>Summit Explorers</h1>",
    });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(["", "Login", "bad/slug", "two words", "x".repeat(64)])(
    "rejects invalid slug %s",
    async (slug) => {
      const dto = plainToInstance(UpsertOrgHomepageDto, {
        slug,
        content: "<h1>Test</h1>",
      });
      expect(await validate(dto)).not.toHaveLength(0);
    },
  );
});
