import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface OfflineAction {
  id: string;
  type: string;
  payload: Record<string, unknown>;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { actions } = (await req.json()) as { actions: OfflineAction[] };
    const results: { id: string; success: boolean; error?: string }[] = [];

    for (const action of actions) {
      try {
        switch (action.type) {
          case "inventory_adjust": {
            const { itemId, delta, userId, note } = action.payload as {
              itemId: string;
              delta: number;
              userId: string;
              note?: string;
            };
            const { data: item } = await supabase
              .from("items")
              .select("quantity")
              .eq("id", itemId)
              .single();
            if (!item) throw new Error("Item not found");
            const quantityAfter = Math.max(0, item.quantity + delta);
            await supabase
              .from("items")
              .update({ quantity: quantityAfter })
              .eq("id", itemId);
            await supabase.from("inventory_adjustments").insert({
              item_id: itemId,
              delta,
              quantity_after: quantityAfter,
              user_id: userId,
              note,
            });
            break;
          }
          case "task_create": {
            await supabase.from("tasks").insert(action.payload);
            break;
          }
          case "task_update": {
            const { id, updates } = action.payload as {
              id: string;
              updates: Record<string, unknown>;
            };
            await supabase.from("tasks").update(updates).eq("id", id);
            break;
          }
          case "note_create": {
            await supabase.from("notes").insert(action.payload);
            break;
          }
          default:
            throw new Error(`Unknown action: ${action.type}`);
        }
        results.push({ id: action.id, success: true });
      } catch (err) {
        results.push({
          id: action.id,
          success: false,
          error: err instanceof Error ? err.message : "Failed",
        });
      }
    }

    return new Response(JSON.stringify({ results }), {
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
