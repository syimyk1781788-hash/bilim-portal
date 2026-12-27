import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseBrowser = createClient(supabaseUrl, supabaseAnonKey);

export type AccessDecision =
  | {
      status: 'allowed';
      userId: string;
      scopeKey: string;
      priceSom: number;
      label: string;
    }
  | {
      status: 'needs_auth';
    }
  | {
      status: 'needs_payment';
      userId: string;
      scopeKey: string;
      priceSom: number;
      label: string;
    };

type SubscriptionRow = {
  id: string;
  status: string | null;
  expires_at: string | null;
  scope_key: string | null;
  subject: string | null;
  grade_group: string | null;
  grade_num: number | null;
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

function normalizeSubject(subjectInput: string): string {
  return String(subjectInput || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');
}

function resolveLocalScope(grade: number, subject: string) {
  if (Number.isFinite(grade) && grade >= 1 && grade <= 4) {
    return {
      kind: 'grade_bundle' as const,
      scopeKey: `grade_${grade}`,
      priceSom: 500,
      label: `${grade}-класс (бардык предметтер)`,
      minGrade: grade,
      maxGrade: grade,
    };
  }

  const range = SUBJECT_RANGES[subject] ?? {
    min: 5,
    max: 11,
    title: subject || 'Предмет',
  };

  return {
    kind: 'subject_range' as const,
    scopeKey: `subject_${subject}_${range.min}_${range.max}`,
    priceSom: 549,
    label: `${range.title} (${range.min}–${range.max}-класстар)`,
    minGrade: range.min,
    maxGrade: range.max,
  };
}

export async function checkSubjectAccess(
  gradeInput: number | string,
  subjectInput: string
): Promise<AccessDecision> {
  const { data: sessionData, error: sessionError } =
    await supabaseBrowser.auth.getSession();
  const user = sessionData.session?.user;

  if (sessionError || !user) {
    return { status: 'needs_auth' };
  }

  const grade = Number(gradeInput);
  const subject = normalizeSubject(subjectInput);
  const scope = resolveLocalScope(grade, subject);

  const inScope =
    Number.isFinite(grade) &&
    grade >= scope.minGrade &&
    grade <= scope.maxGrade;

  const { data: rows, error } = await supabaseBrowser
    .from('subject_subscriptions')
    .select('id, status, expires_at, scope_key, subject, grade_group, grade_num')
    .eq('user_id', user.id)
    .eq('status', 'active');

  if (error || !rows) {
    return {
      status: 'needs_payment',
      userId: user.id,
      scopeKey: scope.scopeKey,
      priceSom: scope.priceSom,
      label: scope.label,
    };
  }

  const nowMs = Date.now();
  const validRows = (rows as SubscriptionRow[]).filter((row) => {
    if (!row.expires_at) return false;
    const expMs = new Date(row.expires_at).getTime();
    return Number.isFinite(expMs) && expMs > nowMs;
  });

  if (!inScope) {
    return {
      status: 'needs_payment',
      userId: user.id,
      scopeKey: scope.scopeKey,
      priceSom: scope.priceSom,
      label: scope.label,
    };
  }

  const matched = validRows.some((row) => {
    const rowSubject = normalizeSubject(row.subject || '');

    if (scope.kind === 'grade_bundle') {
      return (
        row.scope_key === scope.scopeKey ||
        (row.grade_group === 'primary_1_4' && Number(row.grade_num) === grade)
      );
    }

    return row.scope_key === scope.scopeKey || rowSubject === subject;
  });

  if (!matched) {
    return {
      status: 'needs_payment',
      userId: user.id,
      scopeKey: scope.scopeKey,
      priceSom: scope.priceSom,
      label: scope.label,
    };
  }

  return {
    status: 'allowed',
    userId: user.id,
    scopeKey: scope.scopeKey,
    priceSom: scope.priceSom,
    label: scope.label,
  };
}
