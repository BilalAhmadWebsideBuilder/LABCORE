// Realistic demo content for "Load Demo Data". Deterministic keys => safe to load many times (upsert by demo_key).
// Dates are RELATIVE to "today" so charts, stock alerts and expiry warnings always look alive.
export type DemoDept = { key: string; name: string; note: string };
export type DemoTest = { code: string; name: string; dept: string; price: number; etaHours: number; sample: string; description: string; fasting?: boolean };
export type DemoDoctor = { key: string; name: string; clinic: string; specialty: string; phone: string; commissionPct: number };
export type DemoPatient = { key: string; name: string; gender: "Male" | "Female"; age: number; phone: string; email?: string; address: string; blood?: string; category: "Walk-in" | "Referred"; doctor?: string; clinical?: string; emergency?: string };
export type DemoReagent = { key: string; name: string; qty: number; reorder: number; expiresInDays: number; supplier: string; unitPrice: number; storage: string };
export type DemoExpense = { key: string; daysAgo: number; category: string; note: string; amount: number; via: "Cash" | "Bank" | "Card" };
export type DemoInvoice = { key: string; daysAgo: number; hour: number; patient: string; tests: string[]; discountPct: number; paidPct: number; method: "Cash" | "Card" | "Online" | "Credit" };

export const DEMO_DEPARTMENTS: DemoDept[] = [
  { key: "hematology", name: "Hematology", note: "Blood counts and coagulation" },
  { key: "biochemistry", name: "Biochemistry", note: "Chemistry panels and metabolic tests" },
  { key: "immunology", name: "Immunology", note: "Hormones, vitamins and inflammatory markers" },
  { key: "clinical-pathology", name: "Clinical Pathology", note: "Urine, stool and body-fluid examinations" },
  { key: "microbiology", name: "Microbiology", note: "Cultures and sensitivity" },
  { key: "serology", name: "Serology", note: "Infectious-disease screening" },
];

const t = (code: string, name: string, dept: string, price: number, etaHours: number, sample: string, description: string, fasting = false): DemoTest =>
  ({ code, name, dept, price, etaHours, sample, description, fasting });
