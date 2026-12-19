import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron, CronExpression } from "@nestjs/schedule";
import Stripe from "stripe";
import { PrismaService } from "../../prisma/prisma.service";
import { assertCanAccess } from "../../common/auth/ownership.util";
import { AuthUser } from "../../common/decorators/current-user.decorator";
import { MailService } from "../mail/mail.service";
import { bookingConfirmedEmail } from "../mail/mail.templates";

const STAFF_ROLES = ["frontdesk", "manager", "admin"] as const;

const REFUND_TIERS = [
  { minDaysBefore: 7, percent: 100 },
  { minDaysBefore: 3, percent: 50 },
  { minDaysBefore: 0, percent: 0 },
] as const;

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function refundPercentForCheckIn(checkIn: Date): number {
  const days = Math.round(
    (startOfDay(checkIn).getTime() - startOfDay(new Date()).getTime()) /
      86_400_000,
  );
  for (const tier of REFUND_TIERS) {
    if (days >= tier.minDaysBefore) return tier.percent;
  }
  return 0;
}

export function previewRefund(
  status: string,
  totalAmount: number,
  checkIn: Date,
): RefundResult {
  if (status === "pending") {
    return { outcome: "cancelled", refundedAmount: 0, refundPercent: 0 };
  }
  const percent = refundPercentForCheckIn(checkIn);
  if (percent <= 0) {
    return { outcome: "forfeited", refundedAmount: 0, refundPercent: 0 };
  }
  return {
    outcome: percent >= 100 ? "refunded" : "partially_refunded",
    refundedAmount: Math.round(totalAmount * percent) / 100,
    refundPercent: percent,
  };
}

export type RefundOutcome =
  | "refunded"
  | "partially_refunded"
  | "forfeited"
  | "cancelled"
  | "none";

export interface RefundResult {
  outcome: RefundOutcome;
  refundedAmount: number;
  refundPercent: number;
}

@Injectable()
export class PaymentsService {
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {
    this.stripe = new Stripe(config.get<string>("STRIPE_SECRET_KEY") ?? "");
    this.webhookSecret = config.get<string>("STRIPE_WEBHOOK_SECRET") ?? "";
  }

