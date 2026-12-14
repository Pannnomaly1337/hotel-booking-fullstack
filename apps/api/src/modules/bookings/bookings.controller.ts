import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import {
  CurrentUser,
  AuthUser,
} from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { BookingsService } from "./bookings.service";
import { CreateBookingDto } from "./dto/create-booking.dto";
import { CheckInDto } from "./dto/check-in.dto";
import { FindBookingsDto } from "./dto/find-bookings.dto";
import { PaginationQueryDto } from "./dto/pagination-query.dto";

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  async create(
    @Body() dto: CreateBookingDto,
    @CurrentUser() user: AuthUser,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.bookings.create(dto, user, actor);
    return { success: true, data };
  }

  @Roles("frontdesk", "manager", "admin")
  @Post("walk-in")
  async walkIn(
    @Body() dto: CreateBookingDto,
    @CurrentUser() staff: AuthUser,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.bookings.createWalkIn(dto, staff, actor);
    return { success: true, data };
  }

  @Get()
  async mine(@CurrentUser() user: AuthUser, @Query() q: PaginationQueryDto) {
    const data = await this.bookings.findMine(user, q);
    return { success: true, data };
  }

  @Roles("frontdesk", "manager", "admin")
  @Get("all")
  async all(@Query() dto: FindBookingsDto) {
    const data = await this.bookings.findAll(dto);
    return { success: true, data };
  }

  @Get(":id")
  async detail(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const data = await this.bookings.findOne(id, user);
    return { success: true, data };
  }

  @HttpCode(200)
  @Post(":id/cancel")
  async cancel(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.bookings.cancel(id, user, actor);
    return { success: true, data };
  }

  @HttpCode(200)
  @Post(":id/resend-confirmation")
  async resendConfirmation(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.bookings.resendConfirmation(id, user, actor);
    return { success: true, data };
  }

  @Roles("frontdesk", "manager", "admin")
  @HttpCode(200)
  @Post(":id/check-in")
  async checkIn(
    @Param("id") id: string,
    @Body() dto: CheckInDto,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.bookings.checkIn(id, dto, actor);
    return { success: true, data };
  }

  @Roles("frontdesk", "manager", "admin")
  @HttpCode(200)
  @Post(":id/check-out")
  async checkOut(@Param("id") id: string, @CurrentActor() actor: AuditActor) {
    const data = await this.bookings.checkOut(id, actor);
    return { success: true, data };
  }
}
