import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { Profile } from '../types/profile.type';

export const CurrentUser = createParamDecorator(
  (_, ctx: ExecutionContext): Profile => {
    const request = ctx.switchToHttp().getRequest<{ user: Profile }>();

    return request.user;
  },
);
