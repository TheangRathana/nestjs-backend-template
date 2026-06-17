import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService as SendgridMailService } from '@sendgrid/mail';

type SendGridResponseError = {
  message?: string;
  field?: string;
  help?: string;
};

type SendGridErrorLike = Error & {
  code?: number | string;
  response?: {
    statusCode?: number;
    body?: {
      errors?: SendGridResponseError[];
    };
  };
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly sgMail = new SendgridMailService();
  private readonly from: string;
  private readonly logoUrl?: string;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('SENDGRID_API_KEY');
    const from = this.config.get<string>('MAIL_FROM');
    const logoUrl = this.config.get<string>('MAIL_LOGO_URL');

    if (!apiKey) {
      throw new Error('SENDGRID_API_KEY is missing');
    }

    if (!from) {
      throw new Error('MAIL_FROM is missing');
    }

    this.sgMail.setApiKey(apiKey);
    this.from = from;
    this.logoUrl = logoUrl || undefined;
  }

  async sendVerifyEmail(to: string, verifyUrl: string, expiresAt: Date) {
    const subject = 'Verify your email';
    const expiresAtLabel = this.formatUtcPlus7DateTime(expiresAt);
    const text = [
      'Welcome to BHub.',
      '',
      'Please verify your email address to finish setting up your account.',
      '',
      `Verification link: ${verifyUrl}`,
      `This link expires on ${expiresAtLabel}.`,
      '',
      'If the button or link does not open, copy and paste the full URL into your browser.',
      'If you did not create this account, you can safely ignore this email.',
    ].join('\n');
    const html = `
      <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
        ${this.renderBrandImage()}
        <p style="margin: 0 0 16px;">Welcome to BHub.</p>
        <p style="margin: 0 0 16px;">
          Please verify your email address to finish setting up your account.
        </p>
        <p style="margin: 0 0 20px;">
          <a
            href="${verifyUrl}"
            style="display: inline-block; padding: 12px 20px; background: #111827; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;"
          >
            Verify Email
          </a>
        </p>
        <p style="margin: 0 0 12px;">
          This verification link expires on <strong>${expiresAtLabel}</strong>.
        </p>
        <p style="margin: 0 0 12px;">
          If the button does not work, copy and paste this link into your browser:
        </p>
        <p style="margin: 0 0 16px; word-break: break-all;">
          <a href="${verifyUrl}">${verifyUrl}</a>
        </p>
        <p style="margin: 0;">
          If you did not create this account, you can safely ignore this email.
        </p>
      </div>
    `;

    await this.sendEmail('verification', { to, subject, text, html });
  }

  async sendForgotPasswordEmail(to: string, resetUrl: string, expiresAt: Date) {
    const subject = 'Reset your password';
    const expiresAtLabel = this.formatUtcPlus7DateTime(expiresAt);
    const text = [
      'We received a request to reset your BHub account password.',
      '',
      'Use the link below to choose a new password.',
      '',
      `Password reset link: ${resetUrl}`,
      `This link expires on ${expiresAtLabel}.`,
      '',
      'If the button or link does not open, copy and paste the full URL into your browser.',
      'If you did not request a password reset, you can ignore this email and your password will stay the same.',
    ].join('\n');
    const html = `
      <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
        ${this.renderBrandImage()}
        <p style="margin: 0 0 16px;">
          We received a request to reset your BHub account password.
        </p>
        <p style="margin: 0 0 16px;">
          Use the button below to choose a new password.
        </p>
        <p style="margin: 0 0 20px;">
          <a
            href="${resetUrl}"
            style="display: inline-block; padding: 12px 20px; background: #111827; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;"
          >
            Reset Password
          </a>
        </p>
        <p style="margin: 0 0 12px;">
          This password reset link expires on <strong>${expiresAtLabel}</strong>.
        </p>
        <p style="margin: 0 0 12px;">
          If the button does not work, copy and paste this link into your browser:
        </p>
        <p style="margin: 0 0 16px; word-break: break-all;">
          <a href="${resetUrl}">${resetUrl}</a>
        </p>
        <p style="margin: 0;">
          If you did not request a password reset, you can ignore this email and your password will stay the same.
        </p>
      </div>
    `;

    await this.sendEmail('password reset', { to, subject, text, html });
  }

  async sendReferralVerificationUpdateEmail(
    to: string,
    fullName: string,
    verifiedAccounts: string[],
    rejectedAccounts: string[] = [],
  ) {
    const subject = 'Referral Account Verification Update';

    const verifiedList = verifiedAccounts.map((a) => `  - ${a}`).join('\n');
    const rejectedText =
      rejectedAccounts.length
        ? [
            '',
            'The following account(s) could not be verified:',
            '',
            rejectedAccounts.map((a) => `  - ${a}`).join('\n'),
          ].join('\n')
        : '';

    const text = [
      `Dear ${fullName},`,
      '',
      'We have reviewed your submitted referral account information.',
      '',
      'The following account(s) have been verified under our referral:',
      '',
      verifiedList,
      rejectedText,
      '',
      'Thank you for submitting your referral information.',
      '',
      'Best regards,',
      'BHub Team',
    ].join('\n');

    const verifiedAccountsHtml = verifiedAccounts
      .map(
        (a) =>
          `<li style="margin: 0 0 6px; font-family: monospace; font-size: 14px;">${a}</li>`,
      )
      .join('');

    const rejectedSectionHtml =
      rejectedAccounts.length
        ? `
        <p style="margin: 20px 0 8px; font-weight: 600; color: #dc2626;">
          The following account(s) could not be verified:
        </p>
        <ul style="margin: 0 0 16px; padding-left: 20px;">
          ${rejectedAccounts
            .map(
              (a) =>
                `<li style="margin: 0 0 6px; font-family: monospace; font-size: 14px;">${a}</li>`,
            )
            .join('')}
        </ul>`
        : '';

    const html = `
      <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
        ${this.renderBrandImage()}
        <p style="margin: 0 0 16px;">Dear <strong>${fullName}</strong>,</p>
        <p style="margin: 0 0 16px;">
          We have reviewed your submitted referral account information.
        </p>
        <p style="margin: 0 0 8px; font-weight: 600;">
          The following account(s) have been verified under our referral:
        </p>
        <ul style="margin: 0 0 16px; padding-left: 20px;">
          ${verifiedAccountsHtml}
        </ul>
        ${rejectedSectionHtml}
        <p style="margin: 20px 0 4px;">
          Thank you for submitting your referral information.
        </p>
        <p style="margin: 0 0 4px;">Best regards,</p>
        <p style="margin: 0; font-weight: 600;">BHub Team</p>
      </div>
    `;

    await this.sendEmail('referral verification update', {
      to,
      subject,
      text,
      html,
    });
  }

  private async sendEmail(
    kind: 'verification' | 'password reset' | 'referral verification update',
    payload: {
      to: string;
      subject: string;
      text: string;
      html: string;
    },
  ) {
    try {
      await this.sgMail.send({
        ...payload,
        from: this.from,
      });
    } catch (error) {
      const details = this.extractErrorDetails(error);

      this.logger.error(
        `SendGrid ${kind} email failed: ${JSON.stringify({
          to: payload.to,
          subject: payload.subject,
          ...details,
        })}`,
      );

      throw new InternalServerErrorException({
        code: 'EMAIL_DELIVERY_FAILED',
        message: `Unable to send ${kind} email`,
      });
    }
  }

  private extractErrorDetails(error: unknown) {
    const sendGridError = error as SendGridErrorLike;
    const providerErrors = sendGridError?.response?.body?.errors?.map(
      (item) => ({
        message: item.message,
        field: item.field,
        help: item.help,
      }),
    );

    return {
      code: sendGridError?.code,
      statusCode: sendGridError?.response?.statusCode,
      message:
        error instanceof Error ? error.message : 'Unknown SendGrid error',
      ...(providerErrors?.length ? { providerErrors } : {}),
    };
  }

  private formatUtcPlus7DateTime(value: Date) {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Phnom_Penh',
    }).format(value);
  }

  private renderBrandImage() {
    if (!this.logoUrl) {
      return '';
    }

    return `
      <div style="margin: 0 0 24px; text-align: center;">
        <img
          src="${this.logoUrl}"
          alt="BHub"
          style="max-width: 160px; width: 100%; height: auto; display: inline-block;"
        />
      </div>
    `;
  }
}
