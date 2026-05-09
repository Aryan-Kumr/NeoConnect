/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  NeoConnect — Agentic AI Classifier
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Uses OpenAI function calling (tools) to make the LLM act as an autonomous
 *  agent that processes a freshly submitted complaint and decides — on its own
 *  — which tools to invoke:
 *
 *     • classify_category   →  Safety | Policy | Facilities | HR | Other
 *     • assess_severity     →  Low    | Medium | High
 *     • suggest_department  →  routes the case to the right team
 *     • generate_summary    →  one-line summary for case managers
 *     • flag_urgent         →  raised when description hints at danger / harm
 *
 *  The model can call any subset of these tools in a single turn. We collect
 *  the resulting structured arguments, validate them against the project's
 *  enum constraints, and return a clean object that the Case route can persist
 *  on the document.
 *
 *  If OPENAI_API_KEY is missing or the API call fails for any reason, the
 *  classifier returns `null` and the caller continues without AI metadata —
 *  the rest of the application keeps working unchanged.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const OpenAI = require("openai");

// Lazily initialise the client so the app boots even without an API key.
let openaiClient = null;
function getClient() {
  if (openaiClient) return openaiClient;
  if (!process.env.OPENAI_API_KEY) return null;
  openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return openaiClient;
}

// Domain enums — kept in sync with models/Case.js
const CATEGORIES = ["Safety", "Policy", "Facilities", "HR", "Other"];
const SEVERITIES = ["Low", "Medium", "High"];
const DEPARTMENTS = [
  "Engineering",
  "Sales",
  "Operations",
  "Marketing",
  "Finance",
  "HR",
  "IT",
  "Legal",
  "Other",
];

