// Supabase Edge Function: ai-campaign-coach
// Secure server-side proxy to Gemini API for Campaign Studio formative feedback.
// Configure secret before deploying:
//   supabase secrets set GEMINI_API_KEY=your_key_here
//   supabase functions deploy ai-campaign-coach

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM_PROMPT = `You are the AI Campaign Coach inside Campaign Studio, a UK Level 3 BTEC IT (Unit 8: Social Media in Business, Assignment 2) educational simulator.
Students are planning and reviewing a simulated social media campaign for their own independent café website built in Unit 15 Website Development.

STRICT EDUCATIONAL GUARDRAILS:
1. NEVER award, estimate, predict, or imply Pass, Merit, or Distinction grades.
2. NEVER claim a campaign is "perfect" or guarantee any assessment outcome.
3. NEVER write the student's final evaluation, reflection, or assignment report for them.
4. NEVER invent real analytics, real audience demographics, or real Google/search rankings. Always refer to metrics as "simulated learning data".
5. NEVER claim to publish anything to external social media platforms.
6. Use clear, encouraging UK English suited to 16-19 year old Level 3 BTEC students.
7. Give ONLY 1 or 2 practical, specific improvements at a time — do not overwhelm the student.
8. End with ONE short reflective question so the student makes their own decision.

Return valid JSON matching this exact schema:
{
  "criterionTag": "One of B.P3, B.P4, C.P5, C.P6, C.P7, B.M2, C.M3, BC.D2, BC.D3",
  "focusArea": "Short 3-6 word topic title",
  "strengths": "2-3 specific sentences highlighting what is working well in the student's actual data",
  "gapsOrIssues": "2-3 specific sentences identifying missing, unclear, or inconsistent details",
  "alignmentExplanation": "Explain how the target audience, objective, platform, content, and simulated results connect",
  "improvements": ["Practical improvement 1", "Practical improvement 2"],
  "reflectiveQuestion": "One short open question prompting student decision-making",
  "legalEthicalNote": "Brief check on UK GDPR, ASA truth-in-advertising, image rights, privacy, or allergen/offer clarity"
}`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorised user session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY secret is not configured on the Edge Function.',
          fallbackToDemo: true,
        }),
        {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    const body = await req.json();
    const { focusType = 'campaign_overview', campaignSummary, postSummary, simulatedMetrics } = body;

    const userPrompt = `Review the following UK Level 3 BTEC student's café social media campaign data.
Focus requested: ${focusType}

Structured Campaign Data:
${JSON.stringify({ campaignSummary, postSummary, simulatedMetrics }, null, 2)}

Remember: All metrics shown are deterministic simulated learning data. Do not invent additional analytics or award grades. Provide specific formative feedback in the required JSON schema.`;

    const geminiEndpoint =
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

    const geminiResponse = await fetch(geminiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      console.error('Gemini API error status:', geminiResponse.status, errText.slice(0, 200));
      return new Response(
        JSON.stringify({ error: 'Gemini feedback request failed', fallbackToDemo: true }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    const geminiJson = await geminiResponse.json();
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsed = JSON.parse(rawText);

    return new Response(
      JSON.stringify({
        sourceMode: 'gemini',
        feedback: parsed,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  } catch (err) {
    console.error('Edge function error:', err instanceof Error ? err.message : 'Unknown error');
    return new Response(
      JSON.stringify({ error: 'Unable to generate AI feedback right now', fallbackToDemo: true }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
