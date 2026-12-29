import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { UploadOrgHomepageDto } from "./upload-org-homepage.dto";

describe("UploadOrgHomepageDto", () => {
  it("validates the multipart slug", async () => {
    const valid = plainToInstance(UploadOrgHomepageDto, { slug: "hike4fun" });
    const invalid = plainToInstance(UploadOrgHomepageDto, { slug: "Bad Slug" });

    await expect(validate(valid)).resolves.toHaveLength(0);
    expect(await validate(invalid)).not.toHaveLength(0);
  });
});
