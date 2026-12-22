// Test-only stub for @nestjs/schedule.
// The real package ships as ESM, which Jest (CommonJS) cannot require; and unit
// tests exercise the @Cron methods by calling them directly, so the decorator
// only needs to be a no-op and CronExpression only needs the members we use.
export function Cron(..._args: unknown[]): MethodDecorator {
  return () => undefined;
}

export const CronExpression: Record<string, string> = {
  EVERY_10_MINUTES: "0 */10 * * * *",
  EVERY_DAY_AT_1AM: "0 01 * * *",
};
