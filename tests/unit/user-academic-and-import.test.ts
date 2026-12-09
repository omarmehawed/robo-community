import { describe, expect, it } from "vitest";
import {
  ACADEMIC_YEAR_OPTIONS,
  FACULTIES_AND_DEPARTMENTS,
  getDepartmentsForFaculty,
  isValidAcademicYear,
  isValidFacultyDepartment,
} from "@/modules/admin/constants/academic";

describe("Student Academic Faculties, Departments & Years", () => {
  it("defines the 4 academic years", () => {
    expect(ACADEMIC_YEAR_OPTIONS.map((y) => y.value)).toEqual([
      "FIRST_YEAR",
      "SECOND_YEAR",
      "THIRD_YEAR",
      "FOURTH_YEAR",
    ]);
    expect(isValidAcademicYear("FIRST_YEAR")).toBe(true);
    expect(isValidAcademicYear("FOURTH_YEAR")).toBe(true);
    expect(isValidAcademicYear("FIFTH_YEAR")).toBe(false);
  });

  it("defines both faculties and their exact departments", () => {
    expect(FACULTIES_AND_DEPARTMENTS).toHaveLength(2);

    const industryDepts = getDepartmentsForFaculty("Faculty of Industry and Energy Technology").map(
      (d) => d.value,
    );
    expect(industryDepts).toEqual([
      "Information Technology",
      "Railway Technology",
      "Tractors and Agricultural Equipment Technology",
      "Spinning and Textile Technology",
      "Food Industries Technology",
    ]);

    const healthDepts = getDepartmentsForFaculty("Faculty of Health Sciences Technology").map(
      (d) => d.value,
    );
    expect(healthDepts).toEqual([
      "Pharmaceutical Industries Technology",
      "Health Information Management Technology",
      "Healthcare Technology",
      "Dental Prosthetics Technology",
    ]);

    expect(getDepartmentsForFaculty("UNKNOWN")).toEqual([]);
  });

  it("validates dependent faculty-department pairs and rejects cross-faculty mismatches", () => {
    expect(
      isValidFacultyDepartment(
        "Faculty of Industry and Energy Technology",
        "Information Technology",
      ),
    ).toBe(true);
    expect(
      isValidFacultyDepartment(
        "Faculty of Health Sciences Technology",
        "Pharmaceutical Industries Technology",
      ),
    ).toBe(true);
    expect(
      isValidFacultyDepartment(
        "Faculty of Industry and Energy Technology",
        "Pharmaceutical Industries Technology",
      ),
    ).toBe(false);
    expect(
      isValidFacultyDepartment("Faculty of Health Sciences Technology", "Information Technology"),
    ).toBe(false);
    expect(isValidFacultyDepartment("UNKNOWN", "Information Technology")).toBe(false);
  });
});
