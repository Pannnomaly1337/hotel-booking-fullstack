import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";

export interface MailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    const key = this.config.get<string>("RESEND_API_KEY") ?? "";
    this.from =
      this.config.get<string>("MAIL_FROM") ??
      "Aurelia <onboarding@resend.dev>";
    this.resend = key ? new Resend(key) : null;
    if (!this.resend) {
      this.logger.warn(
        "RESEND_API_KEY not set — emails are logged to console, not sent (dev mode)",
      );
    }
  }

  send(input: MailInput): void {
    void this.deliver(input).catch((e) =>
      this.logger.error(`Email to ${input.to} failed: ${String(e)}`),
    );
  }

  private async deliver(input: MailInput): Promise<void> {
    if (!this.resend) {
      this.logger.log(
        `[DEV EMAIL] to=${input.to} · subject="${input.subject}"`,
      );
      return;
    }
    await this.resend.emails.send({
      from: this.from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
  }
}
