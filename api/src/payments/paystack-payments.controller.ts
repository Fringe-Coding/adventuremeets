import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  RawBodyRequest,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { Public } from "../auth/decorators/public.decorator";
import { User } from "../auth/decorators/user.decorator";
import { UserProfile } from "../users/dto/user-profile.dto";
import { CreateStitchLinkDto } from "./dto/create-stitch-link.dto";
import { PaystackPaymentsService } from "./paystack-payments.service";

@ApiTags("Payments")
@Controller("payments/paystack")
export class PaystackPaymentsController {
  constructor(private readonly payments: PaystackPaymentsService) {}

  @Public()
  @Get("links/:paymentId")
  getLinkContext(@Param("paymentId", ParseUUIDPipe) paymentId: string) {
    return this.payments.getLinkContext(paymentId);
  }

  @Public()
  @Post("links/:paymentId/verify")
  @HttpCode(200)
  verifyReturnedPayment(@Param("paymentId", ParseUUIDPipe) paymentId: string) {
    return this.payments.verifyReturnedPayment(paymentId);
  }

  @ApiBearerAuth()
  @Post("links")
  createLink(@Body() dto: CreateStitchLinkDto, @User() user?: UserProfile) {
    if (!user) throw new UnauthorizedException();
    return this.payments.createLink(user, dto.meetId, dto.attendeeId);
  }

  @Public()
  @Post("links/:meetCode/:attendeeId([0-9a-fA-F-]{36})")
  createAttendeeLink(
    @Param("meetCode") meetCode: string,
    @Param("attendeeId") attendeeId: string,
  ) {
    return this.payments.createAttendeeLink(meetCode, attendeeId);
  }

  @Public()
  @Post("notify")
  @HttpCode(200)
  notify(@Req() request: RawBodyRequest<Request>) {
    return this.payments.handleNotification(request.rawBody, request.headers);
  }
}
