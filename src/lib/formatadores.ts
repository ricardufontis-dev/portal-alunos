export function formatarNota(valor: number | string | null | undefined): string {
  const num = Number(valor ?? 0);
  if (Number.isNaN(num)) return "0,0";
  return num.toFixed(1).replace(".", ",");
}

export function formatarDataHoraBR(dataIso: string | null | undefined): string {
  if (!dataIso) return "Nunca acessou";
  const data = new Date(dataIso);
  if (Number.isNaN(data.getTime())) return "Data inválida";

  const dataStr = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(data);

  const horaStr = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);

  return `${dataStr} às ${horaStr}`;
}