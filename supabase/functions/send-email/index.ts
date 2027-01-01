// RestaurantJobs email alerts (Supabase Edge Function)
// Triggered by database webhooks on applications / jobs / hiring_requests inserts.
// Sends via Resend. Recipients: site admin + the employer who owns the job (if any).
//
// Required secrets (Project Settings -> Edge Functions -> Secrets):
//   RESEND_API_KEY        (from resend.com)
// Optional secrets:
//   ADMIN_ALERT_EMAIL     (default ukemeuuuu@gmail.com admin)
//   EMAIL_FROM            (default RestaurantJobs Alerts <alerts@send.restaurantjobs.co.ke>)

import { createClient } from 'jsr:@supabase/supabase-js@2';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const ADMIN_EMAIL = Deno.env.get('ADMIN_ALERT_EMAIL') || 'ukemeuuuu@gmail.com';
const FROM = Deno.env.get('EMAIL_FROM') || 'RestaurantJobs Alerts <alerts@send.restaurantjobs.co.ke>';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const payload = await request.json();
    const { type, table, record } = payload;
    if (type !== 'INSERT' || !record) {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const send = async (to: string[], subject: string, html: string) => {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${RESEND_API_KEY}` },
        body: JSON.stringify({ from: FROM, to, subject, html }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) console.error('Resend error:', res.status, data);
      return { ok: res.ok, data };
    };

    if (!RESEND_API_KEY) {
      console.error('RESEND_API_KEY secret is not set');
      return new Response(JSON.stringify({ error: 'RESEND_API_KEY not configured' }), { status: 500 });
    }

    const results: unknown[] = [];

    if (table === 'applications') {
      const position = record.position || record.desired_position || 'the role';
      const firstName = String(record.name || 'there').trim().split(/\s+/)[0];

      // 1) Applicant confirmation (from RestaurantJobs, not Supabase)
      if (record.email) {
        const applicantHtml = `
          <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;line-height:1.6">
            <div style="padding:24px 0 8px">
              <span style="font-size:22px;font-weight:700;color:#0c5b47">Restaurant</span><span style="font-size:22px;font-weight:700;color:#e67e22">Jobs</span>
            </div>
            <h2 style="margin:16px 0 8px;font-size:22px;color:#111827">Application received</h2>
            <p>Hi ${firstName},</p>
            <p>Thanks for applying for <strong>${position}</strong> through RestaurantJobs. We’ve received your application and shared it with the hiring team.</p>
            <div style="background:#f8faf8;border:1px solid #e5efe9;border-radius:10px;padding:16px 18px;margin:20px 0">
              <p style="margin:0 0 6px"><strong>Role:</strong> ${position}</p>
              <p style="margin:0 0 6px"><strong>Name:</strong> ${record.name || '—'}</p>
              <p style="margin:0 0 6px"><strong>Email:</strong> ${record.email || '—'}</p>
              <p style="margin:0"><strong>Phone:</strong> ${record.phone || '—'}</p>
            </div>
            <p><strong>What happens next?</strong><br/>The employer reviews applications and will contact shortlisted candidates directly using the details you provided.</p>
            <p style="margin-top:24px"><a href="https://restaurantjobs.co.ke/jobs.html" style="display:inline-block;background:#0c5b47;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">Browse more jobs</a></p>
            <p style="margin-top:28px;font-size:12px;color:#6b7280">You’re receiving this because you applied on restaurantjobs.co.ke. If this wasn’t you, you can ignore this email.</p>
          </div>`;
        results.push({ kind: 'applicant', ...(await send([record.email], `Application received — ${position}`, applicantHtml)) });
      }

      // 2) Admin + employer alert
      const recipients = new Set<string>([ADMIN_EMAIL]);
      if (record.job_id) {
        const { data: job } = await supabase.from('jobs').select('employer_id').eq('id', record.job_id).single();
        if (job?.employer_id) {
          const { data: employer } = await supabase.from('employers').select('poc_email').eq('id', job.employer_id).single();
          if (employer?.poc_email && employer.poc_email !== ADMIN_EMAIL) recipients.add(employer.poc_email);
        }
      }
      const alertHtml = `
        <h1>New job application</h1>
        <p><strong>Position:</strong> ${position}<br/>
        <strong>Candidate:</strong> ${record.name}<br/>
        <strong>Email:</strong> ${record.email || '—'}<br/>
        <strong>Phone:</strong> ${record.phone || '—'}<br/>
        <strong>Where they stay:</strong> ${record.location || '—'}<br/>
        <strong>Shares CV with other employers:</strong> ${record.consent_share_cv ? 'Yes' : 'No'}<br/>
        <strong>Wants job alerts:</strong> ${record.consent_job_alerts ? 'Yes' : 'No'}</p>
        <p><a href="https://restaurantjobs.co.ke/admin-dashboard.html">View in Admin Dashboard</a></p>`;
      results.push({ kind: 'alert', to: [...recipients], ...(await send([...recipients], `New application: ${position} — ${record.name}`, alertHtml)) });

    } else if (table === 'jobs') {
      results.push(await send([ADMIN_EMAIL], `New job posted: ${record.title}`,
        `<h1>New job pending review</h1><p><strong>Title:</strong> ${record.title}<br/><strong>Location:</strong> ${record.location}<br/><strong>Type:</strong> ${record.type}</p><p><a href="https://restaurantjobs.co.ke/admin-jobs.html">Review in Admin Dashboard</a></p>`));
    } else if (table === 'hiring_requests') {
      results.push(await send([ADMIN_EMAIL], `New hiring request: ${record.title}`,
        `<h1>New agency hiring request</h1><p><strong>Org:</strong> ${record.org_name || '—'}<br/><strong>Contact:</strong> ${record.contact_name || '—'} (${record.contact_email || '—'})<br/><strong>Role:</strong> ${record.title}</p>`));
    } else {
      return new Response(JSON.stringify({ ok: true, skipped: true }), { headers: { 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ ok: true, results }), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('send-email error:', error);
    return new Response(JSON.stringify({ error: String(error) }), { status: 500 });
  }
});
