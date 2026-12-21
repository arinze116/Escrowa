export function buildDealUrl(origin: string, dealId: bigint | string): string {
  return `${origin.replace(/\/+$/, "")}/deal/${dealId.toString()}`;
}

export function buildWhatsAppShareUrl(
  dealUrl: string,
  title: string,
  amountLabel: string,
): string {
  const text = [
    `I'm using Escrowa on Stellar Testnet for "${title}".`,
    `Amount: ${amountLabel}.`,
    `Review and fund this deal here: ${dealUrl}`,
  ].join(" ");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
