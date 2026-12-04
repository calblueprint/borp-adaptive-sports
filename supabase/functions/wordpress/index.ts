// Supabase Edge Function: the only place that talks to accessca.org.
// The app calls it with supabase.functions.invoke('wordpress', { body: { action, ... } }).
//
// Actions:
//   { action: 'lookups' }                          -> website option lists (any signed-in user)
//   { action: 'sites', page?, updated_since? }     -> website sites (any signed-in user)
//   { action: 'site', anc_site_id }                -> one website site's current values (any signed-in user)
//   { action: 'status', survey_id }                -> where a sent survey stands (any signed-in user)
//   { action: 'submit', payload }                  -> send a survey to the review queue (admins only)
//
// Secrets (Edge Functions -> Secrets): WP_BASE_URL, WP_APP_USER, WP_APP_PASSWORD

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// The service key is injected by Supabase. Newer projects provide it as SUPABASE_SECRET_KEYS (JSON).
function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  return keys.default ?? Object.values(keys)[0] ?? '';
}

// Call the Access CA App Sync plugin. Returns its status code and JSON body.
async function callWordPress(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
) {
  const base = Deno.env.get('WP_BASE_URL');
  const user = Deno.env.get('WP_APP_USER');
  const pass = Deno.env.get('WP_APP_PASSWORD');
  if (!base || !user || !pass) {
    return {
      status: 500,
      data: {
        error: 'WordPress secrets are not set on this function.',
      } as Record<string, unknown>,
    };
  }
  const res = await fetch(`${base.replace(/\/$/, '')}/wp-json/borp/v1${path}`, {
    method,
    headers: {
      Authorization: 'Basic ' + btoa(`${user}:${pass}`),
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    data = {
      error: 'The website did not answer with JSON.',
      status: res.status,
      body: text.slice(0, 500),
    };
  }
  return { status: res.status, data };
}

// Call the plugin and pass its answer straight back.
async function wordpress(method: 'GET' | 'POST', path: string, body?: unknown) {
  const { status, data } = await callWordPress(method, path, body);
  return json(data, status);
}

// The website's error as one line: its message plus any field errors.
function errorText(data: Record<string, unknown>): string {
  const head = String(
    data.message ?? data.error ?? 'The website rejected the survey.',
  );
  const errors = (data.data as { errors?: unknown } | undefined)?.errors;
  return Array.isArray(errors) && errors.length > 0
    ? `${head} ${errors.join('; ')}`
    : head;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS')
    return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  try {
    // Who is calling? Must be signed in to the app.
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey());
    const token = (req.headers.get('Authorization') ?? '').replace(
      /^Bearer\s+/i,
      '',
    );
    const { data: auth } = await admin.auth.getUser(token);
    if (!auth?.user) return json({ error: 'Please sign in.' }, 401);

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    switch (action) {
      case 'lookups':
        return await wordpress('GET', '/lookups');

      case 'sites': {
        const params = new URLSearchParams();
        params.set('page', String(Number(body.page) || 1));
        if (body.updated_since)
          params.set('updated_since', String(Number(body.updated_since)));
        return await wordpress('GET', `/sites?${params}`);
      }

      case 'site': {
        const id = Number(body.anc_site_id);
        if (!Number.isInteger(id) || id <= 0)
          return json({ error: 'anc_site_id must be a number.' }, 400);
        return await wordpress('GET', `/sites/${id}`);
      }

      case 'status': {
        if (!body.survey_id)
          return json({ error: 'survey_id is required.' }, 400);
        return await wordpress(
          'GET',
          `/surveys/${encodeURIComponent(String(body.survey_id))}`,
        );
      }

      case 'submit': {
        // Only BORP admins can send a survey to the website.
        const { data: profile, error: profileError } = await admin
          .from('profiles')
          .select('role')
          .eq('id', auth.user.id)
          .maybeSingle();
        // A failed lookup is a setup problem (usually the service key), not a
        // permissions one, so report it as such.
        if (profileError) {
          return json(
            { error: `Could not check your role: ${profileError.message}` },
            500,
          );
        }
        if (!profile) {
          return json(
            {
              error:
                'Could not check your role: no profile found for this account (is the service key set?).',
            },
            500,
          );
        }
        if (profile.role !== 'admin') {
          return json(
            { error: 'Only admins can send surveys to the website.' },
            403,
          );
        }
        const payload = body.payload;
        if (
          !payload ||
          typeof payload !== 'object' ||
          typeof payload.survey_id !== 'string'
        ) {
          return json(
            {
              error:
                'payload with a survey_id is required (see the Field reference in the spec doc).',
            },
            400,
          );
        }

        // survey_id is the app's survey. Only finished surveys can be sent.
        const { data: survey, error: surveyError } = await admin
          .from('surveys')
          .select('id, status')
          .eq('id', payload.survey_id)
          .maybeSingle();
        if (surveyError) return json({ error: surveyError.message }, 500);
        if (!survey)
          return json({ error: 'No survey with that survey_id.' }, 404);
        if (survey.status !== 'submitted') {
          return json(
            {
              error: `Only submitted surveys can be sent (this one is ${survey.status}).`,
            },
            400,
          );
        }

        const result = await callWordPress('POST', '/surveys', payload);

        // Save what happened on the survey. Only this function can write the
        // wp_* columns (see the protect_survey_wp_columns trigger).
        const ok = result.status === 200 || result.status === 201;
        const { error: saveError } = await admin
          .from('surveys')
          .update(
            ok
              ? {
                  wp_review_site_id: Number(result.data.review_site_id),
                  wp_status: String(result.data.status ?? 'review'),
                  wp_sent_at: new Date().toISOString(),
                  wp_error: null,
                }
              : { wp_error: errorText(result.data) },
          )
          .eq('id', survey.id);
        if (saveError) {
          // The website has the survey even if saving the result failed, so
          // still report the website's answer.
          console.error(
            'Could not save the website result:',
            saveError.message,
          );
        }
        return json(result.data, result.status);
      }

      default:
        return json(
          {
            error:
              'Unknown action. Use lookups, sites, site, status or submit.',
          },
          400,
        );
    }
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
