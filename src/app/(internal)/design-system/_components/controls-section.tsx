"use client";

import { ArrowRight, Cpu, Mail, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Grid, Stack } from "@/components/layouts";
import { SectionHeader } from "@/components/shared";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  FormField,
  Input,
  MultiSelect,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  StatCard,
  Switch,
  Textarea,
} from "@/components/ui";

const DEMO_OPTIONS = [
  { value: "embedded", label: "Embedded Systems" },
  { value: "ros", label: "ROS 2 & Autonomy" },
  { value: "pcb", label: "PCB & Electronics" },
  { value: "vision", label: "Computer Vision" },
] as const;

export function ControlsSection({ dir }: { dir: "ltr" | "rtl" }) {
  const isRtl = dir === "rtl";
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [comboVal, setComboVal] = useState("embedded");
  const [multiVals, setMultiVals] = useState<string[]>(["embedded", "ros"]);
  const [radioVal, setRadioVal] = useState("standard");
  const [switchOn, setSwitchOn] = useState(true);

  return (
    <Stack gap="section">
      {/* 7. Buttons */}
      <section aria-labelledby="section-buttons">
        <SectionHeader
          title={isRtl ? "7. الأزرار" : "7. Buttons"}
          description={
            isRtl
              ? "ستة أنماط وأربعة أحجام وحالات التحميل والتعطيل والأيقونات."
              : "Six variants, four sizes, icon support, disabled, and loading states that block double-submission."
          }
        />
        <Card className="mt-4">
          <CardContent className="flex flex-col gap-5 pt-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary">{isRtl ? "أساسي" : "Primary"}</Button>
              <Button variant="secondary">{isRtl ? "ثانوي" : "Secondary"}</Button>
              <Button variant="outline">{isRtl ? "إطار" : "Outline"}</Button>
              <Button variant="ghost">{isRtl ? "شفاف" : "Ghost"}</Button>
              <Button variant="destructive" leadingIcon={<Trash2 className="h-4 w-4" />}>
                {isRtl ? "حذف" : "Destructive"}
              </Button>
              <Button
                variant="link"
                trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              >
                {isRtl ? "رابط" : "Link action"}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button size="sm">{isRtl ? "صغير" : "Small"}</Button>
              <Button size="md">{isRtl ? "متوسط" : "Medium"}</Button>
              <Button size="lg">{isRtl ? "كبير" : "Large"}</Button>
              <Button size="icon" aria-label="Add item">
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                loading={loadingDemo}
                loadingText={isRtl ? "جاري التنفيذ..." : "Submitting..."}
                onClick={() => {
                  setLoadingDemo(true);
                  setTimeout(() => setLoadingDemo(false), 1200);
                }}
              >
                {isRtl ? "اختبار التحميل" : "Test Loading"}
              </Button>
              <Button disabled>{isRtl ? "معطّل" : "Disabled"}</Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <Separator />

      {/* 8. Inputs & Forms */}
      <section aria-labelledby="section-inputs">
        <SectionHeader
          title={isRtl ? "8. حقول الإدخال والنماذج" : "8. Inputs & Form Architecture"}
          description={
            isRtl
              ? "دعم كامل للتسميات والنصوص المساعدة وحالات الخطأ وإظهار كلمة المرور."
              : "Consistent labels, required indicators, help text, accessible validation errors, and password toggle."
          }
        />
        <Card className="mt-4">
          <CardContent className="pt-5">
            <Grid cols={2} gap="medium">
              <FormField
                id="demo-text"
                label={isRtl ? "الاسم الكامل" : "Full Name"}
                required
                helpText={
                  isRtl
                    ? "يدعم النص العربي والإنجليزي المختلط."
                    : "Supports mixed Arabic & English text."
                }
              >
                <Input id="demo-text" placeholder={isRtl ? "أدخل الاسم..." : "e.g. Omar Hassan"} />
              </FormField>

              <FormField id="demo-email" label={isRtl ? "البريد الإلكتروني" : "Email Address"}>
                <Input
                  id="demo-email"
                  type="email"
                  leadingIcon={<Mail className="h-4 w-4" />}
                  placeholder="engineer@robo.org"
                />
              </FormField>

              <FormField
                id="demo-password"
                label={isRtl ? "كلمة المرور" : "Password"}
                helpText={
                  isRtl
                    ? "جرّب زر إظهار/إخفاء كلمة المرور."
                    : "Toggle visibility with accessible button."
                }
              >
                <Input id="demo-password" type="password" defaultValue="robo-prototype-2026" />
              </FormField>

              <FormField
                id="demo-error"
                label={isRtl ? "حقل به خطأ تحقق" : "Validation Error State"}
                error={
                  isRtl ? "هذا الحقل مطلوب للمتابعة." : "This field is required before submitting."
                }
              >
                <Input id="demo-error" error defaultValue="invalid-input" />
              </FormField>

              <FormField id="demo-search" label={isRtl ? "بحث" : "Search Input"}>
                <Input
                  id="demo-search"
                  type="search"
                  placeholder={isRtl ? "ابحث في المكونات..." : "Search components..."}
                />
              </FormField>

              <FormField
                id="demo-number"
                label={isRtl ? "رقم (للقراءة فقط)" : "Number (Read-only)"}
              >
                <Input id="demo-number" type="number" readOnly value={42} />
              </FormField>
            </Grid>

            <div className="mt-4">
              <FormField id="demo-textarea" label={isRtl ? "ملاحظات تقنية" : "Technical Notes"}>
                <Textarea
                  id="demo-textarea"
                  placeholder={
                    isRtl ? "اكتب ملاحظاتك هنا..." : "Describe specifications or notes..."
                  }
                />
              </FormField>
            </div>
          </CardContent>
        </Card>
      </section>

      <Separator />

      {/* 9. Selection Controls */}
      <section aria-labelledby="section-selection">
        <SectionHeader title={isRtl ? "9. عناصر الاختيار" : "9. Selection Controls"} />
        <Card className="mt-4">
          <CardContent className="pt-5">
            <Grid cols={3} gap="medium">
              <FormField id="demo-select" label="Select">
                <Select defaultValue="embedded">
                  <SelectTrigger id="demo-select">
                    <SelectValue placeholder="Choose track" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEMO_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField id="demo-combo" label="Combobox (Searchable)">
                <Combobox options={DEMO_OPTIONS} value={comboVal} onValueChange={setComboVal} />
              </FormField>

              <FormField id="demo-multi" label="Multi-Select Foundation">
                <MultiSelect
                  options={DEMO_OPTIONS}
                  values={multiVals}
                  onValuesChange={setMultiVals}
                />
              </FormField>
            </Grid>

            <Grid cols={3} gap="medium" className="mt-6">
              <div className="flex flex-col gap-2.5">
                <p className="type-label">{isRtl ? "مربعات اختيار" : "Checkboxes"}</p>
                <Checkbox
                  id="chk-1"
                  defaultChecked
                  label={isRtl ? "خيار محدد" : "Checked option"}
                />
                <Checkbox id="chk-2" label={isRtl ? "خيار غير محدد" : "Unchecked option"} />
                <Checkbox id="chk-3" disabled label={isRtl ? "معطّل" : "Disabled option"} />
              </div>

              <div className="flex flex-col gap-2.5">
                <p className="type-label">{isRtl ? "مجموعة اختيارات" : "Radio Group"}</p>
                <RadioGroup value={radioVal} onValueChange={setRadioVal}>
                  <RadioGroupItem
                    id="rad-1"
                    value="standard"
                    label={isRtl ? "قياسي" : "Standard"}
                  />
                  <RadioGroupItem id="rad-2" value="compact" label={isRtl ? "مضغوط" : "Compact"} />
                </RadioGroup>
              </div>

              <div className="flex flex-col gap-2.5">
                <p className="type-label">{isRtl ? "مفاتيح تبديل" : "Switches"}</p>
                <Switch
                  id="sw-1"
                  checked={switchOn}
                  onCheckedChange={setSwitchOn}
                  label={isRtl ? "تفعيل الإشعارات" : "Enable alerts"}
                />
                <Switch id="sw-2" disabled label={isRtl ? "مفتاح معطّل" : "Disabled switch"} />
              </div>
            </Grid>
          </CardContent>
        </Card>
      </section>

      <Separator />

      {/* 10. Cards */}
      <section aria-labelledby="section-cards">
        <SectionHeader title={isRtl ? "10. البطاقات" : "10. Cards"} />
        <Grid cols={4} gap="medium" className="mt-4">
          <Card variant="standard">
            <CardHeader>
              <CardTitle>{isRtl ? "بطاقة قياسية" : "Standard Card"}</CardTitle>
              <CardDescription>
                {isRtl ? "حاوية محتوى عامة." : "Default surface elevation."}
              </CardDescription>
            </CardHeader>
            <CardContent className="type-body-sm text-muted-foreground">
              {isRtl ? "مناسبة للأقسام الثابتة." : "Suitable for static content blocks."}
            </CardContent>
          </Card>

          <Card variant="interactive">
            <CardHeader>
              <CardTitle>{isRtl ? "بطاقة تفاعلية" : "Interactive Card"}</CardTitle>
              <CardDescription>
                {isRtl ? "ترتفع عند التمرير." : "Hover elevation feedback."}
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button variant="ghost" size="sm">
                {isRtl ? "تفاصيل" : "Inspect"}
              </Button>
            </CardFooter>
          </Card>

          <Card variant="highlighted">
            <CardHeader>
              <CardTitle>{isRtl ? "بطاقة مميزة" : "Highlighted Card"}</CardTitle>
              <CardDescription>
                {isRtl ? "للعناصر المختارة." : "Accent-framed emphasis."}
              </CardDescription>
            </CardHeader>
          </Card>

          <StatCard
            label={isRtl ? "مؤشر قياسي" : "Metric Primitive"}
            value="98.4%"
            helper={isRtl ? "مثال عام لبطاقة الإحصاءات" : "Generic statistics card"}
            icon={<Cpu className="h-4 w-4" />}
          />
        </Grid>
      </section>
    </Stack>
  );
}
