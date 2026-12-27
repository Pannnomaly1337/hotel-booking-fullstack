import type { MailInput } from "./mail.service";

export interface BookingEmailInput {
  guestFirstName: string;
  guestEmail: string;
  confirmationNumber: string;
  roomName: string;
  checkIn: Date;
  checkOut: Date;
  nights: number;
  totalAmount: number | string;
  currency: string;
}

function fmtDate(d: Date): string {
  return new Date(d).toISOString().slice(0, 10);
}

function fmtMoney(amount: number | string, currency: string): string {
  return `${currency} ${Number(amount).toLocaleString()}`;
}

function shell(title: string, bodyLines: string[]): string {
  const rows = bodyLines.map((l) => `<p style="margin:0 0 8px">${l}</p>`).join("");
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
    <h2 style="color:#6b4df6">${title}</h2>
    ${rows}
    <hr style="border:none;border-top:1px solid #eee;margin:20px 0" />
    <p style="font-size:12px;color:#888">Aurelia · A boutique hotel in Bangkok</p>
  </div>`;
}

export function bookingConfirmedEmail(b: BookingEmailInput): MailInput {
  const total = fmtMoney(b.totalAmount, b.currency);
  const lines = [
    `Hi ${b.guestFirstName},`,
    `Your stay at Aurelia is <strong>confirmed</strong>.`,
    `<strong>Confirmation:</strong> ${b.confirmationNumber}`,
    `<strong>Room:</strong> ${b.roomName}`,
    `<strong>Check-in:</strong> ${fmtDate(b.checkIn)}`,
    `<strong>Check-out:</strong> ${fmtDate(b.checkOut)} (${b.nights} night${b.nights > 1 ? "s" : ""})`,
    `<strong>Total paid:</strong> ${total}`,
    `We look forward to welcoming you.`,
  ];
  const text = `Hi ${b.guestFirstName},

Your stay at Aurelia is confirmed.

Confirmation: ${b.confirmationNumber}
Room: ${b.roomName}
Check-in: ${fmtDate(b.checkIn)}
Check-out: ${fmtDate(b.checkOut)} (${b.nights} night${b.nights > 1 ? "s" : ""})
Total paid: ${total}

We look forward to welcoming you.
Aurelia`;
  return {
    to: b.guestEmail,
    subject: `Booking confirmed — ${b.confirmationNumber}`,
    html: shell("Booking confirmed", lines),
    text,
  };
}

export function bookingCancelledEmail(b: BookingEmailInput): MailInput {
  const lines = [
    `Hi ${b.guestFirstName},`,
    `Your booking <strong>${b.confirmationNumber}</strong> has been <strong>cancelled</strong>.`,
    `<strong>Room:</strong> ${b.roomName}`,
    `<strong>Dates:</strong> ${fmtDate(b.checkIn)} → ${fmtDate(b.checkOut)}`,
    `If a payment was made, any eligible refund has been issued to your original method.`,
    `We hope to host you another time.`,
  ];
  const text = `Hi ${b.guestFirstName},

Your booking ${b.confirmationNumber} has been cancelled.

Room: ${b.roomName}
Dates: ${fmtDate(b.checkIn)} -> ${fmtDate(b.checkOut)}

If a payment was made, any eligible refund has been issued to your original method.

We hope to host you another time.
Aurelia`;
  return {
    to: b.guestEmail,
    subject: `Booking cancelled — ${b.confirmationNumber}`,
    html: shell("Booking cancelled", lines),
    text,
  };
}

export interface PasswordResetEmailInput {
  firstName: string;
  email: string;
  resetUrl: string;
}

export function passwordResetEmail(i: PasswordResetEmailInput): MailInput {
  const lines = [
    `Hi ${i.firstName},`,
    `We received a request to reset your Aurelia password.`,
    `<a href="${i.resetUrl}" style="color:#6b4df6">Click here to reset your password</a>`,
    `This link expires in 1 hour and can be used once.`,
    `If you didn't request this, you can safely ignore this email.`,
  ];
  const text = `Hi ${i.firstName},

We received a request to reset your Aurelia password.
Reset it here: ${i.resetUrl}

This link expires in 1 hour and can be used once.
If you didn't request this, you can safely ignore this email.
Aurelia`;
  return {
    to: i.email,
    subject: "Reset your Aurelia password",
    html: shell("Password reset", lines),
    text,
  };
}
