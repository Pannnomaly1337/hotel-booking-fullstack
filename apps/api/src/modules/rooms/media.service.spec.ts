import { ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MediaService } from "./media.service";

function makeService(env: Record<string, string>) {
  const config = {
    get: (key: string) => env[key],
  } as unknown as ConfigService;
  return new MediaService(config);
}

describe("MediaService", () => {
  it("throws when Cloudinary is not configured", () => {
    const svc = makeService({});
    expect(() => svc.signUpload("folder")).toThrow(ServiceUnavailableException);
  });

  it("produces a deterministic signed upload payload", () => {
    const svc = makeService({
      CLOUDINARY_CLOUD_NAME: "democloud",
      CLOUDINARY_API_KEY: "123456789",
      CLOUDINARY_API_SECRET: "testsecret",
    });
    const spy = jest.spyOn(Date, "now").mockReturnValue(1700000000 * 1000);

    const sig = svc.signUpload("hotelhub/room-types/rt1");

    expect(sig.cloudName).toBe("democloud");
    expect(sig.apiKey).toBe("123456789");
    expect(sig.timestamp).toBe(1700000000);
    expect(sig.folder).toBe("hotelhub/room-types/rt1");
    expect(sig.signature).toBe(
      "e3c475b94c9102c8cd5c72955b052c8417d64c07",
    );

    spy.mockRestore();
  });
});
