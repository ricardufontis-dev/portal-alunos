import { NextRequest, NextResponse } from "next/server";
// Versao 009: busca externa com IA (Gemini Flash-Lite gratuito).
// So roda quando o usuario clica na lupa/Enter; busca interna nao gasta cota.
// Sem GEMINI_API_KEY configurada, responde 503 sem cobrar nada.
export async function POST(req: NextRequest) {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) return NextResponse.json({ erro: "IA ainda não configurada. Falta a chave do Gemini no servidor." }, { status: 503 });
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ erro: "Entre no portal para buscar." }, { status: 401 });
  const urlSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const confere = await fetch(`${urlSupabase}/auth/v1/user`, { headers: { apikey: anon || "", Authorization: `Bearer ${token}` } });
  if (!confere.ok) return NextResponse.json({ erro: "Sessão inválida." }, { status: 401 });
  const { termo } = await req.json().catch(() => ({ termo: "" }));
  const busca = String(termo || "").trim().slice(0, 300);
  if (busca.length < 3) return NextResponse.json({ erro: "Digite um trecho maior." }, { status: 400 });
  const chamar = (modelo: string, comBusca: boolean) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `Identifique a música pelo trecho ou busca: "${busca}". Use a busca web e liste até 5 candidatos prováveis com o título exato da música, cada um em uma linha no formato: Título — Artista — URL. Priorize páginas de cifra, especialmente Cifra Club, e inclua pelo menos um candidato do Cifra Club quando existir. Use somente URLs reais encontradas na busca, nunca invente nem monte URL pelo padrão do site. Não reproduza letra nem cifra completa, só título, artista e link.` }] }],
      ...(comBusca ? { tools: [{ google_search: {} }] } : {}),
    }),
  });
  // 11.01: se um modelo Lite estiver sem cota no projeto, tenta o outro Lite e depois sem busca web.
  let resposta = await chamar(process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", true);
  if (resposta.status === 429) resposta = await chamar("gemini-3.1-flash-lite", true);
  if (resposta.status === 429) resposta = await chamar("gemini-3.1-flash-lite", false);
  if (resposta.status === 429) return NextResponse.json({ erro: "Cota gratuita da IA de hoje acabou. Tente amanhã." }, { status: 429 });
  if (!resposta.ok) return NextResponse.json({ erro: "A IA não respondeu agora." }, { status: 502 });
  const dados = await resposta.json();
  const texto: string = dados?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("\n") || "";
  const fontes = (dados?.candidates?.[0]?.groundingMetadata?.groundingChunks || [])
    .map((c: { web?: { uri?: string; title?: string } }) => ({ rotulo: c.web?.title || "", url: c.web?.uri || "" }))
    .filter((c: { rotulo: string; url: string }) => c.url);
  const candidatos = fontes.length ? fontes.slice(0, 8) : texto.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8).map((linha) => {
    const url = linha.match(/https?:\/\/\S+/)?.[0]?.replace(/[).,]+$/, "") || "";
    const rotulo = linha.replace(url, "").replace(/^[-*\d.\s]+/, "").trim();
    // Sem fonte real da busca web, nao entrega URL inventada: abre a busca do titulo+artista.
    return { rotulo, url: `https://www.google.com/search?q=${encodeURIComponent("site:cifraclub.com.br " + rotulo)}` };
  }).filter((c) => c.rotulo && c.rotulo.includes("—") && !/^(aqui|com base|segue)/i.test(c.rotulo));
  const unicos = [...new Map(candidatos.map((c: { rotulo: string; url: string }) => [c.rotulo.toLowerCase(), c])).values()];
  return NextResponse.json({ candidatos: unicos });
}
