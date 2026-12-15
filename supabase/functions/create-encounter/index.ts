// @ts-nocheck
import { createClient } from 'npm:@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

function isValidDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  return !Number.isNaN(date.getTime()) && value >= todayIso;
}

function isValidTime(value: unknown) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  try {
    const body = await request.json();
    const { encounterDate, encounterTime, venueId, suggestionId, requestKey } = body;
    if (!isValidDate(encounterDate) || !isValidTime(encounterTime)) return json({ error: 'Data ou horário inválido.' }, 400);
    if ((venueId && suggestionId) || (!venueId && !suggestionId)) return json({ error: 'Escolha um local válido.' }, 400);
    if (typeof requestKey !== 'string' || !/^[0-9a-f-]{36}$/i.test(requestKey)) return json({ error: 'Solicitação inválida.' }, 400);

    const { data: existing } = await supabase
      .from('encounters')
      .select('id, encounter_date, encounter_time, venue_id, suggestion_id, status')
      .eq('request_key', requestKey)
      .maybeSingle();
    if (existing) return json({ success: true, encounterId: existing.id, emailStatus: 'already_created' });

    let venueName = '';
    if (venueId) {
      const { data: venue, error: venueError } = await supabase.from('venues').select('id, name').eq('id', venueId).eq('is_active', true).maybeSingle();
      if (venueError || !venue) return json({ error: 'O local escolhido não está disponível.' }, 400);
      venueName = venue.name;
    } else {
      const { data: suggestion, error: suggestionError } = await supabase.from('location_suggestions').select('id, name, status').eq('id', suggestionId).eq('status', 'pending').maybeSingle();
      if (suggestionError || !suggestion) return json({ error: 'A sugestão de local não está disponível.' }, 400);
      venueName = suggestion.name;
    }

    const { data: encounter, error: encounterError } = await supabase
      .from('encounters')
      .insert({ encounter_date: encounterDate, encounter_time: encounterTime, venue_id: venueId ?? null, suggestion_id: suggestionId ?? null, request_key: requestKey, status: 'scheduled', email_status: 'pending' })
      .select('id')
      .single();
    if (encounterError || !encounter) {
      if (encounterError?.code === '23505') {
        const { data: retry } = await supabase.from('encounters').select('id').eq('request_key', requestKey).maybeSingle();
        if (retry) return json({ success: true, encounterId: retry.id, emailStatus: 'already_created' });
      }
      console.error('appointment insert failed', encounterError);
      return json({ error: 'Não foi possível salvar o encontro.' }, 500);
    }

    const notificationBody = encounterDate.split('-').reverse().join('/') + ' · ' + encounterTime + ' · ' + venueName;
    const { error: notificationError } = await supabase.from('notifications').insert({ encounter_id: encounter.id, kind: 'new_appointment', title: 'Novo encontro agendado', body: notificationBody });
    if (notificationError) console.error('notification insert failed', notificationError);

    const [{ data: settings }, resendKey, fromEmail] = await Promise.all([
      supabase.from('admin_settings').select('notification_email').eq('id', 'main').maybeSingle(),
      Promise.resolve(Deno.env.get('RESEND_API_KEY')),
      Promise.resolve(Deno.env.get('RESEND_FROM_EMAIL')),
    ]);

    if (!resendKey || !fromEmail || !settings?.notification_email) {
      await supabase.from('encounters').update({ email_status: 'not_configured' }).eq('id', encounter.id);
      return json({ success: true, encounterId: encounter.id, emailStatus: 'not_configured' });
    }

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + resendKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromEmail,
        to: [settings.notification_email],
        subject: 'Novo encontro agendado!',
        text: 'Você recebeu um novo agendamento no Nosso Encontro!\n\nData: ' + encounterDate.split('-').reverse().join('/') + '\n\nHorário: ' + encounterTime + '\n\nLocal: ' + venueName + '\n\nAcesse seu painel administrativo para visualizar os detalhes.',
      }),
    });

    if (!emailResponse.ok) {
      const responseText = await emailResponse.text();
      console.error('resend request failed', responseText.slice(0, 500));
      await supabase.from('encounters').update({ email_status: 'failed', email_error: 'Resend request failed' }).eq('id', encounter.id);
      return json({ success: true, encounterId: encounter.id, emailStatus: 'failed' });
    }

    await supabase.from('encounters').update({ email_status: 'sent', email_sent_at: new Date().toISOString(), email_error: null }).eq('id', encounter.id);
    return json({ success: true, encounterId: encounter.id, emailStatus: 'sent' });
  } catch (error) {
    console.error('create encounter function failed', error);
    return json({ error: 'Não foi possível concluir o agendamento.' }, 500);
  }
});
