import type { Conversation } from "./types";

/** A drawing on a 40 × 40 circle: white shapes with details in a dark shade of the circle's color, like the two robots. */
export interface Picture {
  /** White areas. */
  body?: string;
  /** White strokes. */
  wire?: string;
  /** Dark areas. */
  ink?: string;
  /** Dark strokes. */
  line?: string;
}

const box = (x: number, y: number, width: number, height: number, r: number): string =>
  `M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - width}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - height}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const dot = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** Whole words, also with a common ending. */
const about = (words: string): RegExp => new RegExp(`\\b(?:${words})(?:s|es|d|ed|ing)?\\b`, "i");

/** The first line that fits a title wins, so narrow subjects come before wide ones. */
const SUBJECTS: Array<Picture & { words: RegExp }> = [
  // camera
  { words: about("photo|picture|image|camera|selfie|screenshot|wallpaper|album|jpe?g|png"), body: `M14.6 14.5l1.7-3a2.2 2.2 0 0 1 1.9-1.1h3.6a2.2 2.2 0 0 1 1.9 1.1l1.7 3z${box(8.5, 13.5, 23, 16.5, 3.6)}`, ink: dot(27.4, 17.4, 1.1), line: dot(20, 21.8, 4) },
  // play button
  { words: about("video|movie|film|youtube|clip|netflix|footage|subtitle|stream"), body: box(8.5, 11.5, 23, 17, 4), ink: "M17.8 16v8l6.6-4z", line: "M17.8 16v8l6.6-4z" },
  // notes
  { words: about("music|song|audio|podcast|playlist|sound|voice|spotify|mp3|microphone|speaker|transcribe|transcribing|transcript"), body: `${dot(13.7, 27, 3.3)}${dot(25.6, 24.6, 3.3)}M15.7 12.6l12-2.6v4.4l-12 2.6z`, wire: "M15.8 26.6V13.4M27.6 24.2V10.9" },
  // rain cloud
  { words: about("weather|forecast|rain|snow"), body: "M13.6 24.5a5.7 5.7 0 0 1-1-11.3 7.4 7.4 0 0 1 14.3-1.2 6.3 6.3 0 0 1-.5 12.5z", wire: "M14.8 28.3l-1 2.4M20.6 28.3l-1 2.4M26.4 28.3l-1 2.4" },
  // envelope
  { words: about("e-?mail|mail|inbox|gmail|outlook|newsletter|spam"), body: box(8.5, 12, 23, 16.5, 3.4), line: "M12.4 16.6l7.6 5.7 7.6-5.7" },
  // coin
  { words: about("tax|invoice|budget|bank|money|bill|receipt|salary|payment|finance|expense|loan|insurance|crypto|stock"), body: dot(20, 20, 11), line: "M23.7 16.4c-.7-1.2-2-1.8-3.6-1.8-2.1 0-3.7 1-3.7 2.7 0 3.9 7.4 1.6 7.4 5.4 0 1.7-1.7 2.8-3.8 2.8-1.8 0-3.1-.7-3.9-2M20 12.6v14.8" },
  // bag
  { words: about("buy|shop|shopping|purchase|amazon|price|deal|gift|cheap|cheaper|cheapest"), body: "M12.4 15.5h15.2a1.7 1.7 0 0 1 1.7 1.6l.8 10.6a3 3 0 0 1-3 3.3H12.9a3 3 0 0 1-3-3.3l.8-10.6a1.7 1.7 0 0 1 1.7-1.6z", wire: "M15.6 15.5v-1.6a4.4 4.4 0 0 1 8.8 0v1.6", line: "M15.6 19.6c0 5.6 8.8 5.6 8.8 0" },
  // calendar
  { words: about("calendar|schedule|meeting|appointment|reminder|deadline|event|birthday|agenda|timetable|alarm|timer"), body: box(9.5, 11.5, 21, 19, 3.6), wire: "M15.2 9.6v3M24.8 9.6v3", ink: `${dot(15.6, 22, 1.4)}${dot(20, 22, 1.4)}${dot(24.4, 22, 1.4)}${dot(15.6, 26.4, 1.4)}${dot(20, 26.4, 1.4)}`, line: "M10 17.2h20" },
  // place on a map
  { words: about("trip|travel|flight|hotel|vacation|holiday|route|map|itinerary|airport|visa"), body: "M20 31.4s-9-7.6-9-13.6a9 9 0 0 1 18 0c0 6-9 13.6-9 13.6z", ink: dot(20, 17.8, 3.2) },
  // steaming bowl
  { words: about("recipe|cook|food|dinner|lunch|breakfast|meal|restaurant|grocery|groceries|kitchen|pizza|coffee"), body: "M9.6 19.6h20.8a1 1 0 0 1 1 1.1c-.4 4.2-3 7.7-6.6 9.3v.3a1.2 1.2 0 0 1-1.2 1.2h-7.2a1.2 1.2 0 0 1-1.2-1.2V30c-3.6-1.6-6.2-5.1-6.6-9.3a1 1 0 0 1 1-1.1z", wire: "M16.2 15.8c-1.4-1.7 1.4-2.9 0-4.8M23.2 15.8c-1.4-1.7 1.4-2.9 0-4.8" },
  // heart with a pulse
  { words: about("health|doctor|fitness|workout|gym|exercise|medicine|symptom|diet"), body: "M20 30.8S8.6 24.3 8.6 16.8a6.2 6.2 0 0 1 11.4-3.3 6.2 6.2 0 0 1 11.4 3.3c0 7.5-11.4 14-11.4 14z", line: "M12.4 20.3h3.8l2.3-3.7 3.2 6.4 1.7-2.7h4.2" },
  // gamepad
  { words: about("game|gaming|steam|fps|xbox|playstation|nintendo|minecraft"), body: "M14.2 12.8h11.6a7 7 0 0 1 6.9 5.9l1.1 6.9a3.3 3.3 0 0 1-5.8 2.6l-2.7-3.4H14.7L12 28.2a3.3 3.3 0 0 1-5.8-2.6l1.1-6.9a7 7 0 0 1 6.9-5.9z", ink: `${dot(24.8, 17.3, 1.4)}${dot(27.4, 20.2, 1.4)}`, line: "M14.3 16.4v4.8M11.9 18.8h4.8" },
  // house
  { words: about("house|apartment|rent|landlord|furniture|garden|household|smart home|move out|moving out"), body: "M18.5 9.5a2.3 2.3 0 0 1 3 0l9.6 8.1a1.1 1.1 0 0 1-.7 1.9h-1.6v8.3a2.7 2.7 0 0 1-2.7 2.7H13.9a2.7 2.7 0 0 1-2.7-2.7v-8.3H9.6a1.1 1.1 0 0 1-.7-1.9z", ink: "M17.2 30.5v-5.7a1.5 1.5 0 0 1 1.5-1.5h2.6a1.5 1.5 0 0 1 1.5 1.5v5.7z" },
  // briefcase
  { words: about("job|career|interview|resume|cv|office|client|coworker|colleague"), body: box(8.5, 14.5, 23, 15.5, 3.5), wire: "M15.8 14.5v-1.5a2.3 2.3 0 0 1 2.3-2.3h3.8a2.3 2.3 0 0 1 2.3 2.3v1.5", line: "M9 21.7h22M20 20v3.4" },
  // battery
  { words: about("battery|batteries|charge|charger|charging|power|energy|plug|plugged|drain|standby|hibernate|sleep mode"), body: `${box(7.5, 13, 22.5, 14, 3.6)}M31.2 17.2h.4a1.7 1.7 0 0 1 1.7 1.7v2.2a1.7 1.7 0 0 1-1.7 1.7h-.4z`, ink: "M19.9 14.9l-5.2 6h3.5l-1 4.2 5.3-6H19z" },
  // fan
  { words: about("fan|cooling|heat|hot|temperature|thermal|overheat|noise|noisy|loud"), body: "M18.69 24.9a6.81 6.81 0 0 1 -9.65-7.84l6.06 1.62a6.81 6.81 0 0 1 7.84-9.65l-1.62 6.06a6.81 6.81 0 0 1 9.65 7.84l-6.06-1.62a6.81 6.81 0 0 1 -7.84 9.65l1.62-6.06z", ink: dot(20, 20, 2) },
  // waves
  { words: about("wi-?fi|network|internet|router|ethernet|vpn|dns|tailscale|ping|lan|bluetooth|hotspot|ssh|proxy|connection"), body: dot(20, 28.2, 2.3), wire: "M9.3 17.9a15.2 15.2 0 0 1 21.4 0M13.1 22.5a9.7 9.7 0 0 1 13.8 0" },
  // lock
  { words: about("password|security|secure|virus|malware|firewall|encrypt|login|privacy|hack|2fa|permission|phishing"), body: box(10.5, 17.5, 19, 13.5, 3.5), wire: "M14.6 17.5v-3a5.4 5.4 0 0 1 10.8 0v3", ink: dot(20, 23, 2), line: "M20 23.5v3" },
  // two drives
  { words: about("backup|disk|drive|storage|ssd|nas|usb|archive|restore|sync|cloud|server|onedrive|dropbox"), body: `${box(9, 10.5, 22, 8.5, 3)}${box(9, 21, 22, 8.5, 3)}`, ink: `${dot(26.6, 14.75, 1.4)}${dot(26.6, 25.25, 1.4)}`, line: "M13.4 14.75h6M13.4 25.25h6" },
  // dial
  { words: about("speed|performance|slow|slower|fast|faster|benchmark|latency|optimi[sz]e|lag|laggy"), body: dot(20, 20.5, 11), ink: dot(20, 22.5, 2.2), line: "M20 22.5l4.6-5.6M13 22.5h.6M14.9 16.4l.4.4M20 13.7v.5M26.4 22.5h.6" },
  // chip
  { words: about("model|llm|gpu|cpu|vram|ram|memory|hardware|cuda|ai|agent|prompt|qwen|mistral|llama|deepseek|muse|inference"), body: box(11.5, 11.5, 17, 17, 3.5), wire: "M16.2 9v2.5M23.8 9v2.5M16.2 28.5V31M23.8 28.5V31M9 16.2h2.5M9 23.8h2.5M28.5 16.2H31M28.5 23.8H31", ink: box(16.5, 16.5, 7, 7, 1.5) },
  // terminal
  { words: about("cod(?:e|ing)|python|javascript|typescript|java|rust|script|program|programming|debug|debugging|bug|git|github|repo|api|function|compile|sql|regex|refactor|unit test|pytest|npm|docker|json|css|terminal|powershell|bash"), body: box(8.5, 10.5, 23, 19, 3.8), line: "M13.4 16l4 4-4 4M20.6 24.3h5.8" },
  // globe
  { words: about("web|website|browser|chrome|safari|firefox|html|url|link|domain|seo|scrape|online"), body: dot(20, 20, 11), line: "M9.5 20h21M20 9.5c-6.4 6-6.4 15 0 21M20 9.5c6.4 6 6.4 15 0 21" },
  // bulb
  { words: about("idea|brainstorm|suggest|suggestion|inspiration|invent"), body: "M20 8.5a8.8 8.8 0 0 0-5.4 15.7c1 .8 1.6 1.7 1.7 2.8h7.4c.1-1.1.7-2 1.7-2.8A8.8 8.8 0 0 0 20 8.5z", wire: "M17.4 30.3h5.2", line: "M17 17.3l3 3 3-3M20 20.3v6" },
  // phone
  { words: about("phone|iphone|android|mobile|ipad|sms|whatsapp|app"), body: box(12.8, 8, 14.4, 24, 3.6), ink: dot(20, 11.6, 1.1), line: "M18.2 28.2h3.6" },
  // page
  { words: about("pdf|doc|document|report|contract|form|scan|note|paper|word"), body: "M14.5 8.5h8.3a2.2 2.2 0 0 1 1.6.7l4.2 4.2a2.2 2.2 0 0 1 .7 1.6v13.3a3.2 3.2 0 0 1-3.2 3.2H14.5a3.2 3.2 0 0 1-3.2-3.2V11.7a3.2 3.2 0 0 1 3.2-3.2z", line: "M16 18h8.6M16 22.2h8.6M16 26.4h5" },
  // bars
  { words: about("data|csv|excel|spreadsheet|chart|graph|statistic|stat|number|metric|token|dashboard|analytics"), body: `${box(9.5, 18.5, 5.6, 11, 1.8)}${box(17.2, 10.5, 5.6, 19, 1.8)}${box(24.9, 14.5, 5.6, 15, 1.8)}` },
  // palette
  { words: about("design|logo|draw|drawing|art|paint|colou?r|icon|theme|layout|font|sketch"), body: "M20 9C13.4 9 8.5 13.8 8.5 20S13.5 31 20 31c1.9 0 2.9-1.2 2.9-2.7 0-1.7-1.4-2.1-1.4-3.6 0-1.2 1-2.1 2.3-2.1h2.9c2.7 0 4.8-2 4.8-4.6C31.5 12.6 26.4 9 20 9z", ink: `${dot(14, 20.6, 1.7)}${dot(16.2, 15.3, 1.7)}${dot(21.7, 13.7, 1.7)}${dot(26.5, 17, 1.7)}` },
  // pencil
  { words: about("writ(?:e|ing)|draft|essay|blog|story|poem|text|edit|translat(?:e|ion|ing)|grammar|spelling|letter|speech|article"), body: "M25 10.4a3 3 0 0 1 4.3 0l.3.3a3 3 0 0 1 0 4.3L16.3 28.3l-6.1 1.6a.7.7 0 0 1-.9-.9l1.6-6.1z", ink: "M10.3 25.5l4.2 4.2-4.3 1.2a.7.7 0 0 1-.9-.9z", line: "M22.7 13l4.3 4.3" },
  // folder
  { words: about("file|folder|renam(?:e|ing)|duplicate|sort|organi[sz](?:e|ing)|zip|download folder|directory|directories|clean ?up|tidy|copy|copies"), body: "M8.5 14.2a3.2 3.2 0 0 1 3.2-3.2h4.7a3.2 3.2 0 0 1 2.3 1l1.9 2h7.7a3.2 3.2 0 0 1 3.2 3.2v9.3a3.2 3.2 0 0 1-3.2 3.2H11.7a3.2 3.2 0 0 1-3.2-3.2z", line: "M13 24.8h6.5" },
  // arrow into a tray
  { words: about("update|upgrade|install|installation|download|winget|driver|patch|firmware"), wire: "M20 9.5v13M14.4 17l5.6 5.6 5.6-5.6M10.2 24.8v2.4a3.3 3.3 0 0 0 3.3 3.3h13a3.3 3.3 0 0 0 3.3-3.3v-2.4" },
  // wrench
  { words: about("set ?up|setting|config|configur(?:e|ing|ation)|fix|repair|troubleshoot|error|broken|crash|problem|issue|printer|keyboard|mouse|touchpad|screen|display|windows"), body: "M23.3 13.2a1.2 1.2 0 0 0 0 1.7l1.8 1.8a1.2 1.2 0 0 0 1.7 0l3.5-3.5a.6.6 0 0 1 1 .2 6.9 6.9 0 0 1-9 8.9l-7.6 7.6a3 3 0 0 1-4.3-4.3l7.6-7.6a6.9 6.9 0 0 1 8.9-9 .6.6 0 0 1 .2 1z", ink: dot(12.8, 27.5, 1.1) },
  // open book
  { words: about("learn|study|course|explain|tutorial|homework|math|school|exam|book|lesson|university|history|science"), body: "M20 12.9c-2.8-1.9-6.3-2.7-10-2.4a1.6 1.6 0 0 0-1.5 1.6v14a1.6 1.6 0 0 0 1.7 1.6c3.7-.2 7 .7 9.8 2.8 2.8-2.1 6.1-3 9.8-2.8a1.6 1.6 0 0 0 1.7-1.6v-14a1.6 1.6 0 0 0-1.5-1.6c-3.7-.3-7.2.5-10 2.4z", line: "M20 14.4v13.4" },
  // clipboard
  { words: about("audit|check|checklist|test|review|to-?do|task|list|plan|planning|verify|inspect"), body: box(11, 10.5, 18, 20.5, 3.6), ink: box(15.7, 8.7, 8.6, 4.2, 1.6), line: "M15.7 21.7l3 3 5.6-6" },
  // magnifier
  { words: about("research|find|finder|search|look up|look for|compar(?:e|ing|ison)|investigat(?:e|ing|ion)|analy[sz](?:e|ing)|analysis|best|vs|news|explore|recommend|option"), wire: "M18.3 11.2a7.1 7.1 0 1 0 0 14.2 7.1 7.1 0 0 0 0-14.2zM23.5 23.5l6 6" },
  // speech bubble with a question mark
  { words: /\?\s*$|\bquestions?\b|^(?:how|what|why|who|when|where|which|can|could|should|is|are|does|did|will|would)\b/i, body: "M20 9c-6.4 0-11.5 4.3-11.5 9.7 0 3.1 1.7 5.9 4.4 7.6l-1 4a.8.8 0 0 0 1.2.9l4.6-2.9c.7.1 1.5.2 2.3.2 6.4 0 11.5-4.4 11.5-9.8S26.4 9 20 9z", ink: dot(20, 23.8, 1.35), line: "M17.2 15.9a2.9 2.9 0 1 1 4.2 2.8c-1 .5-1.4 1-1.4 1.9" },
];

/** For every other title: someone friendly, with the eyes of the robots. */
const FRIENDS: Picture[] = [
  // star
  { body: "M20 9.5l3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L20 26.3l-6.6 3.6 1.4-7.4-5.5-5.2 7.5-.9z", wire: "M20 9.5l3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L20 26.3l-6.6 3.6 1.4-7.4-5.5-5.2 7.5-.9z", ink: `${dot(17, 20, 1.7)}${dot(23, 20, 1.7)}` },
  // cloud
  { body: "M14 28.5a6 6 0 0 1-1.1-11.9 7.7 7.7 0 0 1 14.9-1.2A6.7 6.7 0 0 1 26.8 28.5z", ink: `${dot(16.8, 21.8, 1.8)}${dot(23.6, 21.8, 1.8)}` },
  // sun
  { body: dot(20, 20, 7.6), wire: "M20 8.3v1M20 30.7v1M8.3 20h1M30.7 20h1M11.7 11.7l.7.7M27.6 27.6l.7.7M28.3 11.7l-.7.7M12.4 27.6l-.7.7", ink: `${dot(17.2, 19.6, 1.7)}${dot(22.8, 19.6, 1.7)}` },
  // cat
  { body: "M10.6 11.3a1.4 1.4 0 0 1 2.2-.9l3.9 2.8a14 14 0 0 1 6.6 0l3.9-2.8a1.4 1.4 0 0 1 2.2.9l1.2 7.7c.8 6.7-4.3 11-10.6 11S8.6 25.7 9.4 19z", ink: `${dot(16, 20.3, 1.8)}${dot(24, 20.3, 1.8)}M18.8 24h2.4l-1.2 1.3z` },
  // flower
  { body: `${dot(20, 13, 4.6)}${dot(26.7, 17.8, 4.6)}${dot(24.1, 25.7, 4.6)}${dot(15.9, 25.7, 4.6)}${dot(13.3, 17.8, 4.6)}${dot(20, 20, 6)}`, ink: `${dot(17.3, 19.8, 1.7)}${dot(22.7, 19.8, 1.7)}` },
  // mug
  { body: box(9.5, 12.5, 17, 17, 4), wire: "M26.5 16.8h1.3a3.7 3.7 0 0 1 0 7.4h-1.3", ink: `${dot(14.8, 20, 1.8)}${dot(21.2, 20, 1.8)}` },
  // drop
  { body: "M18.9 9.2a1.4 1.4 0 0 1 2.2 0c3.6 4.5 7.9 8.9 7.9 13.4a9 9 0 0 1-18 0c0-4.5 4.3-8.9 7.9-13.4z", ink: `${dot(16.7, 22, 1.8)}${dot(23.3, 22, 1.8)}` },
  // mushroom
  { body: `M9 20.3C9 14 13.9 9.5 20 9.5S31 14 31 20.3a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z${box(14.5, 20, 11, 11, 3.5)}`, ink: `${dot(17.6, 25.4, 1.5)}${dot(22.4, 25.4, 1.5)}`, line: "M14.5 22.3h11" },
];

/** A number that is always the same for the same chat. */
const seed = (id: string): number => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);

export const pictureOf = ({ id, title }: Conversation): Picture =>
  SUBJECTS.find(({ words }) => words.test(title)) ?? FRIENDS[(seed(id) >>> 5) % FRIENDS.length]!;

/** The light of the two robots in other colors. Each is far from the one before it, and violet and blue stay with the robots. */
export const COLORS = [
  "from-[#f6898e] to-[#dd3b52] text-[#60121e]",
  "from-[#69dbb4] to-[#06ae84] text-[#003f2e]",
  "from-[#e7c450] to-[#b79502] text-[#403200]",
  "from-[#d395e1] to-[#b253c7] text-[#4b1d55]",
  "from-[#85c171] to-[#3d9802] text-[#153f00]",
  "from-[#feaa7a] to-[#e36b00] text-[#562300]",
  "from-[#51d2f3] to-[#00a2c1] text-[#013b48]",
  "from-[#ffa6d0] to-[#e85ca7] text-[#59163c]",
  "from-[#db9f47] to-[#ab7205] text-[#492e00]",
  "from-[#a8b4bf] to-[#768797] text-[#2d353c]",
];

const COLORS_KEY = "group-chat-ui.colors";

function storedColors(): Record<string, number> {
  try {
    return (JSON.parse(window.localStorage.getItem(COLORS_KEY) ?? "{}") as Record<string, number> | null) ?? {};
  } catch {
    return {};
  }
}

/**
 * Give every chat a color for good. Its id picks one, the same on every device; if another chat has it, the next free one is taken.
 * The choice is remembered in this browser, so it stays when that other chat is deleted. Claude has its own picture and takes none.
 */
export function withColors(chats: Conversation[]): Conversation[] {
  const stored = storedColors();
  const colors = new Map(chats.flatMap(({ id }) => (COLORS[stored[id] ?? -1] ? [[id, stored[id]!] as const] : [])));
  const added = chats.filter(({ id, withClaude }) => !withClaude && !colors.has(id)).sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  for (const { id } of added) {
    const used = [...colors.values()];
    const uses = (color: number): number => used.filter((other) => other === color).length;
    const order = COLORS.map((_, step) => (seed(id) + step) % COLORS.length);
    colors.set(id, order.reduce((best, color) => (uses(color) < uses(best) ? color : best)));
  }
  if (added.length > 0) {
    try {
      window.localStorage.setItem(COLORS_KEY, JSON.stringify(Object.fromEntries(colors)));
    } catch {
      // Without browser storage the same list still gives the same colors.
    }
  }
  return chats.map((chat) => ({ ...chat, color: colors.get(chat.id) ?? 0 }));
}
