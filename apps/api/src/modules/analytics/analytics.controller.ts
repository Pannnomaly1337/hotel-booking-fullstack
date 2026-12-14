import { Controller, Get, Query } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { AnalyticsService } from "./analytics.service";
import { AnalyticsQueryDto } from "./dto/analytics-query.dto";

@Roles("manager", "admin")
@Controller("analytics")
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get()
  async overview(@Query() query: AnalyticsQueryDto) {
    return { success: true, data: await this.analytics.overview(query) };
  }

  @Get("operations")
  async operations() {
    return { success: true, data: await this.analytics.operations() };
  }
}
