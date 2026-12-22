import { ForbiddenException, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Role } from "@repo/types";
import { RolesGuard } from "./roles.guard";
import { AuthUser } from "../decorators/current-user.decorator";

function makeContext(user: AuthUser | undefined): ExecutionContext {
  return {
    getHandler: () => null,
    getClass: () => null,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function makeGuard(requiredRoles: Role[] | undefined): RolesGuard {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(requiredRoles),
  } as unknown as Reflector;
  return new RolesGuard(reflector);
}

describe("RolesGuard", () => {
  it("allows the request when the route declares no @Roles", () => {
    expect(makeGuard(undefined).canActivate(makeContext(undefined))).toBe(true);
  });

  it("allows the request when the required roles list is empty", () => {
    const ctx = makeContext({ id: "u", role: Role.CUSTOMER });
    expect(makeGuard([]).canActivate(ctx)).toBe(true);
  });

  it("allows a user whose role is one of the required roles", () => {
    const ctx = makeContext({ id: "u", role: Role.ADMIN });
    expect(makeGuard([Role.MANAGER, Role.ADMIN]).canActivate(ctx)).toBe(true);
  });

  it("rejects a user whose role is not in the required roles", () => {
    const ctx = makeContext({ id: "u", role: Role.CUSTOMER });
    expect(() => makeGuard([Role.ADMIN]).canActivate(ctx)).toThrow(
      ForbiddenException,
    );
  });

  it("rejects the request when there is no authenticated user", () => {
    expect(() => makeGuard([Role.ADMIN]).canActivate(makeContext(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
