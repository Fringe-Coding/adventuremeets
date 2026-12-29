import { ApiProperty } from "@nestjs/swagger";
import { IsString, Matches, MaxLength } from "class-validator";

export class UpsertOrgHomepageDto {
  @ApiProperty({ example: "summit-explorers" })
  @IsString()
  @MaxLength(63)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug!: string;

  @ApiProperty({ description: "Complete HTML document for the homepage" })
  @IsString()
  content!: string;
}