export const DEMO_TESTS: DemoTest[] = [
  t("CBC", "Complete Blood Count (CBC)", "hematology", 800, 4, "Blood (EDTA)", "Red cells, white cells, hemoglobin and platelets"),
  t("ESR", "Erythrocyte Sedimentation Rate (ESR)", "hematology", 300, 2, "Blood (EDTA)", "General marker of inflammation"),
  t("HB", "Hemoglobin (Hb)", "hematology", 250, 1, "Blood (EDTA)", "Oxygen-carrying protein level"),
  t("PLT", "Platelet Count", "hematology", 300, 2, "Blood (EDTA)", "Clotting cells count"),
  t("BG", "Blood Group & Rh Factor", "hematology", 300, 1, "Blood (EDTA)", "ABO group and Rh type"),
  t("PTINR", "PT / INR", "hematology", 1200, 4, "Blood (citrate)", "Clotting time, used for blood-thinner monitoring"),
  t("PBF", "Peripheral Blood Film", "hematology", 600, 6, "Blood (EDTA)", "Microscopic review of blood cells"),
  t("LIP", "Lipid Profile", "biochemistry", 1800, 6, "Serum", "Cholesterol, HDL, LDL and triglycerides", true),
  t("LFT", "Liver Function Test (LFT)", "biochemistry", 1500, 6, "Serum", "Bilirubin, ALT, AST, ALP and proteins"),
  t("RFT", "Renal Function Test (RFT)", "biochemistry", 1400, 6, "Serum", "Urea, creatinine and electrolytes"),
  t("FBS", "Blood Glucose Fasting", "biochemistry", 300, 2, "Serum / Fluoride", "Fasting blood sugar", true),
  t("RBS", "Blood Glucose Random", "biochemistry", 250, 1, "Serum / Fluoride", "Random blood sugar"),
  t("HBA1C", "HbA1c", "biochemistry", 1800, 8, "Blood (EDTA)", "Average blood sugar over 3 months"),
  t("UA", "Uric Acid", "biochemistry", 450, 4, "Serum", "Gout and kidney marker"),
  t("CA", "Serum Calcium", "biochemistry", 500, 4, "Serum", "Calcium level"),
  t("ELEC", "Electrolytes (Na, K, Cl)", "biochemistry", 900, 4, "Serum", "Sodium, potassium and chloride"),
  t("ALT", "ALT (SGPT)", "biochemistry", 450, 4, "Serum", "Liver enzyme"),
  t("CREA", "Serum Creatinine", "biochemistry", 400, 4, "Serum", "Kidney function marker"),
  t("TSH", "Thyroid Stimulating Hormone (TSH)", "immunology", 1200, 24, "Serum", "Primary thyroid screening"),
  t("T3", "Triiodothyronine (T3)", "immunology", 900, 24, "Serum", "Active thyroid hormone"),
  t("T4", "Thyroxine (T4)", "immunology", 900, 24, "Serum", "Thyroid hormone"),
  t("TFT", "Thyroid Function Test (TFT)", "immunology", 2800, 24, "Serum", "TSH, T3 and T4 together"),
  t("VITD", "Vitamin D (25-OH)", "immunology", 3500, 48, "Serum", "Vitamin D status"),
  t("B12", "Vitamin B12", "immunology", 2800, 24, "Serum", "B12 level"),
  t("FERR", "Ferritin", "immunology", 1800, 24, "Serum", "Iron stores"),
  t("CRP", "C-Reactive Protein (CRP)", "immunology", 1200, 6, "Serum", "Inflammation and infection marker"),
  t("PSA", "PSA (Total)", "immunology", 2200, 24, "Serum", "Prostate screening marker"),
  t("URE", "Urine Complete Examination (Urine RE)", "clinical-pathology", 400, 3, "Urine", "Physical, chemical and microscopic examination"),
  t("STL", "Stool Complete Examination", "clinical-pathology", 400, 3, "Stool", "Parasites, blood and pus cells"),
  t("UPT", "Urine Pregnancy Test", "clinical-pathology", 500, 1, "Urine", "Rapid pregnancy screening"),
  t("SEM", "Semen Analysis", "clinical-pathology", 1500, 6, "Semen", "Count, motility and morphology"),
  t("URC", "Urine Culture & Sensitivity", "microbiology", 2000, 48, "Urine", "Bacteria identification and antibiotics"),
  t("BLC", "Blood Culture & Sensitivity", "microbiology", 3500, 72, "Blood", "Bloodstream infection"),
  t("THC", "Throat Swab Culture", "microbiology", 1800, 48, "Swab", "Throat infection organisms"),
  t("WND", "Wound Swab Culture", "microbiology", 2000, 48, "Swab", "Wound infection organisms"),
  t("HBSAG", "Hepatitis B Surface Antigen (HBsAg)", "serology", 700, 2, "Serum", "Hepatitis B screening"),
  t("HCV", "Anti-HCV", "serology", 1500, 3, "Serum", "Hepatitis C screening"),
  t("HIV", "HIV Screening", "serology", 1000, 3, "Serum", "HIV 1 and 2 antibodies"),
  t("WIDAL", "Widal Test", "serology", 600, 4, "Serum", "Typhoid antibodies"),
  t("TYPH", "Typhidot IgM / IgG", "serology", 900, 2, "Serum", "Rapid typhoid test"),
  t("DENG", "Dengue NS1 Antigen", "serology", 2000, 3, "Serum", "Early dengue detection"),
  t("MP", "Malaria Parasite (MP)", "serology", 500, 1, "Blood (EDTA)", "Malaria screening"),
  t("VDRL", "VDRL", "serology", 600, 3, "Serum", "Syphilis screening"),
];

