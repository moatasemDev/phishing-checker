import type { VerdictResult } from "./types";
export const VERDICT_META: Record<
  VerdictResult["verdict"],
  { label: string; advice: string[] }
> = {
  phishing: {
    label: "Potential phishing",
    advice: [
      "Do not click any link and do not download attachments.",
      "Do not reply to the sender.",
      "Report the message to your IT or security team, then delete it.",
      "If you already entered credentials anywhere it led you, change that password from the official site and turn on two-factor authentication.",
    ],
  },
  suspicious: {
    label: "Suspicious",
    advice: [
      "Do not click links inside the message.",
      "Open the service's official website or app directly and check there instead.",
      "Verify the request with the sender through a separate channel (call or a new message).",
      "When in doubt, treat it as phishing.",
    ],
  },
  safe: {
    label: "Safe",
    advice: [
      "No red flags were found in this message.",
      "Stay alert anyway: confirm the sender's address before acting on links, attachments, or payment requests.",
    ],
  },
};
