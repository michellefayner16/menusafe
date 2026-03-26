import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { FREE_SCANS_PER_MONTH, isProUser, startOfUtcMonthIso } from "@/lib/subscription";
import { NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 12 * 1024 * 1024;

function buildSystemPrompt(allergens: string[], proDetail: boolean) {
  const allergensText =
    allergens.length > 0 ? allergens.join(", ") : "none listed (user has not set allergens)";
  let prompt = `You are a food allergy safety assistant. The user has these allergens: ${allergensText}. Analyze this restaurant menu image. For each menu item, list: item_name, detected_allergens (array matching the user's allergens), hidden_allergen_warnings (e.g. Caesar dressing contains anchovies, pad thai typically contains peanuts), confidence_score (0-100), and safe_for_user (boolean). Also flag cross-contamination risks for the cuisine type. Return valid JSON only, no other text.`;
  if (proDetail) {
    prompt +=
      " Provide comprehensive hidden-ingredient warnings and cross-contamination notes where relevant (MenuSafe Pro).";
  }
  return prompt;
}

function parseVisionJson(raw: string): unknown {
  let t = raw.trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  return JSON.parse(t);
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not set on the server." },
      { status: 500 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("image");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Missing image file (field name: image)." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image is too large (max 12 MB)." }, { status: 400 });
  }

  if (!getSupabasePublicEnv()) {
    return NextResponse.json(
      { error: "Supabase is not configured (NEXT_PUBLIC_SUPABASE_* missing)." },
      { status: 500 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let allergens: string[] = [];
  let subscriptionStatus = "free";
  let profileForPro: { subscription_status?: string | null; is_pro?: boolean | null } | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("allergens, subscription_status, is_pro")
      .eq("id", user.id)
      .maybeSingle();
    allergens = (profile?.allergens as string[] | null) ?? [];
    subscriptionStatus = (profile?.subscription_status as string | null) ?? "free";
    profileForPro = profile as { subscription_status?: string | null; is_pro?: boolean | null };

    if (!isProUser(profileForPro)) {
      const monthStart = startOfUtcMonthIso();
      const { count, error: countErr } = await supabase
        .from("scans")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", monthStart);

      if (countErr) {
        return NextResponse.json({ error: countErr.message }, { status: 500 });
      }
      if ((count ?? 0) >= FREE_SCANS_PER_MONTH) {
        return NextResponse.json(
          {
            paywall: true,
            error: "Monthly free scan limit reached.",
          },
          { status: 402 },
        );
      }
    }
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type || "image/jpeg";
  const dataUrl = `data:${mime};base64,${buffer.toString("base64")}`;

  const openai = new OpenAI({ apiKey });
  const proDetail = isProUser(profileForPro);
  const systemPrompt = buildSystemPrompt(allergens, proDetail);

  let text: string;
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze this menu image for the user's allergens and respond with JSON only.",
            },
            {
              type: "image_url",
              image_url: { url: dataUrl },
            },
          ],
        },
      ],
      max_tokens: 4096,
    });
    text = completion.choices[0]?.message?.content?.trim() ?? "";
  } catch (e) {
    const message = e instanceof Error ? e.message : "OpenAI request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  if (!text) {
    return NextResponse.json({ error: "Empty response from model." }, { status: 502 });
  }

  let parsed: unknown;
  let parseOk = true;
  try {
    parsed = parseVisionJson(text);
  } catch {
    parseOk = false;
    parsed = { parseError: true, raw: text };
  }

  let scanId: string | undefined;

  if (user) {
    const resultsPayload = parseOk ? parsed : { parseError: true, raw: text };
    const { data: inserted, error: insErr } = await supabase
      .from("scans")
      .insert({
        user_id: user.id,
        restaurant_id: null,
        results: resultsPayload as unknown as Record<string, unknown>,
      })
      .select("id")
      .single();

    if (insErr) {
      console.error("scan insert:", insErr.message);
    } else if (inserted?.id) {
      scanId = inserted.id;
      const { data: prof } = await supabase.from("profiles").select("scan_count").eq("id", user.id).maybeSingle();
      await supabase
        .from("profiles")
        .update({ scan_count: (prof?.scan_count ?? 0) + 1 })
        .eq("id", user.id);
    }
  }

  if (!parseOk) {
    return NextResponse.json({
      ok: false,
      error: "Model did not return valid JSON.",
      raw: text,
      scanId,
    });
  }

  return NextResponse.json({ ok: true, data: parsed, raw: text, scanId });
}
