export const ACADEMIC_YEAR_OPTIONS = [
  { value: "FIRST_YEAR", labelEn: "First Year", labelAr: "الفرقة الأولى" },
  { value: "SECOND_YEAR", labelEn: "Second Year", labelAr: "الفرقة الثانية" },
  { value: "THIRD_YEAR", labelEn: "Third Year", labelAr: "الفرقة الثالثة" },
  { value: "FOURTH_YEAR", labelEn: "Fourth Year", labelAr: "الفرقة الرابعة" },
] as const;

export type AcademicYearValue = (typeof ACADEMIC_YEAR_OPTIONS)[number]["value"];

export interface FacultyDefinition {
  value: string;
  labelEn: string;
  labelAr: string;
  departments: readonly { value: string; labelEn: string; labelAr: string }[];
}

export const FACULTIES_AND_DEPARTMENTS: readonly FacultyDefinition[] = [
  {
    value: "Faculty of Industry and Energy Technology",
    labelEn: "Faculty of Industry and Energy Technology",
    labelAr: "كلية تكنولوجيا الصناعة والطاقة",
    departments: [
      {
        value: "Information Technology",
        labelEn: "Information Technology",
        labelAr: "تكنولوجيا المعلومات",
      },
      {
        value: "Railway Technology",
        labelEn: "Railway Technology",
        labelAr: "تكنولوجيا السكك الحديدية",
      },
      {
        value: "Tractors and Agricultural Equipment Technology",
        labelEn: "Tractors and Agricultural Equipment Technology",
        labelAr: "تكنولوجيا الجرارات والمعدات الزراعية",
      },
      {
        value: "Spinning and Textile Technology",
        labelEn: "Spinning and Textile Technology",
        labelAr: "تكنولوجيا الغزل والنسيج",
      },
      {
        value: "Food Industries Technology",
        labelEn: "Food Industries Technology",
        labelAr: "تكنولوجيا الصناعات الغذائية",
      },
    ],
  },
  {
    value: "Faculty of Health Sciences Technology",
    labelEn: "Faculty of Health Sciences Technology",
    labelAr: "كلية تكنولوجيا العلوم الصحية",
    departments: [
      {
        value: "Pharmaceutical Industries Technology",
        labelEn: "Pharmaceutical Industries Technology",
        labelAr: "تكنولوجيا الصناعات الدوائية",
      },
      {
        value: "Health Information Management Technology",
        labelEn: "Health Information Management Technology",
        labelAr: "تكنولوجيا إدارة المعلومات الصحية",
      },
      {
        value: "Healthcare Technology",
        labelEn: "Healthcare Technology",
        labelAr: "تكنولوجيا الرعاية الصحية",
      },
      {
        value: "Dental Prosthetics Technology",
        labelEn: "Dental Prosthetics Technology",
        labelAr: "تكنولوجيا تركيبات الأسنان",
      },
    ],
  },
] as const;

export function getDepartmentsForFaculty(faculty: string | null | undefined) {
  const found = FACULTIES_AND_DEPARTMENTS.find((f) => f.value === faculty);
  return found ? found.departments : [];
}

export function isValidAcademicYear(value: string | null | undefined): boolean {
  if (!value) return true;
  return ACADEMIC_YEAR_OPTIONS.some((y) => y.value === value);
}

export function isValidFacultyDepartment(
  faculty: string | null | undefined,
  department: string | null | undefined,
): boolean {
  if (!faculty && !department) return true;
  if (!faculty) return false;
  const fac = FACULTIES_AND_DEPARTMENTS.find((f) => f.value === faculty);
  if (!fac) return false;
  if (!department) return true;
  return fac.departments.some((d) => d.value === department);
}
