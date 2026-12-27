export type AccessScope =
  | {
      kind: 'grade_bundle';
      grade: number;
      scopeKey: string;
      priceSom: number;
      label: string;
      gradeGroup: 'primary_1_4';
    }
  | {
      kind: 'subject_range';
      subject: string;
      minGrade: number;
      maxGrade: number;
      scopeKey: string;
      priceSom: number;
      label: string;
      gradeGroup: 'upper_5_11';
    };

const SUBJECT_RANGES: Record<string, { min: number; max: number; title: string }> = {
  algebra: { min: 5, max: 11, title: 'Алгебра' },
  geometriya: { min: 7, max: 11, title: 'Геометрия' },
  geografiya: { min: 7, max: 11, title: 'География' },
  fizika: { min: 7, max: 11, title: 'Физика. Астрономия' },
  himiya: { min: 7, max: 11, title: 'Химия' },
  biologiya: { min: 5, max: 11, title: 'Биология' },
  taryh: { min: 5, max: 11, title: 'Тарых' },
  'adam-zhana-koom': { min: 9, max: 11, title: 'Адам жана коом' },
  informatika: { min: 5, max: 11, title: 'Информатика' },
  'kyrgyz-tili': { min: 5, max: 11, title: 'Кыргыз тили' },
  'kyrgyz-adabiyaty': { min: 5, max: 11, title: 'Кыргыз адабияты' },
  'anglis-tili': { min: 5, max: 11, title: 'Англис тили' },
};

export function normalizeSubjectSlug(subjectInput: string): string {
  return String(subjectInput || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');
}

export function resolveAccessScope(
  gradeInput: string | number,
  subjectInput: string
): AccessScope {
  const grade = Number(gradeInput);
  const subject = normalizeSubjectSlug(subjectInput);

  if (Number.isFinite(grade) && grade >= 1 && grade <= 4) {
    return {
      kind: 'grade_bundle',
      grade,
      scopeKey: `grade_${grade}`,
      priceSom: 500,
      label: `${grade}-класс (бардык предметтер)`,
      gradeGroup: 'primary_1_4',
    };
  }

  const range = SUBJECT_RANGES[subject] ?? {
    min: 5,
    max: 11,
    title: subjectInput || 'Предмет',
  };

  return {
    kind: 'subject_range',
    subject,
    minGrade: range.min,
    maxGrade: range.max,
    scopeKey: `subject_${subject}_${range.min}_${range.max}`,
    priceSom: 549,
    label: `${range.title} (${range.min}–${range.max}-класстар)`,
    gradeGroup: 'upper_5_11',
  };
}

export function isGradeInScope(
  gradeInput: string | number,
  subjectInput: string
): boolean {
  const grade = Number(gradeInput);
  if (!Number.isFinite(grade)) return false;

  const scope = resolveAccessScope(grade, subjectInput);
  if (scope.kind === 'grade_bundle') {
    return scope.grade === grade;
  }
  return grade >= scope.minGrade && grade <= scope.maxGrade;
}
