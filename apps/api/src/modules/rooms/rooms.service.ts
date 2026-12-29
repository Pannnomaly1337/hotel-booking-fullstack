import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { RoomStatus } from "@repo/types";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import type { AuditActor } from "../audit/audit.types";
import { CreateRoomTypeDto } from "./dto/create-room-type.dto";
import { UpdateRoomTypeDto } from "./dto/update-room-type.dto";
import { ArchiveRoomTypeDto } from "./dto/archive-room-type.dto";
import { CreateRoomDto } from "./dto/create-room.dto";
import { UpdateRoomDto } from "./dto/update-room.dto";
import { SearchAvailabilityDto } from "./dto/search-availability.dto";
import { ListRoomsDto } from "./dto/list-rooms.dto";

const ALLOWED_ROOM_TRANSITIONS: Record<RoomStatus, RoomStatus[]> = {
  cleaning: ["available", "maintenance"],
  maintenance: ["available"],
  available: ["maintenance"],
  occupied: [],
  reserved: [],
};

@Injectable()
export class RoomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listRoomTypes() {
    return this.prisma.roomType.findMany({
      where: { archivedAt: null },
      orderBy: { basePrice: "asc" },
      include: { _count: { select: { rooms: true } } },
    });
  }

  async listRoomTypesForAdmin() {
    return this.prisma.roomType.findMany({
      orderBy: [
        { archivedAt: { sort: "asc", nulls: "first" } },
        { basePrice: "asc" },
      ],
      include: { _count: { select: { rooms: true, bookings: true } } },
    });
  }

  async getRoomType(slug: string) {
    const type = await this.prisma.roomType.findFirst({
      where: { slug, archivedAt: null },
      include: { _count: { select: { rooms: true } } },
    });
    if (!type) throw new NotFoundException("Room type not found");
    return type;
  }

  async availableRoomCount(
    roomTypeId: string,
    checkIn: Date,
    checkOut: Date,
  ): Promise<number> {
    const total = await this.prisma.room.count({ where: { roomTypeId } });
    const occupied = await this.prisma.booking.count({
      where: {
        roomTypeId,
        checkIn: { lt: checkOut },
        checkOut: { gt: checkIn },
        OR: [
          { status: { in: ["confirmed", "checked_in"] } },
          { status: "pending", expiresAt: { gt: new Date() } },
        ],
      },
    });
    return total - occupied;
  }

  async searchAvailability(dto: SearchAvailabilityDto) {
    const checkIn = new Date(dto.checkIn);
    const checkOut = new Date(dto.checkOut);

    if (checkOut <= checkIn) {
      throw new BadRequestException("checkOut must be after checkIn");
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkIn < today) {
      throw new BadRequestException("checkIn cannot be in the past");
    }

    const types = await this.prisma.roomType.findMany({
      where: { archivedAt: null },
      orderBy: { basePrice: "asc" },
    });

    const results = await Promise.all(
      types.map(async (t) => ({
        ...t,
        availableRooms: await this.availableRoomCount(t.id, checkIn, checkOut),
      })),
    );

    const adults = dto.adults ?? 1;
    const children = dto.children ?? 0;
    return results.filter(
      (r) =>
        r.availableRooms > 0 &&
        r.maxAdults >= adults &&
        r.maxChildren >= children,
    );
  }

  async listRooms(filters: ListRoomsDto) {
    return this.prisma.room.findMany({
      where: {
        status: filters.status,
        floor: filters.floor,
        roomTypeId: filters.roomTypeId,
      },
      orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
      include: { roomType: { select: { name: true, slug: true } } },
    });
  }

  async createRoom(dto: CreateRoomDto, actor: AuditActor) {
    const type = await this.prisma.roomType.findUnique({
      where: { id: dto.roomTypeId },
    });
    if (!type) throw new BadRequestException("Room type not found");

    const existing = await this.prisma.room.findUnique({
      where: { roomNumber: dto.roomNumber },
    });
    if (existing) throw new ConflictException("Room number already exists");

    const created = await this.prisma.room.create({
      data: {
        roomNumber: dto.roomNumber,
        floor: dto.floor,
        roomTypeId: dto.roomTypeId,
      },
    });
    this.audit.record({
      actor,
      action: "created",
      entity: "room",
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async deleteRoom(id: string, actor: AuditActor) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: { _count: { select: { bookings: true } } },
    });
    if (!room) throw new NotFoundException("Room not found");
    if (room._count.bookings > 0) {
      throw new ConflictException("Cannot delete a room that has bookings");
    }
    await this.prisma.room.delete({ where: { id } });
    const { _count, ...snapshot } = room;
    this.audit.record({
      actor,
      action: "deleted",
      entity: "room",
      entityId: id,
      before: snapshot,
    });
    return { id, deleted: true };
  }

  async updateRoom(id: string, dto: UpdateRoomDto, actor: AuditActor) {
    const before = await this.prisma.room.findUnique({ where: { id } });
    if (!before) throw new NotFoundException("Room not found");

    if (dto.roomNumber !== undefined && dto.roomNumber !== before.roomNumber) {
      const clash = await this.prisma.room.findUnique({
        where: { roomNumber: dto.roomNumber },
      });
      if (clash) throw new ConflictException("Room number already exists");
    }

    const after = await this.prisma.room.update({
      where: { id },
      data: { roomNumber: dto.roomNumber, floor: dto.floor },
    });
    this.audit.record({
      actor,
      action: "updated",
      entity: "room",
      entityId: id,
      before,
      after,
    });
    return after;
  }

  async createRoomType(dto: CreateRoomTypeDto, actor: AuditActor) {
    const created = await this.prisma.roomType.create({ data: { ...dto } });
    this.audit.record({
      actor,
      action: "created",
      entity: "room_type",
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async updateRoomType(id: string, dto: UpdateRoomTypeDto, actor: AuditActor) {
    const before = await this.prisma.roomType.findUnique({ where: { id } });
    if (!before) throw new NotFoundException("Room type not found");
    const after = await this.prisma.roomType.update({
      where: { id },
      data: { ...dto },
    });
    this.audit.record({
      actor,
      action: "updated",
      entity: "room_type",
      entityId: id,
      before,
      after,
    });
    return after;
  }

  async updateRoomTypeImages(id: string, images: string[], actor: AuditActor) {
    const before = await this.prisma.roomType.findUnique({ where: { id } });
    if (!before) throw new NotFoundException("Room type not found");
    const after = await this.prisma.roomType.update({
      where: { id },
      data: { images },
    });
    this.audit.record({
      actor,
      action: "images_updated",
      entity: "room_type",
      entityId: id,
      before: { images: before.images },
      after: { images: after.images },
    });
    return after;
  }

  async archiveRoomType(
    id: string,
    dto: ArchiveRoomTypeDto,
    actor: AuditActor,
  ) {
    const before = await this.prisma.roomType.findUnique({ where: { id } });
    if (!before) throw new NotFoundException("Room type not found");
    const after = await this.prisma.roomType.update({
      where: { id },
      data: { archivedAt: dto.archived ? new Date() : null },
    });
    this.audit.record({
      actor,
      action: dto.archived ? "archived" : "restored",
      entity: "room_type",
      entityId: id,
      before,
      after,
    });
    return after;
  }

  async deleteRoomType(id: string, actor: AuditActor) {
    const type = await this.prisma.roomType.findUnique({
      where: { id },
      include: { _count: { select: { rooms: true, bookings: true } } },
    });
    if (!type) throw new NotFoundException("Room type not found");
    if (type._count.rooms > 0 || type._count.bookings > 0) {
      throw new ConflictException(
        "Cannot delete a room type that still has rooms or bookings",
      );
    }
    await this.prisma.roomType.delete({ where: { id } });
    const { _count, ...snapshot } = type;
    this.audit.record({
      actor,
      action: "deleted",
      entity: "room_type",
      entityId: id,
      before: snapshot,
    });
    return { id, deleted: true };
  }

  async updateRoomStatus(id: string, status: RoomStatus, actor?: AuditActor) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) throw new NotFoundException("Room not found");
    if (room.status === status) return room;

    const allowed = ALLOWED_ROOM_TRANSITIONS[room.status as RoomStatus] ?? [];
    if (!allowed.includes(status)) {
      const hint =
        room.status === "occupied" || room.status === "reserved"
          ? " — ห้องมีคนพัก/ถูกจองอยู่ เปลี่ยนผ่าน check-in/check-out เท่านั้น"
          : "";
      throw new ConflictException(
        `Cannot change room status from ${room.status} to ${status}${hint}`,
      );
    }

    const updated = await this.prisma.room.update({ where: { id }, data: { status } });
    this.audit.record({
      actor,
      action: "status_changed",
      entity: "room",
      entityId: id,
      before: room,
      after: updated,
    });
    return updated;
  }
}
