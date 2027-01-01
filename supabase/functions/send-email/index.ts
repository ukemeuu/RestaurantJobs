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

    let subject = '';
    let html = '';
    const recipients = new Set<string>([ADMIN_EMAIL]);

    if (table === 'applications') {
      subject = `New application: ${record.position || record.desired_position || 'Job'} — ${record.name}`;
      html = `
        <h1>New job application</h1>
        <p><strong>Position:</strong> ${record.position || record.desired_position || '—'}<br/>
        <strong>Candidate:</strong> ${record.name}<br/>
        <strong>Email:</strong> ${record.email || '—'}<br/>
        <strong>Phone:</strong> ${record.phone || '—'}<br/>
        <strong>Where they stay:</strong> ${record.location || '—'}<br/>
        <strong>Shares CV with other employers:</strong> ${record.consent_share_cv ? 'Yes' : 'No'}<br/>
        <strong>Wants job alerts:</strong> ${record.consent_job_alerts ? 'Yes' : 'No'}<br/>
        <strong>Account created on site:</strong> ${record.account_created ? 'Yes' : 'No'}</p>
        <p><a href="https://restaurantjobs.co.ke/admin-dashboard.html">View applications in the Admin Dashboard</a></p>`;

      // Also notify the employer who owns the job
      if (record.job_id) {
        const { data: job } = await supabase
          .from('jobs')
          .select('employer_id, company_name, title')
          .eq('id', record.job_id)
          .single();
        if (job?.employer_id) {
          const { data: employer } = await supabase
            .from('employers')
            .select('poc_email, company_name')
            .eq('id', job.employer_id)
            .single();
          const empEmail = employer?.poc_email;
          if (empEmail && empEmail !== ADMIN_EMAIL) recipients.add(empEmail);
        }
      }
    } else if (table === 'jobs') {
      subject = `New job posted: ${record.title}`;
      html = `
        <h1>New job pending review</h1>
        <p><strong>Title:</strong> ${record.title}<br/>
        <strong>Location:</strong> ${record.location}<br/>
        <strong>Type:</strong> ${record.type}</p>
        <p><a href="https://restaurantjobs.co.ke/admin-jobs.html">Review in Admin Dashboard</a></p>`;
    } else if (table === 'hiring_requests') {
      subject = `New hiring request: ${record.title}`;
      html = `
        <h1>New agency hiring request</h1>
        <p><strong>Org:</strong> ${record.org_name || '—'}<br/>
        <strong>Contact:</strong> ${record.contact_name || '—'} (${record.contact_email || '—'})<br/>
        <strong>Role:</strong> ${record.title}</p>
        <p><a href="https://restaurantjobs.co.ke/admin-dashboard.html">Open Admin Dashboard</a></p>`;
    } else {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!RESEND_API_KEY) {
      console.error('RESEND_API_KEY secret is not set');
      return new Response(JSON.stringify({ error: 'RESEND_API_KEY not configured' }), { status: 500 });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: FROM,
        to: [...recipients],
        subject,
        html,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('Resend error:', res.status, data);
      return new Response(JSON.stringify({ error: 'Resend send failed', detail: data }), { status: 502 });
    }

    return new Response(JSON.stringify({ ok: true, id: data.id, to: [...recipients] }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('send-email error:', error);
    return new Response(JSON.stringify({ error: String(error) }), { status: 500 });
  }
});
