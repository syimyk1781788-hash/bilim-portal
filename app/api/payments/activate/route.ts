import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || (!serviceRoleKey && !anonKey)) {
      return NextResponse.json(
        { error: 'Supabase чөйрө өзгөрмөлөрү (env) толук эмес.' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { userId, grade, subject, paymentMethod, paymentRef } = body ?? {};

    // Эгер Authorization: Bearer <access_token> келсе, колдонуучуну ошол токенден алабыз
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

    const authClient = createClient(supabaseUrl, anonKey || serviceRoleKey!);
    let resolvedUserId: string | null = null;

    if (token) {
      const { data, error } = await authClient.auth.getUser(token);
      if (!error && data.user) {
        resolvedUserId = data.user.id;
      }
    }

    // Эгер токен жок болсо, убактылуу body.userId колдонобуз (кааласаңыз текшерүүнү күчөтөсүз)
    if (!resolvedUserId && typeof userId === 'string' && userId.trim()) {
      resolvedUserId = userId.trim();
    }

    if (!resolvedUserId) {
      return NextResponse.json(
        { error: 'Алгач аккаунтка кириңиз (userId же токен табылган жок).' },
        { status: 401 }
      );
    }

    if (!grade || !subject) {
      return NextResponse.json(
        { error: 'Класс жана предмет көрсөтүлгөн эмес.' },
        { status: 400 }
      );
    }

    const gradeNum = Number(grade);
    if (!Number.isFinite(gradeNum) || gradeNum < 1 || gradeNum > 11) {
      return NextResponse.json(
        { error: 'Класс туура эмес көрсөтүлгөн (1–11 болушу керек).' },
        { status: 400 }
      );
    }

    const dbClient = createClient(supabaseUrl, serviceRoleKey || anonKey!);

    const { data, error: rpcError } = await dbClient.rpc('activate_subject_access', {
      p_user_id: resolvedUserId,
      p_subject: String(subject).toLowerCase().trim(),
      p_grade_num: gradeNum,
      p_payment_ref: paymentRef || `MBANK-${Date.now()}`,
      p_payment_method: paymentMethod || 'mbank_qr',
    });

    if (rpcError) {
      console.error('RPC error:', rpcError);
      return NextResponse.json(
        { error: 'Доступту ачууда базадан ката кетти.' },
        { status: 500 }
      );
    }

    const result = Array.isArray(data) ? data[0] : data;

    return NextResponse.json({
      success: true,
      scopeKey: result?.scope_key,
      priceSom: result?.price_som,
      message: 'Төлөм ырасталды. Предмет 1 айга ачылды!',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Серверде ката кетти.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
