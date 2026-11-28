import { Helpline } from "@/lib/types";

export const verifiedFallback: Helpline[] = [
  { id: 1, name: "Emergency Response Support System 112", category: "Emergency", phone_number: "112", department: "Ministry of Home Affairs / State and UT ERSS", state: "All India", coverage: "National", operating_hours: "All kinds of emergencies", official_url: "https://www.mha.gov.in/emergency-response-support-system-erss", verification_status: "verified", verified_at: "2026-11-28" },
  { id: 2, name: "Women Helpline", category: "Women safety", phone_number: "181", department: "State/UT Women Helpline services", state: "All India", coverage: "National", operating_hours: "Availability and arrangements vary by State/UT", official_url: "https://bprd.mha.gov.in/uploads/pdf/1792750541_0b81a842e81fcfceb1d2.pdf", verification_status: "verified", verified_at: "2026-11-28" },
  { id: 3, name: "Child Helpline", category: "Child safety", phone_number: "1098", department: "Ministry of Women and Child Development / State and District Child Protection Units", state: "All India", coverage: "National", operating_hours: "24 hours", official_url: "https://www.wcd.gov.in/offerings/child-helpline-1098", verification_status: "verified", verified_at: "2026-11-28" },
  { id: 4, name: "Cyber financial fraud helpline", category: "Cybercrime and online fraud", phone_number: "1930", department: "Indian Cyber Crime Coordination Centre, Ministry of Home Affairs", state: "All India", coverage: "National", operating_hours: "For reporting financial cyber fraud", official_url: "https://www.cybercrime.gov.in/", verification_status: "verified", verified_at: "2026-11-28" },
  { id: 5, name: "NALSA legal aid helpline", category: "Legal aid", phone_number: "15100", department: "National Legal Services Authority", state: "All India", coverage: "National", operating_hours: "Toll-free; check the official site for current details", official_url: "https://nalsa.gov.in/promoting-inclusive-legal-system/", verification_status: "verified", verified_at: "2026-11-28" },
  { id: 6, name: "National Consumer Helpline", category: "Consumer protection", phone_number: "1915", department: "Department of Consumer Affairs", state: "All India", coverage: "National", operating_hours: "08:00–20:00, daily except national holidays", official_url: "https://consumerhelpline.gov.in/public/contact", verification_status: "verified", verified_at: "2026-11-28" },
  { id: 7, name: "National Consumer Helpline (alternate)", category: "Consumer protection", phone_number: "1800-11-4000", department: "Department of Consumer Affairs", state: "All India", coverage: "National", operating_hours: "08:00–20:00, daily except national holidays", official_url: "https://consumerhelpline.gov.in/public/contact", verification_status: "verified", verified_at: "2026-11-28" },
  { id: 8, name: "Passport Seva National Call Centre", category: "Passport services", phone_number: "1800-258-1800", department: "Ministry of External Affairs", state: "All India", coverage: "National", operating_hours: "Citizen service support 08:00–22:00; IVRS 24 hours", official_url: "https://www.passportindia.gov.in/psp/contactUs", verification_status: "verified", verified_at: "2026-11-28" }
];

export const emergencyCategories = [
  { id: "police", label: "Police assistance", help: "If there is immediate danger, move to a safer public place if possible and call 112. Do not approach a person who may harm you." },
  { id: "women", label: "Women safety", help: "For immediate danger, call 112. The 181 Women Helpline is listed in MHA guidance; local service arrangements may vary by State or UT." },
  { id: "child", label: "Child safety", help: "If a child is in immediate danger, call 112 or Child Helpline 1098. Share the child's location and immediate safety needs with the official responder." },
  { id: "cyber", label: "Cybercrime or online fraud", help: "For a suspected financial cyber fraud, report promptly on 1930 and the official cybercrime portal. Contact your bank using its official channel if money or account access is at risk." },
  { id: "domestic", label: "Domestic violence", help: "If you are in immediate danger, call 112 or move to a safer place if you can do so safely. A legal aid authority can explain support options." },
  { id: "medical", label: "Medical emergency", help: "Call 112 for emergency assistance. Give the responder the location and the immediate medical concern. Follow instructions from qualified emergency personnel." },
  { id: "fire", label: "Fire emergency", help: "Move away from the fire and smoke, alert others only if safe, and call 112. Do not re-enter a building to retrieve belongings." },
  { id: "senior", label: "Senior citizen assistance", help: "For immediate danger or urgent medical help, call 112. For non-emergency support, contact the relevant State or District authority through its official website." },
  { id: "legal", label: "Legal aid", help: "Call NALSA's toll-free helpline 15100 or contact the nearest State or District Legal Services Authority. Eligibility and local contact routes can vary." },
  { id: "trafficking", label: "Human trafficking", help: "If someone is in immediate danger, call 112. NALSA lists victims of trafficking among groups eligible to seek legal aid; contact 15100 for legal services information." }
];

export const emergencyPhoneMap: Record<string, string[]> = {
  police: ["112"], women: ["112", "181"], child: ["112", "1098"], cyber: ["1930", "112"],
  domestic: ["112", "181"], medical: ["112"], fire: ["112"], senior: ["112"],
  legal: ["15100"], trafficking: ["112", "15100"]
};