export const DEMO_DOCTORS: DemoDoctor[] = [
  { key: "farah", name: "Dr. Farah Nadeem", clinic: "Green Clinic", specialty: "General Physician", phone: "0300-5551212", commissionPct: 10 },
  { key: "kamran", name: "Dr. Kamran Shah", clinic: "City Hospital", specialty: "Internal Medicine", phone: "0333-5553434", commissionPct: 15 },
  { key: "sana", name: "Dr. Sana Rauf", clinic: "Mother & Child Care", specialty: "Gynecologist", phone: "0301-5557788", commissionPct: 12 },
  { key: "imtiaz", name: "Dr. Imtiaz Ahmed", clinic: "Heart Care Centre", specialty: "Cardiologist", phone: "0321-5559090", commissionPct: 10 },
  { key: "ayesha", name: "Dr. Ayesha Malik", clinic: "Skin & Laser Clinic", specialty: "Dermatologist", phone: "0345-5556161", commissionPct: 10 },
  { key: "tariq", name: "Dr. Tariq Mehmood", clinic: "Family Medical Centre", specialty: "Pediatrician", phone: "0311-5552020", commissionPct: 8 },
];

const p = (key: string, name: string, gender: "Male" | "Female", age: number, phone: string, address: string, category: "Walk-in" | "Referred", doctor?: string, blood?: string, clinical?: string): DemoPatient =>
  ({ key, name, gender, age, phone, address, category, doctor, blood, clinical, email: key + "@example.test", emergency: "0300-0000000" });
export const DEMO_PATIENTS: DemoPatient[] = [
  p("ayesha-khan", "Ayesha Khan", "Female", 34, "0300-1112233", "House 12, Model Town A", "Referred", "farah", "B+", "Fatigue, routine check-up"),
  p("hamza-ali", "Hamza Ali", "Male", 52, "0321-4445566", "Street 4, Satellite Town", "Referred", "kamran", "O+", "Diabetes follow-up"),
  p("noor-fatima", "Noor Fatima", "Female", 8, "0333-7778899", "Block C, Yazman Road", "Referred", "tariq", "A+", "Recurrent fever"),
  p("usman-tariq", "Usman Tariq", "Male", 41, "0302-2223344", "Flat 3, City Plaza", "Walk-in", undefined, "AB+"),
  p("maryam-bibi", "Maryam Bibi", "Female", 29, "0345-9876543", "Mohallah Islam Pura", "Referred", "sana", "O-", "Pregnancy, first trimester"),
  p("bilal-hussain", "Bilal Hussain", "Male", 60, "0311-6665544", "House 77, Farid Gate", "Referred", "imtiaz", "A-", "Chest discomfort, cholesterol review"),
  p("sara-iqbal", "Sara Iqbal", "Female", 23, "0322-1239876", "Hostel Road", "Walk-in", undefined, "B+"),
  p("ahmed-raza", "Ahmed Raza", "Male", 36, "0300-4567890", "Street 9, Model Town B", "Walk-in", undefined, "O+"),
  p("zainab-malik", "Zainab Malik", "Female", 47, "0334-1122998", "Green Town", "Referred", "ayesha", "A+", "Skin allergy, thyroid screening"),
  p("hassan-javed", "Hassan Javed", "Male", 18, "0310-8887766", "Basti Maluk", "Walk-in", undefined, "B-"),
  p("kiran-shahid", "Kiran Shahid", "Female", 31, "0346-3332211", "Defence Road", "Referred", "farah", "AB-", "Vitamin deficiency symptoms"),
  p("imran-qadir", "Imran Qadir", "Male", 55, "0303-7771122", "Chowk Bahawalnagar", "Referred", "kamran", "O+", "Hypertension"),
  p("rabia-sultan", "Rabia Sultan", "Female", 66, "0312-9990011", "Civil Lines", "Referred", "imtiaz", "A+", "Routine annual panel"),
  p("tahir-mehmood", "Tahir Mehmood", "Male", 5, "0321-5551177", "Model Town C", "Referred", "tariq", "B+", "Cough and fever"),
];