// ─── Tool definitions exposed to the LLM ────────────────────────────────────
//
// Each tool is a structured function-call schema. The model is instructed to
// call as many as apply. This is the "agentic" behaviour: the LLM, given the
// raw complaint, autonomously selects which tools to invoke and with what
// arguments — instead of us asking it for one big JSON blob.
//
const TOOLS = [
  {
    type: "function",
    function: {
      name: "classify_category",
      description:
        "Set the category that best fits this complaint. Always call this once.",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: CATEGORIES,
            description:
              "Safety = physical danger / hazards. Policy = rule violations / unfair process. Facilities = infrastructure / equipment / building. HR = harassment / pay / leave / workplace conduct. Other = anything else.",
          },
          reasoning: {
            type: "string",
            description: "Short justification (1 sentence) for picking this category.",
          },
        },
        required: ["category", "reasoning"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "assess_severity",
      description:
        "Score the severity of the complaint. Always call this once.",
      parameters: {
        type: "object",
        properties: {
          severity: {
            type: "string",
            enum: SEVERITIES,
            description:
              "High = immediate risk to people, legal exposure, or major operational disruption. Medium = ongoing problem affecting work but not dangerous. Low = minor inconvenience or single incident.",
          },
          reasoning: {
            type: "string",
            description: "Short justification (1 sentence) for the chosen severity.",
          },
        },
        required: ["severity", "reasoning"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "suggest_department",
      description:
        "Recommend which department should own this complaint. Always call this once.",
      parameters: {
        type: "object",
        properties: {
          department: {
            type: "string",
            enum: DEPARTMENTS,
            description:
              "Pick the department most likely responsible for resolving this complaint.",
          },
          reasoning: {
            type: "string",
            description: "1-sentence justification for the routing decision.",
          },
        },
        required: ["department", "reasoning"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_summary",
      description:
        "Write a 1-sentence neutral summary of the complaint for case managers. Always call this once.",
      parameters: {
        type: "object",
        properties: {
          summary: {
            type: "string",
            description: "One short sentence (max ~150 chars) summarising the issue.",
          },
        },
        required: ["summary"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "flag_urgent",
      description:
        "ONLY call this if the complaint contains clear indicators of immediate danger, harassment in progress, threats to safety, illegal activity, or anything that should bypass normal triage. Do NOT call this for routine issues.",
      parameters: {
        type: "object",
        properties: {
          reason: {
            type: "string",
            description: "Why this complaint requires urgent attention.",
          },
        },
        required: ["reason"],
      },
    },
  },
];

const SYSTEM_PROMPT = `You are NeoConnect's complaint triage agent.

You receive a staff complaint with a title and description. Your job is to invoke the available tools to classify, assess, route, summarise, and (if needed) flag the complaint for urgent attention.

Rules:
- Call classify_category, assess_severity, suggest_department, and generate_summary EVERY time.
- Call flag_urgent ONLY when there are clear indicators of immediate danger, harassment in progress, threats, or illegal activity — never for routine complaints.
- Be neutral and factual. Do NOT speculate beyond what the description says.
- Reasoning fields must be one short sentence (max ~25 words).
- Pick the closest enum value; never invent new categories, severities, or departments.`;

/**
 * Run the agent on a complaint.
 *
 * @param {Object} input
 * @param {string} input.title
 * @param {string} input.description
 * @returns {Promise<Object|null>} structured classification, or null on failure
 */
async function classifyComplaint({ title, description }) {
  const client = getClient();
  if (!client) {
    // No API key — quietly disable AI features.
    return null;
  }

  if (!title || !description) return null;

  const userMessage = `Title: ${title}\n\nDescription: ${description}`;

  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.2, // low temperature → deterministic classification
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      tools: TOOLS,
      tool_choice: "auto", // let the agent decide which tools to call
    });

    const message = completion.choices?.[0]?.message;
    const toolCalls = message?.tool_calls || [];

    if (toolCalls.length === 0) {
      console.warn("[AI] Model returned no tool calls.");
      return null;
    }

    // Aggregate every tool call into one structured result object.
    const result = {
      suggestedCategory: null,
      categoryReason: null,
      suggestedSeverity: null,
      severityReason: null,
      suggestedDepartment: null,
      departmentReason: null,
      summary: null,
      urgent: false,
      urgentReason: null,
      modelUsed: completion.model,
      classifiedAt: new Date(),
    };

    for (const call of toolCalls) {
      const name = call.function?.name;
      let args = {};
      try {
        args = JSON.parse(call.function?.arguments || "{}");
      } catch {
        continue;
      }

      switch (name) {
        case "classify_category":
          if (CATEGORIES.includes(args.category)) {
            result.suggestedCategory = args.category;
            result.categoryReason = args.reasoning || null;
          }
          break;
        case "assess_severity":
          if (SEVERITIES.includes(args.severity)) {
            result.suggestedSeverity = args.severity;
            result.severityReason = args.reasoning || null;
          }
          break;
        case "suggest_department":
          if (DEPARTMENTS.includes(args.department)) {
            result.suggestedDepartment = args.department;
            result.departmentReason = args.reasoning || null;
          }
          break;
        case "generate_summary":
          if (typeof args.summary === "string") {
            result.summary = args.summary.slice(0, 300);
          }
          break;
        case "flag_urgent":
          result.urgent = true;
          result.urgentReason = args.reason || "Flagged urgent by AI";
          break;
        default:
          // ignore unknown tool names
          break;
      }
    }

    // If the model totally whiffed (no useful fields), treat as failure.
    if (
      !result.suggestedCategory &&
      !result.suggestedSeverity &&
      !result.summary
    ) {
      return null;
    }

    return result;
  } catch (err) {
    console.error("[AI] Classification failed:", err.message);
    return null;
  }
}

/**
 * Generate a friendly, concise case summary for a case manager who needs
 * to skim a long thread quickly. Used on demand from the case detail panel.
 */
async function summarizeCase({ title, description, activity = [] }) {
  const client = getClient();
  if (!client) return null;

  const activityLog = activity
    .slice(-10) // last 10 activity items is plenty
    .map((a) => `- [${a.action}] ${a.message}`)
    .join("\n");

  const userMessage = `Complaint title: ${title}\n\nDescription:\n${description}\n\nRecent activity:\n${activityLog || "(none)"}`;

  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content:
            "You summarise workplace complaints for busy case managers. Output 3-4 short bullet points covering: what happened, current status, what's blocking resolution, and the next recommended action. Be neutral and factual. No preamble.",
        },
        { role: "user", content: userMessage },
      ],
    });

    return completion.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.error("[AI] Summarize failed:", err.message);
    return null;
  }
}

/**
 * Suggest a draft response a case manager can send back to the submitter.
 * Tone: empathetic, professional, action-oriented. Outputs a short draft.
 */
async function suggestResponse({ title, description, category, severity, status }) {
  const client = getClient();
  if (!client) return null;

  const userMessage = `Category: ${category}\nSeverity: ${severity}\nStatus: ${status}\n\nTitle: ${title}\n\nDescription:\n${description}`;

  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.5,
      messages: [
        {
          role: "system",
          content:
            "You draft responses from a case manager to the staff member who filed a workplace complaint. Tone: empathetic, professional, action-oriented. Acknowledge the issue, confirm next steps, and give a realistic timeline. 3-5 sentences. Plain text, no markdown.",
        },
        { role: "user", content: userMessage },
      ],
    });

    return completion.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.error("[AI] Suggest response failed:", err.message);
    return null;
  }
}

/**
 * Health check — does the configured key actually work?
 */
function isAIEnabled() {
  return !!process.env.OPENAI_API_KEY;
}

module.exports = {
  classifyComplaint,
  summarizeCase,
  suggestResponse,
  isAIEnabled,
};
