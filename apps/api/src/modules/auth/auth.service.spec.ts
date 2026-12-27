import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { AuthService } from "./auth.service";

jest.mock("bcrypt");
const mockedCompare = bcrypt.compare as unknown as jest.Mock;

function makeService() {
  const prisma = {
    user: { findUnique: jest.fn(), update: jest.fn() },
    refreshToken: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    passwordResetToken: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn().mockResolvedValue([]),
  };
  const jwt = {
    sign: jest.fn().mockReturnValue("signed.jwt.token"),
    verify: jest.fn(),
    decode: jest.fn().mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 }),
  };
  const config = { get: jest.fn().mockReturnValue("test-secret") };
  const mail = { send: jest.fn() };
  const service = new AuthService(
    prisma as never,
    jwt as never,
    config as never,
    mail as never,
  );
  return { service, prisma, jwt, mail };
}

const activeUser = (over: Record<string, unknown> = {}) => ({
  id: "u1",
  email: "user@test.com",
  passwordHash: "hashed",
  role: "customer",
  isActive: true,
  ...over,
});

describe("AuthService.validateCredentials", () => {
  beforeEach(() => mockedCompare.mockReset());

  it("rejects when the email is not found", async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.validateCredentials("missing@test.com", "pw"),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("rejects when the password does not match", async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue(activeUser());
    mockedCompare.mockResolvedValue(false);
    await expect(
      service.validateCredentials("user@test.com", "wrong"),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("rejects a disabled account even with the correct password", async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue(activeUser({ isActive: false }));
    mockedCompare.mockResolvedValue(true);
    await expect(
      service.validateCredentials("user@test.com", "correct"),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("returns the user on valid, active credentials", async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue(activeUser());
    mockedCompare.mockResolvedValue(true);
    const user = await service.validateCredentials("user@test.com", "correct");
    expect(user.id).toBe("u1");
  });

  it("normalizes the email (trim + lowercase) before lookup", async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue(activeUser());
    mockedCompare.mockResolvedValue(true);
    await service.validateCredentials("  USER@Test.com ", "correct");
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: "user@test.com" },
    });
  });
});

describe("AuthService.rotateRefresh — security", () => {
  it("rejects a token whose signature fails verification", async () => {
    const { service, jwt } = makeService();
    jwt.verify.mockImplementation(() => {
      throw new Error("bad sig");
    });
    await expect(service.rotateRefresh("tampered")).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("detects reuse of an already-revoked token and revokes the whole family", async () => {
    const { service, prisma, jwt } = makeService();
    jwt.verify.mockReturnValue({ sub: "u1", family: "fam-1", jti: "j1" });
    prisma.refreshToken.findUnique.mockResolvedValue({
      family: "fam-1",
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(service.rotateRefresh("reused")).rejects.toThrow(
      "Refresh token reuse detected",
    );
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { family: "fam-1", revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });
});

describe("AuthService.hashToken", () => {
  it("is deterministic and returns a 64-char sha256 hex digest", () => {
    const { service } = makeService();
    const a = service.hashToken("some-token");
    const b = service.hashToken("some-token");
    expect(a).toBe(b);
    expect(a).toMatch(/^[a-f0-9]{64}$/);
  });

  it("produces different digests for different tokens", () => {
    const { service } = makeService();
    expect(service.hashToken("token-a")).not.toBe(service.hashToken("token-b"));
  });
});

describe("AuthService.requestPasswordReset — enumeration-safe", () => {
  it("does nothing when the account does not exist", async () => {
    const { service, prisma, mail } = makeService();
    prisma.user.findUnique.mockResolvedValue(null);
    await service.requestPasswordReset("nobody@test.com");
    expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
    expect(mail.send).not.toHaveBeenCalled();
  });

  it("does nothing for a disabled account", async () => {
    const { service, prisma, mail } = makeService();
    prisma.user.findUnique.mockResolvedValue(activeUser({ isActive: false }));
    await service.requestPasswordReset("user@test.com");
    expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
    expect(mail.send).not.toHaveBeenCalled();
  });

  it("creates a token and emails the reset link for an active account", async () => {
    const { service, prisma, mail } = makeService();
    prisma.user.findUnique.mockResolvedValue(activeUser());
    await service.requestPasswordReset("user@test.com");
    expect(prisma.passwordResetToken.create).toHaveBeenCalledTimes(1);
    expect(mail.send).toHaveBeenCalledTimes(1);
  });
});

describe("AuthService.resetPassword", () => {
  const validToken = () => ({
    id: "t1",
    userId: "u1",
    usedAt: null,
    expiresAt: new Date(Date.now() + 60_000),
  });

  it("rejects an unknown token", async () => {
    const { service, prisma } = makeService();
    prisma.passwordResetToken.findUnique.mockResolvedValue(null);
    await expect(service.resetPassword("bad", "newpassword")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("rejects an already-used token", async () => {
    const { service, prisma } = makeService();
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      ...validToken(),
      usedAt: new Date(),
    });
    await expect(service.resetPassword("tok", "newpassword")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("rejects an expired token", async () => {
    const { service, prisma } = makeService();
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      ...validToken(),
      expiresAt: new Date(Date.now() - 60_000),
    });
    await expect(service.resetPassword("tok", "newpassword")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("updates the password and revokes sessions on a valid token", async () => {
    const { service, prisma } = makeService();
    prisma.passwordResetToken.findUnique.mockResolvedValue(validToken());
    await service.resetPassword("tok", "newpassword");
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});
