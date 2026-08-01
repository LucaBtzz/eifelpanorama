import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  // Allow both /ical-export and /ical-export/calendar.ics
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*' } })
  }
  const sb = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { data: bookings } = await sb
    .from('bookings')
    .select('id, vorname, nachname, anreise, abreise')
    .eq('calendar_block', true)
    .neq('status', 'cancelled')

  const now = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z'

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EifelPanorama//Buchungskalender//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:EifelPanorama Buchungen',
  ]

  for (const b of bookings ?? []) {
    const dtstart = (b.anreise as string).replace(/-/g, '')
    const dtend   = (b.abreise as string).replace(/-/g, '')
    lines.push(
      'BEGIN:VEVENT',
      `UID:${b.id}@eifelpanorama`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${dtstart}`,
      `DTEND;VALUE=DATE:${dtend}`,
      'SUMMARY:Gebucht',
      'END:VEVENT'
    )
  }

  lines.push('END:VCALENDAR')

  return new Response(lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="eifelpanorama.ics"',
      'Access-Control-Allow-Origin': '*',
    },
  })
})
