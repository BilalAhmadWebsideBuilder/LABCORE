"use client";

import { CrudTableModal, type CrudField, type CrudRow } from "@/components/crud/CrudTableModal";

type Department = { id: string; name: string; sort_order: number };
type Test = {
  id: string;
  category_id: string | null;
  code: string;
  name: string;
  description: string | null;
  service_type: string;
  price: number;
  duration_minutes: number;
  turnaround_minutes: number | null;
  preparation_instructions: string | null;
  fasting_required: boolean;
  method: string | null;
  normal_range: string | null;
  patient_visible: boolean;
};

export function CatalogManager({
  departments,
  tests,
  canManage,
}: {
  departments: Department[];
  tests: Test[];
  canManage: boolean;
}) {
  const deptMap = new Map(departments.map((d) => [d.id, d.name]));

  const testColumns = [
    { key: "code", label: "Test code" },
    { key: "name", label: "Test name" },
    { key: "dept", label: "Department" },
    { key: "sample", label: "Sample type" },
    { key: "price", label: "Price (PKR)" },
    {
      key: "tat",
      label: "TAT (hrs)",
      tooltip: "Turnaround time: hours until the report is ready",
    },
  ];

  const testFields: CrudField[] = [
    { name: "code", label: "Test code", required: true },
    { name: "name", label: "Test name", required: true },
    {
      name: "categoryId",
      label: "Department",
      type: "select",
      options: departments.map((d) => ({ value: d.id, label: d.name })),
    },
    {
      name: "serviceType",
      label: "Sample type",
      type: "select",
      options: [
        { value: "laboratory", label: "Blood" },
        { value: "urine", label: "Urine" },
        { value: "stool", label: "Stool" },
        { value: "serum", label: "Serum" },
        { value: "swab", label: "Swab" },
        { value: "other", label: "Other" },
      ],
    },
    { name: "price", label: "Price (PKR)", type: "number", required: true },
    {
      name: "turnaroundMinutes",
      label: "Turnaround (hrs)",
      type: "number",
    },
    {
      name: "fastingRequired",
      label: "Fasting required",
      type: "select",
      options: [
        { value: "false", label: "No" },
        { value: "true", label: "Yes" },
      ],
    },
    { name: "method", label: "Method / analyzer" },
    { name: "normalRange", label: "Normal range" },
    {
      name: "preparationInstructions",
      label: "Patient preparation",
      type: "textarea",
      fullWidth: true,
    },
  ];

  const testRows: CrudRow[] = tests.map((t) => {
    const tatHours = t.turnaround_minutes ? Math.round(t.turnaround_minutes / 60) : 4;
    return {
      id: t.id,
      cells: {
        code: t.code,
        name: t.name,
        dept: t.category_id ? deptMap.get(t.category_id) || "General" : "General",
        sample: t.service_type === "laboratory" ? "Blood" : t.service_type,
        price: `PKR ${t.price.toLocaleString()}`,
        tat: `${tatHours} h`,
      },
      raw: {
        code: t.code,
        name: t.name,
        categoryId: t.category_id || "",
        serviceType: t.service_type,
        price: t.price,
        turnaroundMinutes: tatHours,
        fastingRequired: t.fasting_required ? "true" : "false",
        method: t.method || "",
        normalRange: t.normal_range || "",
        preparationInstructions: t.preparation_instructions || "",
      },
    };
  });

  return (
    <div>
      <CrudTableModal
        title="Tests"
        singular="Test"
        kind="test"
        columns={testColumns}
        fields={testFields}
        rows={testRows}
        canManage={canManage}
      />
    </div>
  );
}
