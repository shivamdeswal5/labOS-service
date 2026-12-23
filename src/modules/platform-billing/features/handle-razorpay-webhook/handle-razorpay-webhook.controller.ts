import {
  Body,
  Controller,
  Headers,
  Post,
  Req,
  UnauthorizedException,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { HandleRazorpayWebhookHandler } from './handle-razorpay-webhook.handler';
import { HandleRazorpayWebhookCommand } from './handle-razorpay-webhook.command';
import { Public } from 'src/modules/shared/decorators/public.decorator';

@Controller('billing/webhooks')
export class HandleRazorpayWebhookController {
  constructor(private readonly handler: HandleRazorpayWebhookHandler) {}

  @Public()
  @Post('razorpay')
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string,
    @Body() body: Record<string, unknown>,
  ) {
    if (!signature) {
      throw new UnauthorizedException('Missing x-razorpay-signature header');
    }

    // The signature covers the exact bytes Razorpay sent. Re-serialising the parsed body would produce different
    // bytes, so a missing raw body is a server misconfiguration (NestFactory needs `rawBody: true`), not a fallback case.
    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new Error('Raw request body is unavailable; enable rawBody in NestFactory.create');
    }

    return this.handler.execute(
      new HandleRazorpayWebhookCommand(rawBody, signature, body),
    );
  }
}
