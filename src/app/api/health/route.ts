import { jsonSuccess, withRouteHandler } from "@/lib/http";
import { getHealthReport } from "@/modules/health";

export const dynamic = "force-dynamic";

export const GET = withRouteHandler(async () => {
  const report = await getHealthReport();
  const status = report.status === "ok" ? 200 : 503;
  return jsonSuccess(report, { status });
});
