export interface AuditActor {
  id?: string | null;
  email?: string | null;
  role?: string | null;
  ip?: string | null;
}

export interface AuditEntry {
  actor?: AuditActor;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}
