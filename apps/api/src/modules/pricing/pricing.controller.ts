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
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { PricingService } from "./pricing.service";
import { QuotePricingDto } from "./dto/quote-pricing.dto";
import { CreatePricingRuleDto } from "./dto/create-pricing-rule.dto";
import { UpdatePricingRuleDto } from "./dto/update-pricing-rule.dto";

@Controller("pricing")
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  @Public()
  @Get("quote")
  async quote(@Query() dto: QuotePricingDto) {
    const checkIn = new Date(dto.checkIn);
    const checkOut = new Date(dto.checkOut);
    if (checkOut <= checkIn) {
      throw new BadRequestException("checkOut must be after checkIn");
    }

    const data = await this.pricing.quoteStay({
      roomTypeId: dto.roomTypeId,
      checkIn,
      checkOut,
    });
    return { success: true, data };
  }

  @Roles("manager", "admin")
  @Post("rules")
  async createRule(@Body() dto: CreatePricingRuleDto, @CurrentActor() actor: AuditActor) {
    const data = await this.pricing.createRule(dto, actor);
    return { success: true, data };
  }

  @Roles("manager", "admin")
  @Get("rules")
  async listRules() {
    const data = await this.pricing.listRules();
    return { success: true, data };
  }

  @Roles("manager", "admin")
  @Get("rules/:id")
  async getRule(@Param("id") id: string) {
    const data = await this.pricing.getRule(id);
    return { success: true, data };
  }

  @Roles("manager", "admin")
  @Patch("rules/:id")
  async updateRule(
    @Param("id") id: string,
    @Body() dto: UpdatePricingRuleDto,
    @CurrentActor() actor: AuditActor,
  ) {
    const data = await this.pricing.updateRule(id, dto, actor);
    return { success: true, data };
  }

  @Roles("manager", "admin")
  @Delete("rules/:id")
  async deleteRule(@Param("id") id: string, @CurrentActor() actor: AuditActor) {
    const data = await this.pricing.deleteRule(id, actor);
    return { success: true, data };
  }
}
