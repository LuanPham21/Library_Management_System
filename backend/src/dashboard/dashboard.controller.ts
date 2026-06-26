import { Controller, Get } from '@nestjs/common';

import { DashboardService } from './dashboard.service';
import type { Profile } from 'src/common/types/profile.type';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  getStats(@CurrentUser() user: Profile) {
    return this.dashboardService.getStats(user);
  }

  @Get('top-books')
  getTopBooks() {
    return this.dashboardService.getTopBooks();
  }

  @Get('top-categories')
  getTopCategories() {
    return this.dashboardService.getTopCategories();
  }

  @Roles('Admin')
  @Get('recent-borrows')
  getRecentBorrows() {
    return this.dashboardService.getRecentBorrows();
  }
}
