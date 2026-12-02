import { Module } from "@nestjs/common";
import { RoomsModule } from "../rooms/rooms.module";
import { PaymentsModule } from "../payments/payments.module";
import { PricingModule } from "../pricing/pricing.module";
import { BookingsController } from "./bookings.controller";
import { BookingsService } from "./bookings.service";
import { BookingExpiryService } from "./booking-expiry.service";

@Module({
  imports: [RoomsModule, PaymentsModule, PricingModule],
  controllers: [BookingsController],
  providers: [BookingsService, BookingExpiryService],
})
export class BookingsModule {}
