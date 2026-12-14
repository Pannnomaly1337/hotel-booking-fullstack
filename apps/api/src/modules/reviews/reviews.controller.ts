import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { Public } from "../../common/decorators/public.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { ReviewsService } from "./reviews.service";
import { CreateReviewDto } from "./dto/create-review.dto";
import { UpdateReviewDto } from "./dto/update-review.dto";

@Controller("reviews")
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Public()
  @Get()
  async list(@Query("roomTypeId") roomTypeId?: string) {
    if (!roomTypeId) throw new BadRequestException("roomTypeId is required");
    const data = await this.reviews.listForRoomType(roomTypeId);
    return { success: true, data };
  }

  @Get("mine")
  async mine(@CurrentActor() actor: AuditActor) {
    const data = await this.reviews.listMine(actor);
    return { success: true, data };
  }

  @Get("booking/:bookingId")
  async forBooking(
    @Param("bookingId") bookingId: string,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.reviews.getForBooking(bookingId, actor);
    return { success: true, data };
  }

  @Post()
  async create(@Body() dto: CreateReviewDto, @CurrentActor() actor: AuditActor) {
    const data = await this.reviews.create(
      dto.bookingId,
      { rating: dto.rating, comment: dto.comment },
      actor,
    );
    return { success: true, data };
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateReviewDto,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.reviews.update(id, dto, actor);
    return { success: true, data };
  }

  @Delete(":id")
  async remove(@Param("id") id: string, @CurrentActor() actor: AuditActor) {
    const data = await this.reviews.remove(id, actor);
    return { success: true, data };
  }
}
