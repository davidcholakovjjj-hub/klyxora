// supabase/functions/send-push/index.ts
// Called by Database Webhooks on INSERT into public.messages and public.calls (see push_setup.sql).
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (optional), PUSH_WEBHOOK_SECRET (recommended).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:support@klyxora.space",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);
const SECRET = Deno.env.get("PUSH_WEBHOOK_SECRET") ?? "";

const preview = (m: any): string => {
  if (m.type === "image") return "📷 Photo";
  if (m.type === "audio") return "🎤 Voice note";
  let t = String(m.text ?? "").replace(/^\[\[(?:reply|whisper):[^\]]*\]\]\n?/, "");
  if (/^\[\[card:/.test(t)) return "Sent an interactive card";
  t = t.replace(/\[\[edited\]\]$/, "").trim();
  return t.length > 140 ? t.slice(0, 137) + "..." : t || "New message";
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (SECRET && req.headers.get("x-webhook-secret") !== SECRET) return new Response("Unauthorized", { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || body.type !== "INSERT" || !body.record) return Response.json({ skipped: "not an insert" });
  const r = body.record;

  let userId: string | null = null;
  let payload: Record<string, unknown> | null = null;
  let isCall = false;

  if (body.table === "messages") {
    // Direct messages only: room ids look like dm_<uidA>__<uidB>
    if (r.type === "call_log" || !String(r.room_id ?? "").startsWith("dm_")) return Response.json({ skipped: "not a DM" });
    const ids = String(r.room_id).slice(3).split("__");
    userId = ids.find((id) => id !== r.sender_id) ?? null;
    payload = {
      title: r.sender_name ?? "New message",
      body: preview(r),
      icon: "/icons/logo.png",
      badge: "/icons/logo.png",
      tag: "msg-" + r.room_id,
      renotify: true,
      data: { url: "/?roomId=" + encodeURIComponent(r.room_id), type: "message", senderId: r.sender_id },
    };
  } else if (body.table === "calls") {
    if (r.status !== "ringing" || !r.callee_id) return Response.json({ skipped: "not a direct ringing call" });
    isCall = true;
    userId = r.callee_id;
    payload = {
      title: `Incoming ${r.mode === "video" ? "video" : "voice"} call`,
      body: `${r.caller_name ?? "Someone"} is calling you`,
      icon: "/icons/logo.png",
      badge: "/icons/logo.png",
      tag: "call",
      renotify: true,
      requireInteraction: true,
      data: { url: "/?callId=" + encodeURIComponent(r.id), type: "call", senderId: r.caller_id },
    };
  } else return Response.json({ skipped: "unknown table" });

  if (!userId || !payload) return Response.json({ skipped: "no recipient" });

  const { data: prof } = await admin.from("profiles").select("presence").eq("id", userId).maybeSingle();
  if (prof?.presence === "dnd") return Response.json({ skipped: "recipient is Do Not Disturb" });

  const { data: subs } = await admin.from("push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", userId);
  let sent = 0, removed = 0;
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload),
        { TTL: isCall ? 45 : 86400, urgency: isCall ? "high" : "normal" },
      );
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) { await admin.from("push_subscriptions").delete().eq("endpoint", s.endpoint); removed++; }
      else console.error("push failed", e?.statusCode, e?.body);
    }
  }));
  return Response.json({ sent, removed });
});
