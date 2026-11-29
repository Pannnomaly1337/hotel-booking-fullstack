import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import { Public } from "../../common/decorators/public.decorator";
import { PricingService } from "./pricing.service";
import { QuotePricingDto } from "./dto/quote-pricing.dto";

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
}
