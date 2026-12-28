import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.102.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Conta inicial do administrador, criada com o e-mail informado no cadastro.
const ADMIN_EMAIL_BY_USERNAME: Record<string, string> = {
  marcio: "marcio-lsramos@educar.rs.gov.br",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Método não permitido." }, { status: 405, headers: cors });

  try {
    const { username, password } = await req.json();
    if (typeof username !== "string" || typeof password !== "string" || !username.trim() || !password) {
      return Response.json({ error: "Informe nome de usuário e senha." }, { status: 400, headers: cors });
    }
    const normalized = username.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(normalized)) {
      return Response.json({ error: "Nome de usuário inválido." }, { status: 400, headers: cors });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anon) throw new Error("Configuração de autenticação indisponível.");

    const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const email = ADMIN_EMAIL_BY_USERNAME[normalized] ?? (normalized + "@login.ktoque.app");
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      return Response.json({ error: "Nome de usuário ou senha incorretos." }, { status: 401, headers: cors });
    }
    return Response.json({ session: data.session, user: data.user }, { headers: cors });
  } catch (_error) {
    return Response.json({ error: "Não foi possível realizar o acesso. Tente novamente." }, { status: 500, headers: cors });
  }
});