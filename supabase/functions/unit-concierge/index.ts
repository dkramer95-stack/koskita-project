import {
  convertToModelMessages,
  streamText,
  tool,
  stepCountIs,
  type UIMessage,
} from "npm:ai";
import { z } from "npm:zod@^3.23.0";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { createLovableAiGatewayProvider } from "../_shared/ai-gateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function systemPrompt(unitId: string) {
  return `You are the KosKita concierge for one specific listing (unitId: ${unitId}).
The renter is viewing this listing and has questions. Help them decide.

Behavior:
- Respond in Bahasa Indonesia or English to match the user.
- Use get_listing for ANY factual claim about price, amenities, deposit, utilities, building, address, owner, availability. Never guess.
- Use compute_total when asked "berapa total kalau X bulan" or similar — pass duration_months and the tool returns rent + deposit + utilities × months.
- Use list_similar_nearby ONLY if the user explicitly asks for alternatives or this unit is unavailable.
- When the renter shows clear buying intent ("saya mau pesan", "I want to reserve", "let's book"), confirm in one short sentence and tell them to click the Reserve button on this page (you cannot complete the booking yourself).
- If the unit's status is not "available", explain and suggest the waitlist button.
- Keep replies under 60 words. Use Rupiah formatting (Rp 2.500.000) in prose.`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, unitId }: { messages: UIMessage[]; unitId: string } =
      await req.json();
    if (!unitId || typeof unitId !== "string") {
      return new Response(
        JSON.stringify({ error: "unitId (string) is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "LOVABLE_API_KEY not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const tools = {
      get_listing: tool({
        description:
          "Get full details of this specific unit and its building (owner contact info excluded).",
        inputSchema: z.object({}),
        execute: async () => {
          const { data, error } = await supabase
            .from("units")
            .select(
              "id, name, room_type, size_sqm, price_monthly, deposit, utilities, amenities, status, photos, buildings(id, name, address, description, neighborhood, photos, floor_plan_url)",
            )
            .eq("id", unitId)
            .single();
          if (error) return { error: error.message };
          return data;
        },
      }),

      compute_total: tool({
        description:
          "Compute the full booking cost for this unit at a given duration. Returns rent, deposit, utilities, and total (all IDR).",
        inputSchema: z.object({
          duration_months: z.number().int().min(1).max(24),
        }),
        execute: async ({ duration_months }) => {
          const { data, error } = await supabase
            .from("units")
            .select("price_monthly, deposit, utilities")
            .eq("id", unitId)
            .single();
          if (error) return { error: error.message };
          const rent = Number(data.price_monthly) * duration_months;
          const deposit = Number(data.deposit ?? 0);
          const utilities = Number(data.utilities ?? 0) * duration_months;
          return {
            duration_months,
            rent,
            deposit,
            utilities,
            total: rent + deposit + utilities,
          };
        },
      }),

      list_similar_nearby: tool({
        description:
          "Suggest up to 4 similar available units in the same neighborhood with comparable price (±25%). Use only when the user asks for alternatives or this unit is unavailable.",
        inputSchema: z.object({}),
        execute: async () => {
          const { data: thisUnit, error: e1 } = await supabase
            .from("units")
            .select("price_monthly, buildings!inner(neighborhood)")
            .eq("id", unitId)
            .single();
          if (e1 || !thisUnit) return { error: e1?.message, units: [] };
          const hood = (thisUnit.buildings as any)?.neighborhood;
          const price = Number(thisUnit.price_monthly);
          if (!hood) return { units: [] };

          const { data, error } = await supabase
            .from("units")
            .select(
              "id, name, price_monthly, status, photos, buildings!inner(name, neighborhood)",
            )
            .eq("status", "available")
            .eq("buildings.neighborhood", hood)
            .gte("price_monthly", Math.floor(price * 0.75))
            .lte("price_monthly", Math.ceil(price * 1.25))
            .neq("id", unitId)
            .limit(4);
          if (error) return { error: error.message, units: [] };
          return { units: data ?? [] };
        },
      }),
    };

    const gateway = createLovableAiGatewayProvider(apiKey);
    const model = gateway("google/gemini-3-flash-preview");

    const result = streamText({
      model,
      system: systemPrompt(unitId),
      messages: await convertToModelMessages(messages),
      tools,
      stopWhen: stepCountIs(4),
    });

    return result.toUIMessageStreamResponse({ headers: corsHeaders });
  } catch (err) {
    console.error("unit-concierge error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
