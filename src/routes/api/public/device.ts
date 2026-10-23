import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Hardware integration boundary. Devices authenticate with their own device ID + key
// (only a hash is stored). Unlock commands only exist after a granted access decision.
const body = z.object({
  action: z.enum(["heartbeat", "poll", "ack"]),
  command_id: z.string().uuid().optional(),
  success: z.boolean().optional(),
  failure_code: z.string().max(60).optional(),
});

export const Route = createFileRoute("/api/public/device")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const deviceId = request.headers.get("x-device-id") ?? "";
        const key = request.headers.get("x-device-key") ?? "";
        if (!/^[0-9a-f-]{36}$/i.test(deviceId) || key.length < 10) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
        let parsed;
        try {
          parsed = body.parse(await request.json());
        } catch {
          return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.rpc("device_api", {
          _device: deviceId, _key: key, _action: parsed.action,
          ...(parsed.command_id ? { _command: parsed.command_id } : {}),
          ...(parsed.success !== undefined ? { _success: parsed.success } : {}),
          ...(parsed.failure_code ? { _failure: parsed.failure_code } : {}),
        });
        if (error) return Response.json({ ok: false, error: "server_error" }, { status: 500 });
        const res = data as { ok: boolean; error?: string };
        return Response.json(res, { status: res.ok ? 200 : res.error === "unauthorized" ? 401 : 400, headers: { "cache-control": "no-store" } });
      },
    },
  },
});
