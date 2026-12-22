import { ForbiddenException } from "@nestjs/common";
import { Role } from "@repo/types";
import { assertCanAccess } from "./ownership.util";
import { AuthUser } from "../decorators/current-user.decorator";

const user = (id: string, role: Role): AuthUser => ({ id, role });

describe("assertCanAccess", () => {
  it("allows the resource owner", () => {
    expect(() =>
      assertCanAccess("u1", user("u1", Role.CUSTOMER)),
    ).not.toThrow();
  });

  it("allows a staff member whose role is in the allowed list", () => {
    expect(() =>
      assertCanAccess("owner", user("staff1", Role.MANAGER), [
        Role.MANAGER,
        Role.ADMIN,
      ]),
    ).not.toThrow();
  });

  it("allows the owner even when their role is not an allowed staff role", () => {
    expect(() =>
      assertCanAccess("u1", user("u1", Role.CUSTOMER), [Role.ADMIN]),
    ).not.toThrow();
  });

  it("rejects a non-owner whose role is not allowed", () => {
    expect(() =>
      assertCanAccess("owner", user("intruder", Role.CUSTOMER), [Role.MANAGER]),
    ).toThrow(ForbiddenException);
  });

  it("rejects any staff member when no staff roles are allowed (default [])", () => {
    expect(() =>
      assertCanAccess("owner", user("staff1", Role.FRONTDESK)),
    ).toThrow(ForbiddenException);
  });
});
