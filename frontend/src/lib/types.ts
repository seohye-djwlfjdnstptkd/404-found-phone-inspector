export type Grade = "A" | "B" | "C" | "D";

export type Damage = {
  id: number;
  classId: 1 | 2 | 3 | 4;
  label: string;
  kind: "scratch" | "crack";
  severity: "minor" | "severe";
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number };
  polygon: { x: number; y: number }[];
  areaRatio: number;
  location: string;
  sizeLabel: string;
};

export type ClassCounts = { class1: number; class2: number; class3: number; class4: number };

export type AnalyzeResult = {
  grade: Grade;
  reason: string;
  classCounts: ClassCounts;
  damages: Damage[];
  imageWidth: number;
  imageHeight: number;
  modelVersion: string;
};

export type QualityItem = { ok: boolean; value: number; message: string };
export type QualityResult = {
  passed: boolean;
  brightness: QualityItem;
  sharpness: QualityItem;
  glare: QualityItem;
};

export type Inspection = {
  id: string;
  grade: Grade;
  reason: string;
  classCounts: ClassCounts;
  damages: Damage[];
  damageCount: number;
  photoSaved: boolean;
  photoUrl?: string | null;
  savedAt: string;
  modelVersion: string;
};

export type InspectionList = { items: Inspection[]; nextCursor?: string | null; total: number };

export type UserInfo = { uid: string; email?: string | null; isAnonymous: boolean; inspectionCount: number };

export class ApiError extends Error {
  code: string;
  status: number;
  data: any;
  constructor(status: number, code: string, message: string, data?: any) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}
