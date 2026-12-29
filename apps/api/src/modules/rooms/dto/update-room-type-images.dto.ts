import { ArrayMaxSize, IsArray, IsString, Matches } from "class-validator";

const CLOUDINARY_URL = /^https:\/\/res\.cloudinary\.com\//;

export class UpdateRoomTypeImagesDto {
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Matches(CLOUDINARY_URL, {
    each: true,
    message: "Each image must be a Cloudinary URL",
  })
  images!: string[];
}