export const DEMO_REAGENTS: DemoReagent[] = [
  { key: "cbc-pack", name: "CBC reagent pack", qty: 14, reorder: 5, expiresInDays: 240, supplier: "MediLab Supplies", unitPrice: 9500, storage: "Room temp" },
  { key: "glucose-strips", name: "Glucose test strips", qty: 3, reorder: 8, expiresInDays: 19, supplier: "Accu Diagnostics", unitPrice: 1800, storage: "Room temp" },
  { key: "lipid-kit", name: "Lipid profile kit", qty: 9, reorder: 4, expiresInDays: 120, supplier: "BioChem Traders", unitPrice: 14200, storage: "Fridge 2-8°C" },
  { key: "urine-strips", name: "Urine dipsticks", qty: 0, reorder: 5, expiresInDays: 60, supplier: "Accu Diagnostics", unitPrice: 2200, storage: "Room temp" },
  { key: "lft-kit", name: "LFT reagent kit", qty: 6, reorder: 3, expiresInDays: 12, supplier: "BioChem Traders", unitPrice: 16800, storage: "Fridge 2-8°C" },
  { key: "tsh-kit", name: "TSH immunoassay kit", qty: 4, reorder: 4, expiresInDays: 150, supplier: "ImmunoCare", unitPrice: 22500, storage: "Fridge 2-8°C" },
  { key: "hbsag-card", name: "HBsAg rapid cards", qty: 40, reorder: 20, expiresInDays: 300, supplier: "ImmunoCare", unitPrice: 160, storage: "Room temp" },
  { key: "edta-tubes", name: "EDTA tubes (100 pack)", qty: 11, reorder: 4, expiresInDays: 500, supplier: "MediLab Supplies", unitPrice: 1400, storage: "Room temp" },
  { key: "culture-media", name: "Culture media plates", qty: 2, reorder: 10, expiresInDays: 30, supplier: "MicroTech", unitPrice: 120, storage: "Fridge 2-8°C" },
  { key: "gloves", name: "Nitrile gloves (box)", qty: 25, reorder: 10, expiresInDays: 700, supplier: "MediLab Supplies", unitPrice: 1250, storage: "Room temp" },
];

export const DEMO_EXPENSES: DemoExpense[] = [
  { key: "e1", daysAgo: 28, category: "Rent", note: "Monthly lab rent", amount: 60000, via: "Bank" },
  { key: "e2", daysAgo: 25, category: "Salaries", note: "Staff salaries", amount: 185000, via: "Bank" },
  { key: "e3", daysAgo: 21, category: "Utilities", note: "Electricity bill", amount: 18000, via: "Cash" },
  { key: "e4", daysAgo: 17, category: "Reagents", note: "CBC reagent restock", amount: 38000, via: "Bank" },
  { key: "e5", daysAgo: 12, category: "Maintenance", note: "Analyzer servicing", amount: 12500, via: "Cash" },
  { key: "e6", daysAgo: 9, category: "Utilities", note: "Internet and phone", amount: 6500, via: "Card" },
  { key: "e7", daysAgo: 4, category: "Other", note: "Printer paper and receipt rolls", amount: 4200, via: "Cash" },
  { key: "e8", daysAgo: 1, category: "Reagents", note: "Urine strips order", amount: 11000, via: "Bank" },
];

function mulberry32(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

/** 40 deterministic invoices over the last 30 days: mixed payment methods, partial payments and credit. */
export function buildDemoInvoices(): DemoInvoice[] {
  const rnd = mulberry32(20261201), out: DemoInvoice[] = [];
  const packs: string[][] = [["CBC"], ["CBC", "ESR"], ["LIP"], ["LFT", "RFT"], ["TSH"], ["TFT"], ["HBA1C", "FBS"], ["URE"], ["CBC", "LFT", "RFT"], ["VITD", "B12"], ["HBSAG", "HCV"], ["WIDAL", "TYPH"], ["DENG"], ["URC"], ["CRP", "CBC"]];
  const methods: DemoInvoice["method"][] = ["Cash", "Cash", "Cash", "Card", "Online", "Credit"];
  for (let i = 0; i < 40; i++) {
    const method = methods[Math.floor(rnd() * methods.length)];
    const paidPct = method === "Credit" ? 0 : rnd() < 0.2 ? 50 : 100;
    out.push({
      key: "inv-" + (i + 1), daysAgo: Math.floor(rnd() * 30), hour: 8 + Math.floor(rnd() * 10),
      patient: DEMO_PATIENTS[Math.floor(rnd() * DEMO_PATIENTS.length)].key,
      tests: packs[Math.floor(rnd() * packs.length)], discountPct: rnd() < 0.25 ? 10 : 0, paidPct, method,
    });
  }
  return out.sort((a, b) => b.daysAgo - a.daysAgo || a.hour - b.hour);
}
