import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import type { AuditActor } from "../audit/audit.types";

const EDIT_WINDOW_DAYS = 7;
const MODERATOR_ROLES = ["manager", "admin"];

interface CreateReviewInput {
  rating: number;
  comment?: string | null;
}

interface UpdateReviewInput {
  rating?: number;
  comment?: string | null;
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(bookingId: string, input: CreateReviewInput, actor: AuditActor) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        bookerId: true,
        roomTypeId: true,
        status: true,
        review: { select: { id: true } },
      },
    });
    if (!booking) throw new NotFoundException("Booking not found");
    if (booking.bookerId !== actor.id)
      throw new ForbiddenException("You can only review your own stay");
    if (booking.status !== "checked_out")
      throw new ConflictException("You can review a stay only after check-out");
    if (booking.review)
      throw new ConflictException("This stay has already been reviewed");

    const review = await this.prisma.review.create({
      data: {
        bookingId: booking.id,
        bookerId: booking.bookerId,
        roomTypeId: booking.roomTypeId,
        rating: input.rating,
        comment: input.comment ?? null,
      },
    });

    this.audit.record({
      actor,
      action: "created",
      entity: "review",
      entityId: review.id,
      after: review,
    });
    return review;
  }

  async update(id: string, input: UpdateReviewInput, actor: AuditActor) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review || review.deletedAt)
      throw new NotFoundException("Review not found");
    if (review.bookerId !== actor.id)
      throw new ForbiddenException("You can only edit your own review");
    if (this.editWindowClosed(review.createdAt))
      throw new ConflictException(
        `Reviews can be edited within ${EDIT_WINDOW_DAYS} days of posting`,
      );

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        rating: input.rating ?? review.rating,
        comment: input.comment === undefined ? review.comment : input.comment,
      },
    });

    this.audit.record({
      actor,
      action: "updated",
      entity: "review",
      entityId: id,
      before: review,
      after: updated,
    });
    return updated;
  }

  async remove(id: string, actor: AuditActor) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review || review.deletedAt)
      throw new NotFoundException("Review not found");

    const isOwner = review.bookerId === actor.id;
    const isModerator = MODERATOR_ROLES.includes(actor.role ?? "");
    if (!isOwner && !isModerator)
      throw new ForbiddenException("Not allowed to delete this review");

    const deleted = await this.prisma.review.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    this.audit.record({
      actor,
      action: "deleted",
      entity: "review",
      entityId: id,
      before: review,
    });
    return { id: deleted.id, deletedAt: deleted.deletedAt };
  }

  async listForRoomType(roomTypeId: string) {
    const [items, agg] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where: { roomTypeId, deletedAt: null },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          booker: { select: { firstName: true } },
        },
      }),
      this.prisma.review.aggregate({
        where: { roomTypeId, deletedAt: null },
        _avg: { rating: true },
        _count: true,
      }),
    ]);
    return { count: agg._count, average: agg._avg.rating, items };
  }

  async listMine(actor: AuditActor) {
    return this.prisma.review.findMany({
      where: { bookerId: actor.id ?? "", deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: { roomType: { select: { name: true, slug: true } } },
    });
  }

  async getForBooking(bookingId: string, actor: AuditActor) {
    const review = await this.prisma.review.findUnique({
      where: { bookingId },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        deletedAt: true,
        bookerId: true,
      },
    });
    if (!review || review.bookerId !== actor.id) return null;
    const { bookerId: _bookerId, ...rest } = review;
    return rest;
  }

  private editWindowClosed(createdAt: Date): boolean {
    const deadline = new Date(createdAt);
    deadline.setDate(deadline.getDate() + EDIT_WINDOW_DAYS);
    return new Date() > deadline;
  }
}