  async createIntent(bookingId: string, user: AuthUser) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking) throw new NotFoundException("Booking not found");
    assertCanAccess(booking.bookerId, user, [...STAFF_ROLES]);

    if (booking.status !== "pending") {
      throw new ConflictException("Booking is not awaiting payment");
    }
    if (booking.expiresAt && booking.expiresAt < new Date()) {
      throw new ConflictException("Booking hold has expired");
    }

    const amount = booking.totalAmount.mul(100).toNumber();

    const intent = await this.stripe.paymentIntents.create({
      amount,
      currency: booking.currency.toLowerCase(),
      metadata: {
        bookingId: booking.id,
        confirmationNumber: booking.confirmationNumber,
      },
      automatic_payment_methods: { enabled: true, allow_redirects: "never" },
    });

    await this.prisma.payment.upsert({
      where: { bookingId: booking.id },
      create: {
        bookingId: booking.id,
        method: "card",
        status: "pending",
        amount: booking.totalAmount,
        currency: booking.currency,
        provider: "stripe",
        providerIntentId: intent.id,
      },
      update: { providerIntentId: intent.id, status: "pending" },
    });

    return {
      paymentIntentId: intent.id,
      clientSecret: intent.client_secret,
      amount,
      currency: booking.currency,
    };
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret,
      );
    } catch (err) {
      this.logger.warn(
        `Webhook signature verification failed: ${(err as Error).message}`,
      );
      throw new BadRequestException("Invalid webhook signature");
    }

    switch (event.type) {
      case "payment_intent.succeeded":
        await this.markPaid(event.data.object as Stripe.PaymentIntent);
        break;
      case "payment_intent.payment_failed":
        await this.markFailed(event.data.object as Stripe.PaymentIntent);
        break;
      default:
        break;
    }
    return { received: true };
  }

  private async markPaid(intent: Stripe.PaymentIntent) {
    const bookingId = intent.metadata?.bookingId;
    if (!bookingId) return;

    const payment = await this.prisma.payment.findUnique({
      where: { bookingId },
    });
    if (!payment) return;
    if (payment.status === "paid") return;

    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking || booking.status !== "pending") {
      this.logger.warn(
        `Skip confirm — booking ${bookingId} not pending (status: ${booking?.status ?? "missing"})`,
      );
      return;
    }

    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { bookingId },
        data: {
          status: "paid",
          paidAt: new Date(),
          amountPaid: payment.amount,
          providerIntentId: intent.id,
        },
      }),
      this.prisma.booking.update({
        where: { id: bookingId },
        data: { status: "confirmed" },
      }),
    ]);
    this.logger.log(`Booking ${bookingId} confirmed (intent ${intent.id})`);

    const full = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { roomType: { select: { name: true } } },
    });
    if (full) {
      this.mail.send(
        bookingConfirmedEmail({
          guestFirstName: full.guestFirstName,
          guestEmail: full.guestEmail,
          confirmationNumber: full.confirmationNumber,
          roomName: full.roomType.name,
          checkIn: full.checkIn,
          checkOut: full.checkOut,
          nights: full.nights,
          totalAmount: full.totalAmount.toString(),
          currency: full.currency,
        }),
      );
    }
  }

  private async markFailed(intent: Stripe.PaymentIntent) {
    const bookingId = intent.metadata?.bookingId;
    if (!bookingId) return;
    await this.prisma.payment.updateMany({
      where: { bookingId, status: { not: "paid" } },
      data: { status: "failed" },
    });
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async reconcilePendingSweep() {
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const payments = await this.prisma.payment.findMany({
      where: {
        status: "pending",
        providerIntentId: { not: null },
        createdAt: { gte: cutoff },
        booking: { status: "pending" },
      },
      select: { providerIntentId: true, bookingId: true },
    });
    if (payments.length === 0) return;

    let confirmed = 0;
    for (const p of payments) {
      try {
        const intent = await this.stripe.paymentIntents.retrieve(
          p.providerIntentId!,
        );
        if (intent.status === "succeeded") {
          await this.markPaid(intent);
          confirmed++;
        }
      } catch (err) {
        this.logger.error(
          `Reconcile sweep: failed for booking ${p.bookingId}: ${String(err)}`,
        );
      }
    }
    if (confirmed > 0) {
      this.logger.log(
        `Reconcile sweep: confirmed ${confirmed}/${payments.length} pending booking(s)`,
      );
    }
  }

  async reconcile(bookingId: string, user: AuthUser) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking) throw new NotFoundException("Booking not found");
    assertCanAccess(booking.bookerId, user, [...STAFF_ROLES]);

    if (booking.status !== "pending") {
      return { status: booking.status, reconciled: false };
    }

    const payment = await this.prisma.payment.findUnique({
      where: { bookingId },
    });
    if (!payment?.providerIntentId) {
      return { status: booking.status, reconciled: false };
    }

    const intent = await this.stripe.paymentIntents.retrieve(
      payment.providerIntentId,
    );
    if (intent.status !== "succeeded") {
      return { status: booking.status, reconciled: false };
    }

    this.logger.warn(
      `Reconcile: intent ${intent.id} succeeded but booking ${bookingId} still pending — confirming via fallback`,
    );
    await this.markPaid(intent);

    const updated = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    return { status: updated?.status ?? "confirmed", reconciled: true };
  }

  async handleCancellationPayment(
    bookingId: string,
    checkIn: Date,
  ): Promise<RefundResult> {
    const none: RefundResult = {
      outcome: "none",
      refundedAmount: 0,
      refundPercent: 0,
    };

    const payment = await this.prisma.payment.findUnique({
      where: { bookingId },
    });
    if (!payment || !payment.providerIntentId) return none;

    if (payment.status === "paid") {
      const percent = refundPercentForCheckIn(checkIn);
      if (percent <= 0) {
        return { outcome: "forfeited", refundedAmount: 0, refundPercent: 0 };
      }

      const amountBaht = Number(payment.amount);
      const refundSatang = Math.round(amountBaht * percent);
      await this.stripe.refunds.create({
        payment_intent: payment.providerIntentId,
        amount: refundSatang,
      });

      const fullRefund = percent >= 100;
      await this.prisma.payment.update({
        where: { bookingId },
        data: { status: fullRefund ? "refunded" : "partially_refunded" },
      });

      return {
        outcome: fullRefund ? "refunded" : "partially_refunded",
        refundedAmount: refundSatang / 100,
        refundPercent: percent,
      };
    }

    if (payment.status === "pending") {
      try {
        await this.stripe.paymentIntents.cancel(payment.providerIntentId);
      } catch {
      }
      await this.prisma.payment.update({
        where: { bookingId },
        data: { status: "failed" },
      });
      return { outcome: "cancelled", refundedAmount: 0, refundPercent: 0 };
    }

    return none;
  }
}
