"use client";

import { ChevronDown, LayoutGrid, PanelRight, Settings, Sliders } from "lucide-react";
import { useState } from "react";
import { Grid, Stack } from "@/components/layouts";
import { SectionHeader } from "@/components/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Pagination,
  Separator,
  SidebarContainer,
  SidebarGroup,
  SidebarItem,
  Stepper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableEmptyState,
  TableHead,
  TableHeader,
  TableLoadingRows,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type SortState,
} from "@/components/ui";

const SAMPLE_ROWS = [
  { id: "MOD-01", name: "Button Primitive", category: "Interactive", status: "Ready" },
  { id: "MOD-02", name: "Data Table Foundation", category: "Data Display", status: "Ready" },
  { id: "MOD-03", name: "RTL Drawer Primitive", category: "Overlay", status: "Ready" },
];

export function OverlaysNavSection({ dir }: { dir: "ltr" | "rtl" }) {
  const isRtl = dir === "rtl";
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState>("asc");
  const [tableMode, setTableMode] = useState<"data" | "loading" | "empty">("data");
  const [activeNav, setActiveNav] = useState("overview");

  const sortedRows = [...SAMPLE_ROWS].sort((a, b) =>
    sort === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
  );

  return (
    <Stack gap="section">
      {/* 11 & 12. Dialogs and Drawers */}
      <section aria-labelledby="section-overlays">
        <SectionHeader
          title={
            isRtl ? "11–12. النوافذ الحوارية والأدراج الجانبية" : "11–12. Dialogs & Side Drawers"
          }
          description={
            isRtl
              ? "إدارة تركيز لوحة المفاتيح وإغلاق عبر Escape ودعم كامل لاتجاه RTL."
              : "Accessible focus trap, Escape handling, scroll lock, and RTL-aware drawer anchoring."
          }
        />
        <Card className="mt-4">
          <CardContent className="flex flex-wrap items-center gap-3 pt-5">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="primary">
                  {isRtl ? "فتح نافذة حوارية" : "Open Modal Dialog"}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {isRtl ? "نافذة حوارية قياسية" : "Standard Modal Dialog"}
                  </DialogTitle>
                  <DialogDescription>
                    {isRtl
                      ? "تُدار حالة التركيز تلقائياً ويمكن إغلاقها بزر Escape."
                      : "Focus is trapped inside and restored to the trigger on close."}
                  </DialogDescription>
                </DialogHeader>
                <p className="type-body-sm text-foreground-secondary">
                  {isRtl
                    ? "هذا محتوى تجريبي لاختبار التنسيق والحواف في الاتجاهين."
                    : "Reusable modal foundation for future forms and detail inspections."}
                </p>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">{isRtl ? "إلغاء" : "Cancel"}</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button variant="primary">{isRtl ? "حفظ" : "Confirm"}</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  {isRtl ? "تأكيد إجراء حساس" : "Open Confirmation Dialog"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {isRtl ? "هل أنت متأكد من المتابعة؟" : "Confirm destructive action"}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {isRtl
                      ? "هذا الحوار يمنع الإغلاق العرضي ويتطلب قراراً صريحاً."
                      : "Alert dialogs require an explicit user choice before closing."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{isRtl ? "تراجع" : "Cancel"}</AlertDialogCancel>
                  <AlertDialogAction destructive>{isRtl ? "تأكيد" : "Continue"}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Drawer>
              <DrawerTrigger asChild>
                <Button variant="outline" leadingIcon={<PanelRight className="h-4 w-4" />}>
                  {isRtl ? "فتح درج جانبي" : "Open Side Drawer"}
                </Button>
              </DrawerTrigger>
              <DrawerContent side="end">
                <DrawerHeader>
                  <DrawerTitle>
                    {isRtl ? "درج جانبي متوافق مع RTL" : "Direction-Aware Drawer"}
                  </DrawerTitle>
                  <DrawerDescription>
                    {isRtl
                      ? "ينزلق من اليسار في العربية ومن اليمين في الإنجليزية."
                      : "Anchors to inline-end (right in LTR, left in RTL)."}
                  </DrawerDescription>
                </DrawerHeader>
                <p className="type-body-sm text-muted-foreground">
                  {isRtl
                    ? "مناسب للتفاصيل السريعة أو الفلاتر على الشاشات الصغيرة."
                    : "Ideal for detail inspectors, filters, and mobile navigation drawers."}
                </p>
              </DrawerContent>
            </Drawer>
          </CardContent>
        </Card>
      </section>

      <Separator />

      {/* 13. Navigation Primitives */}
      <section aria-labelledby="section-nav">
        <SectionHeader title={isRtl ? "13. مكونات التنقل" : "13. Navigation Primitives"} />
        <Grid cols="sidebar-main" gap="medium" className="mt-4">
          <SidebarContainer aria-label="Demo sidebar">
            <SidebarGroup label={isRtl ? "التنقل" : "Primitives"}>
              <SidebarItem
                label={isRtl ? "نظرة عامة" : "Overview"}
                icon={<LayoutGrid className="h-4 w-4" />}
                active={activeNav === "overview"}
                onClick={() => setActiveNav("overview")}
              />
              <SidebarItem
                label={isRtl ? "التحكم" : "Controls"}
                icon={<Sliders className="h-4 w-4" />}
                active={activeNav === "controls"}
                onClick={() => setActiveNav("controls")}
              />
              <SidebarItem
                label={isRtl ? "الإعدادات" : "Settings"}
                icon={<Settings className="h-4 w-4" />}
                active={activeNav === "settings"}
                onClick={() => setActiveNav("settings")}
              />
            </SidebarGroup>
          </SidebarContainer>

          <Card>
            <CardContent className="flex flex-col gap-5 pt-5">
              <Breadcrumbs
                items={[
                  { label: isRtl ? "النظام" : "Design System", href: "#top" },
                  { label: isRtl ? "التنقل" : "Navigation", href: "#section-nav" },
                  { label: isRtl ? "المكونات" : "Primitives" },
                ]}
              />

              <div className="flex flex-wrap items-center gap-3">
                <Tabs defaultValue="tab-1" className="w-full">
                  <TabsList>
                    <TabsTrigger value="tab-1">{isRtl ? "التبويب الأول" : "Overview"}</TabsTrigger>
                    <TabsTrigger value="tab-2">{isRtl ? "التبويب الثاني" : "Specs"}</TabsTrigger>
                    <TabsTrigger value="tab-3">
                      {isRtl ? "التبويب الثالث" : "Accessibility"}
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="tab-1" className="type-body-sm text-muted-foreground">
                    {isRtl
                      ? "التبويبات تدعم التنقل بأسهم لوحة المفاتيح وفق اتجاه الصفحة."
                      : "Tabs support keyboard arrow navigation natively in both LTR and RTL."}
                  </TabsContent>
                  <TabsContent value="tab-2" className="type-body-sm text-muted-foreground">
                    {isRtl
                      ? "تفاصيل تقنية للمكون."
                      : "Token-driven active elevation and subtle border."}
                  </TabsContent>
                  <TabsContent value="tab-3" className="type-body-sm text-muted-foreground">
                    WCAG 2.2 AA · Radix Tabs roving tabindex.
                  </TabsContent>
                </Tabs>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      trailingIcon={<ChevronDown className="h-4 w-4" />}
                    >
                      {isRtl ? "قائمة منسدلة" : "Dropdown Menu"}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuLabel>{isRtl ? "إجراءات" : "Actions"}</DropdownMenuLabel>
                    <DropdownMenuItem>{isRtl ? "نسخ المعرّف" : "Copy token"}</DropdownMenuItem>
                    <DropdownMenuItem>
                      {isRtl ? "تصدير المواصفات" : "Inspect specs"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-danger">
                      {isRtl ? "إعادة ضبط" : "Reset demo"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Stepper
                  steps={[
                    { id: "1", label: isRtl ? "التحليل" : "Audit", status: "completed" },
                    { id: "2", label: isRtl ? "المكونات" : "Library", status: "current" },
                    { id: "3", label: isRtl ? "الاعتماد" : "Approval", status: "upcoming" },
                  ]}
                />
              </div>

              <Pagination
                page={page}
                totalPages={4}
                onPageChange={setPage}
                previousLabel={isRtl ? "السابق" : "Previous"}
                nextLabel={isRtl ? "التالي" : "Next"}
              />
            </CardContent>
          </Card>
        </Grid>
      </section>

      <Separator />

      {/* 14. Data Table Foundation */}
      <section aria-labelledby="section-table">
        <SectionHeader
          title={isRtl ? "14. أساس الجداول وعرض البيانات" : "14. Data Table Foundation"}
          actions={
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant={tableMode === "data" ? "primary" : "outline"}
                onClick={() => setTableMode("data")}
              >
                {isRtl ? "بيانات" : "Data"}
              </Button>
              <Button
                size="sm"
                variant={tableMode === "loading" ? "primary" : "outline"}
                onClick={() => setTableMode("loading")}
              >
                {isRtl ? "تحميل" : "Loading"}
              </Button>
              <Button
                size="sm"
                variant={tableMode === "empty" ? "primary" : "outline"}
                onClick={() => setTableMode("empty")}
              >
                {isRtl ? "فارغ" : "Empty"}
              </Button>
            </div>
          }
        />

        <TableContainer className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{isRtl ? "المعرّف" : "Code"}</TableHead>
                <TableHead
                  sortable
                  sortState={sort}
                  onSort={() => setSort((prev) => (prev === "asc" ? "desc" : "asc"))}
                >
                  {isRtl ? "اسم المكون" : "Component"}
                </TableHead>
                <TableHead>{isRtl ? "التصنيف" : "Category"}</TableHead>
                <TableHead>{isRtl ? "الحالة" : "Status"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableMode === "loading" ? (
                <TableLoadingRows columns={4} rows={3} />
              ) : tableMode === "empty" ? (
                <TableEmptyState
                  colSpan={4}
                  title={isRtl ? "لا توجد سجلات مطابقة" : "No matching records"}
                  description={
                    isRtl
                      ? "جرّب تعديل خيارات التصفية أو إعادة الضبط."
                      : "Adjust your filters or switch back to sample data."
                  }
                  action={
                    <Button size="sm" variant="outline" onClick={() => setTableMode("data")}>
                      {isRtl ? "عرض البيانات" : "Show sample rows"}
                    </Button>
                  }
                />
              ) : (
                sortedRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="type-mono text-muted-foreground">{row.id}</TableCell>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="text-muted-foreground">{row.category}</TableCell>
                    <TableCell>
                      <Badge variant="success">{row.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </section>
    </Stack>
  );
}
