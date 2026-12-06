"use client";

import { AlertCircle, Bell, CheckCircle2, FolderOpen, Info, ShieldAlert } from "lucide-react";
import { Grid, Stack } from "@/components/layouts";
import { EmptyState, SectionHeader } from "@/components/shared";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  Progress,
  Separator,
  Skeleton,
  Spinner,
  Tooltip,
  useToast,
} from "@/components/ui";

export function FeedbackStatesSection({ dir }: { dir: "ltr" | "rtl" }) {
  const isRtl = dir === "rtl";
  const { notify } = useToast();

  return (
    <Stack gap="section">
      {/* 15, 16, 17. Badges, Alerts, Toasts */}
      <section aria-labelledby="section-feedback">
        <SectionHeader
          title={isRtl ? "15–17. الشارات والتنبيهات والإشعارات" : "15–17. Badges, Alerts & Toasts"}
          description={
            isRtl
              ? "لا تعتمد الحالات على اللون وحده بل تقترن بأيقونات ونصوص واضحة."
              : "Status feedback always pairs semantic color tokens with icons and clear text."
          }
        />

        <Card className="mt-4">
          <CardContent className="flex flex-col gap-5 pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{isRtl ? "محايد" : "Neutral"}</Badge>
              <Badge variant="primary">{isRtl ? "أساسي" : "Primary"}</Badge>
              <Badge variant="accent">{isRtl ? "مميز" : "Accent"}</Badge>
              <Badge variant="success" icon={<CheckCircle2 className="h-3 w-3" />}>
                {isRtl ? "مكتمل" : "Verified"}
              </Badge>
              <Badge variant="warning" icon={<ShieldAlert className="h-3 w-3" />}>
                {isRtl ? "قيد المراجعة" : "Pending"}
              </Badge>
              <Badge variant="danger" icon={<AlertCircle className="h-3 w-3" />}>
                {isRtl ? "خطأ" : "Failed"}
              </Badge>
              <Badge variant="info" icon={<Info className="h-3 w-3" />}>
                {isRtl ? "معلومة" : "Info"}
              </Badge>
            </div>

            <Grid cols={2} gap="small">
              <Alert variant="info" title={isRtl ? "معلومة" : "Information"}>
                {isRtl ? "تم تهيئة نظام التصميم بنجاح." : "Design tokens are loaded centrally."}
              </Alert>
              <Alert variant="success" title={isRtl ? "عملية ناجحة" : "Operation Succeeded"}>
                {isRtl ? "تم حفظ التغييرات بدون أخطاء." : "Changes verified against WCAG 2.2 AA."}
              </Alert>
              <Alert variant="warning" title={isRtl ? "تنبيه" : "Attention Needed"}>
                {isRtl
                  ? "الهوية اللونية لا تزال بانتظار الاعتماد."
                  : "Final brand palette awaits owner approval."}
              </Alert>
              <Alert variant="danger" title={isRtl ? "فشل العملية" : "Action Failed"}>
                {isRtl
                  ? "تعذر إكمال الطلب، حاول مرة أخرى."
                  : "Unable to complete request. Please retry."}
              </Alert>
            </Grid>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leadingIcon={<Bell className="h-4 w-4" />}
                onClick={() =>
                  notify({
                    variant: "success",
                    title: isRtl ? "تم إرسال الإشعار" : "Toast notification triggered",
                    description: isRtl
                      ? "تظهر الإشعارات في الزاوية النهائية وفق اتجاه الصفحة."
                      : "Positioned at inline-end with accessible live region.",
                  })
                }
              >
                {isRtl ? "عرض إشعار نجاح" : "Trigger Success Toast"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  notify({
                    variant: "danger",
                    title: isRtl ? "تنبيه خطأ" : "Error Toast Example",
                    description: isRtl
                      ? "مثال لإشعار خطأ قابل للإغلاق."
                      : "Dismissible alert notification.",
                  })
                }
              >
                {isRtl ? "عرض إشعار خطأ" : "Trigger Error Toast"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <Separator />

      {/* 18 & 19. Loading & Empty States */}
      <section aria-labelledby="section-states">
        <SectionHeader
          title={
            isRtl
              ? "18–19. حالات التحميل والحالات الفارغة"
              : "18–19. Loading Indicators & Empty States"
          }
        />
        <Grid cols={2} gap="medium" className="mt-4">
          <Card>
            <CardContent className="flex flex-col gap-5 pt-5">
              <Progress value={68} label={isRtl ? "تقدم التهيئة" : "Calibration Progress"} />
              <div className="flex items-center gap-4">
                <Spinner size="sm" />
                <Spinner size="md" />
                <Spinner size="lg" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <EmptyState
            icon={<FolderOpen className="h-5 w-5" />}
            title={isRtl ? "لا توجد عناصر بعد" : "No items yet"}
            description={
              isRtl
                ? "الحالة الفارغة توضّح غياب البيانات دون الإيحاء بوجود خطأ."
                : "Empty states communicate absence of data calmly without implying an error."
            }
            action={<Button size="sm">{isRtl ? "إضافة عنصر" : "Create item"}</Button>}
          />
        </Grid>
      </section>

      <Separator />

      {/* 20 & 21. Shared Primitives, Responsive Grid & RTL/LTR Verification */}
      <section aria-labelledby="section-shared">
        <SectionHeader
          title={
            isRtl
              ? "20–21. الاستجابة، المكونات المشتركة، ومقارنة RTL/LTR"
              : "20–21. Responsive Behavior, Shared Primitives & RTL/LTR"
          }
          description={
            isRtl
              ? "استخدم زر التبديل في الشريط العلوي لمقارنة الاتجاهين العربي والإنجليزي."
              : "Use the top toolbar toggle to switch between English (LTR) and Arabic (RTL) live."
          }
        />

        <Grid cols={2} gap="medium" className="mt-4">
          <Card>
            <CardContent className="pt-5">
              <div className="mb-4 flex items-center gap-3">
                <Avatar alt="Engineer Avatar" fallback="RO" size="sm" />
                <Avatar alt="Engineer Avatar" fallback="RB" size="md" />
                <Avatar alt="Engineer Avatar" fallback="EN" size="lg" />
                <Tooltip
                  content={isRtl ? "تلميح متاح بلوحة المفاتيح" : "Accessible keyboard tooltip"}
                >
                  <Button variant="outline" size="sm">
                    {isRtl ? "مرّر أو ركّز" : "Hover / Focus Tooltip"}
                  </Button>
                </Tooltip>
              </div>

              <Accordion type="single" collapsible>
                <AccordionItem value="item-1">
                  <AccordionTrigger>
                    {isRtl ? "كيف يتم دعم RTL تلقائياً؟" : "How is RTL supported automatically?"}
                  </AccordionTrigger>
                  <AccordionContent>
                    {isRtl
                      ? "تعتمد المكونات على الخصائص المنطقية مثل ms و pe و start و end مع Radix DirectionProvider."
                      : "All components use logical CSS utilities (ms-*, pe-*, start-*, end-*) paired with Radix Direction.Provider."}
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                  <AccordionTrigger>
                    {isRtl
                      ? "هل توجد صفحات أعمال في المرحلة الثانية؟"
                      : "Are business pages built in Phase 2?"}
                  </AccordionTrigger>
                  <AccordionContent>
                    {isRtl
                      ? "لا، المرحلة الثانية مخصصة لنظام التصميم والمكونات الأساسية فقط."
                      : "No — Phase 2 delivers reusable visual foundations only. Business modules follow in later phases."}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-3 pt-5">
              <p className="type-label">
                {isRtl ? "مقارنة المحتوى المختلط (عربي + إنجليزي)" : "Mixed-Language Content Check"}
              </p>
              <div
                dir="ltr"
                className="border-border-subtle bg-surface-secondary rounded-md border p-3 text-start"
              >
                <p className="type-caption text-muted-foreground font-semibold">LTR (English)</p>
                <p className="type-body-sm mt-1">
                  ROBO Core Tech · STM32F4 + ROS 2 · <code>GET /api/health</code> · 1,250 pts
                </p>
              </div>
              <div
                dir="rtl"
                className="border-border-subtle bg-surface-secondary rounded-md border p-3 text-start"
              >
                <p className="type-caption text-muted-foreground font-semibold">RTL (العربية)</p>
                <p className="type-body-sm mt-1">
                  لجنة Core Tech في ROBO · تطوير أنظمة <span dir="ltr">STM32F4</span> و{" "}
                  <span dir="ltr">ROS 2</span> · النقاط: ١٬٢٥٠
                </p>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </section>
    </Stack>
  );
}
