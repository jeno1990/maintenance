import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface AiResult {
  name: string;
  manufacturer: string;
  barcode?: string;
  expiryDate?: string;
  departmentSlug: string;
  locationName?: string;
  metadata: Record<string, string>;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    const formData = await req.formData();
    const image = formData.get("image") as File;

    if (!image) {
      return new Response(JSON.stringify({ error: "No image provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!geminiKey) {
      const mock: AiResult = {
        name: "9V Door Lock Battery",
        manufacturer: "Energizer",
        barcode: `BAR-AI-${Date.now().toString(36).toUpperCase()}`,
        expiryDate: "2028-06-01",
        departmentSlug: "maintenance",
        locationName: "Main Store",
        metadata: {
          model: "EN22",
          notes: "Mock response — set GEMINI_API_KEY for real AI",
        },
      };
      return new Response(JSON.stringify(mock), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const bytes = await image.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(bytes).reduce(
        (data, byte) => data + String.fromCharCode(byte),
        ""
      )
    );
    const mimeType = image.type || "image/jpeg";

    const prompt = `Analyze this maintenance/inventory product image. Return ONLY valid JSON with these fields:
{
  "name": "product name",
  "manufacturer": "brand",
  "barcode": "if visible",
  "expiryDate": "YYYY-MM-DD if visible",
  "departmentSlug": "maintenance|housekeeping|kitchen|operations",
  "locationName": "suggested storage location if inferable",
  "metadata": { "model": "", "filterType": "", "paintCode": "", "notes": "" }
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.2 },
        }),
      }
    );

    if (!geminiRes.ok) {
      throw new Error(`Gemini API error: ${geminiRes.status}`);
    }

    const geminiData = await geminiRes.json();
    const text =
      geminiData.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : text) as AiResult;

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
