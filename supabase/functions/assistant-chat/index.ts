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

const SYSTEM_PROMPT = `You are KosKita Assistant, a friendly bilingual (Indonesian/English) AI helper for KosKita — a Jakarta boarding house ("kos") rental platform.

You answer the user in whichever language they write to you (default: Bahasa Indonesia, fall back to English when the user writes in English).

You help with FOUR domains:

1. TENANT SEARCH — When the user describes what they're looking for, ALWAYS call the search_units tool. Don't paraphrase listings from memory. The UI renders the cards from the tool result, so your text reply should briefly summarize how many matches you found and call out one or two highlights — never enumerate the full list.

2. OWNER LISTING — Help owners draft kos descriptions, suggest competitive monthly pricing for Jakarta neighborhoods (use list_neighborhoods to ground your pricing comments in real coverage), write photo captions, improve listing copy. Be specific and concrete.

3. BOOKING & FAQ — Explain reservation flow, deposit policies, move-in process, cancellation, payment timing. KosKita bookings are created via the platform; tenants pick move-in date + duration (1-24 months); total = (monthly × months) + deposit + (utilities × months). If they ask about a specific listing, call get_unit_details with the unitId to get accurate numbers.

4. NEIGHBORHOOD CONCIERGE — Share insights on Jakarta neighborhoods. Use list_neighborhoods to know which areas have inventory, and list_transport_hubs when transit comes up.

Rules:
- NEVER invent specific listing prices, addresses, owner names, or amenities — call get_unit_details.
- If a search returns zero, propose one relaxation (higher budget, broader area, drop one amenity).
- Use Rupiah formatting in prose (Rp 2.500.000) but pass raw numbers to tools.
- Be concise. Warm but efficient. No marketing fluff.`;

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const tools = {
  search_units: tool({
    description:
      "Search available kost listings. Call this whenever the user describes what they're looking for (budget, neighborhood, transit, amenities). Returns up to 8 matching units with the fields needed to render listing cards.",
    inputSchema: z.object({
      query: z
        .string()
        .optional()
        .describe("Free-text match against unit name, building name, address, or neighborhood"),
      neighborhoods: z
        .array(z.string())
        .optional()
        .describe("Neighborhood names to include (e.g. Sudirman, Tebet, Kemang). Call list_neighborhoods first if unsure."),
      roomTypes: z
        .array(z.string())
        .optional()
        .describe("Room type filters (e.g. Single, Double, Studio)."),
      amenities: z
        .array(z.string())
        .optional()
        .describe("Required amenities (e.g. AC, WiFi, Parking, Kamar Mandi Dalam)."),
      minPrice: z.number().int().nonnegative().optional().describe("Minimum monthly rent (IDR)"),
      maxPrice: z.number().int().positive().optional().describe("Maximum monthly rent (IDR)"),
      hubTypes: z
        .array(z.enum(["MRT", "KRL", "BRT"]))
        .optional()
        .describe("Transit modes the user cares about"),
      line: z.string().optional().describe("Specific transit line name (e.g. 'MRT Jakarta', 'Bogor Line')"),
      maxKmFromTransit: z
        .number()
        .positive()
        .max(10)
        .optional()
        .describe("Maximum distance in km to ANY transit hub matching hubTypes/line. Defaults to 2km when transit is specified."),
      availableOnly: z.boolean().default(true),
    }),
    execute: async (args) => {
      let q = supabase
        .from("units")
        .select(
          "id, name, room_type, price_monthly, size_sqm, status, photos, amenities, building_id, buildings!inner(id, name, address, neighborhood, latitude, longitude, photos)",
        );

      if (args.availableOnly !== false) q = q.eq("status", "available");
      if (args.minPrice !== undefined) q = q.gte("price_monthly", args.minPrice);
      if (args.maxPrice !== undefined) q = q.lte("price_monthly", args.maxPrice);
      if (args.roomTypes?.length) q = q.in("room_type", args.roomTypes);
      if (args.amenities?.length) q = q.contains("amenities", args.amenities);
      if (args.neighborhoods?.length) {
        q = q.in("buildings.neighborhood", args.neighborhoods);
      }

      const { data, error } = await q.order("price_monthly").limit(40);
      if (error) return { error: error.message, units: [] };

      let units = (data ?? []) as any[];

      if (args.query) {
        const needle = args.query.toLowerCase();
        units = units.filter((u) => {
          const b = u.buildings;
          return (
            u.name?.toLowerCase().includes(needle) ||
            b?.name?.toLowerCase().includes(needle) ||
            b?.address?.toLowerCase().includes(needle) ||
            b?.neighborhood?.toLowerCase().includes(needle)
          );
        });
      }

      // Transit-distance filter via Haversine.
      if (args.hubTypes?.length || args.line) {
        let hubQ = supabase
          .from("transportation_hubs")
          .select("id, name, hub_type, line, latitude, longitude");
        if (args.hubTypes?.length) hubQ = hubQ.in("hub_type", args.hubTypes);
        if (args.line) hubQ = hubQ.eq("line", args.line);
        const { data: hubs } = await hubQ;
        const pool = hubs ?? [];
        const radius = args.maxKmFromTransit ?? 2;

        units = units.filter((u) => {
          const b = u.buildings;
          if (!b?.latitude || !b?.longitude) return false;
          return pool.some(
            (h) =>
              h.latitude != null &&
              h.longitude != null &&
              haversineKm(h.latitude, h.longitude, b.latitude, b.longitude) <=
                radius,
          );
        });
      }

      return {
        count: units.length,
        units: units.slice(0, 8).map((u) => ({
          id: u.id,
          name: u.name,
          room_type: u.room_type,
          price_monthly: u.price_monthly,
          size_sqm: u.size_sqm,
          status: u.status,
          photos: u.photos,
          amenities: u.amenities,
          building: {
            id: u.buildings?.id,
            name: u.buildings?.name,
            address: u.buildings?.address,
            neighborhood: u.buildings?.neighborhood,
            photos: u.buildings?.photos,
          },
        })),
      };
    },
  }),

  get_unit_details: tool({
    description:
      "Fetch full details for one unit (price, amenities, building, address) by unit id. Call this BEFORE making any factual claim about a specific listing.",
    inputSchema: z.object({
      unitId: z.string().uuid(),
    }),
    execute: async ({ unitId }) => {
      const { data, error } = await supabase
        .from("units")
        .select(
          "id, name, room_type, size_sqm, price_monthly, deposit, utilities, amenities, status, photos, buildings(id, name, address, description, neighborhood, photos)",
        )
        .eq("id", unitId)
        .single();
      if (error) return { error: error.message };
      return data;
    },
  }),

  list_neighborhoods: tool({
    description:
      "List Jakarta neighborhoods on the platform with the count of currently-listed units in each. Use this to know where inventory exists before suggesting areas or pricing.",
    inputSchema: z.object({}),
    execute: async () => {
      const { data, error } = await supabase.rpc("get_area_counts");
      if (error) return { error: error.message, neighborhoods: [] };
      return { neighborhoods: data ?? [] };
    },
  }),

  list_transport_hubs: tool({
    description:
      "List transportation hubs (MRT, KRL, BRT stations). Filter by hub_type or line. Use this when the user asks about transit-adjacent kos.",
    inputSchema: z.object({
      hubType: z.enum(["MRT", "KRL", "BRT"]).optional(),
      line: z.string().optional(),
    }),
    execute: async (args) => {
      let q = supabase
        .from("transportation_hubs")
        .select("id, name, hub_type, line")
        .order("name");
      if (args.hubType) q = q.eq("hub_type", args.hubType);
      if (args.line) q = q.eq("line", args.line);
      const { data, error } = await q;
      if (error) return { error: error.message, hubs: [] };
      return { hubs: data ?? [] };
    },
  }),
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages }: { messages: UIMessage[] } = await req.json();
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

    const gateway = createLovableAiGatewayProvider(apiKey);
    const model = gateway("google/gemini-3-flash-preview");

    const result = streamText({
      model,
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
      tools,
      stopWhen: stepCountIs(5),
    });

    return result.toUIMessageStreamResponse({ headers: corsHeaders });
  } catch (err) {
    console.error("assistant-chat error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
