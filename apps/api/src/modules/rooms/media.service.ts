import { createHash } from "crypto";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

@Injectable()
export class MediaService {
  constructor(private readonly config: ConfigService) {}

  signUpload(folder: string): UploadSignature {
    const cloudName = this.config.get<string>("CLOUDINARY_CLOUD_NAME") ?? "";
    const apiKey = this.config.get<string>("CLOUDINARY_API_KEY") ?? "";
    const apiSecret = this.config.get<string>("CLOUDINARY_API_SECRET") ?? "";
    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException("Image uploads are not configured");
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const params: Record<string, string | number> = { folder, timestamp };
    const toSign = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join("&");
    const signature = createHash("sha1")
      .update(toSign + apiSecret)
      .digest("hex");

    return { cloudName, apiKey, timestamp, folder, signature };
  }
}
