const {
    GoogleGenerativeAI,
    HarmCategory,
    HarmBlockThreshold,
  } = require("@google/generative-ai");

  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  const genAI = new GoogleGenerativeAI(apiKey);

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  const generationConfig = {
    temperature: 1,
    topP: 0.95,
    topK: 64,
    maxOutputTokens: 8192,
    // Ask Gemini for machine-readable JSON directly instead of prose.
    responseMimeType: "application/json",
  };

  const safetySettings = [
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
  ];


    export const chatSession = model.startChat({
      generationConfig,
      safetySettings,
    });

  /**
   * Strip the markdown code fences (```json ... ```) that Gemini often wraps
   * around its output, then return the raw JSON payload in between.
   */
  function stripCodeFences(text) {
    if (!text) return "";
    // Grab the content of the first fenced block if one exists...
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    let cleaned = fenced ? fenced[1] : text;
    // ...otherwise fall back to the widest {...} or [...] span in the string.
    if (!fenced) {
      const start = cleaned.search(/[[{]/);
      const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
      if (start !== -1 && end !== -1 && end > start) {
        cleaned = cleaned.slice(start, end + 1);
      }
    }
    return cleaned.trim();
  }

  /**
   * Best-effort JSON.parse that first strips code fences. Returns
   * { ok, data, error } instead of throwing so callers can decide to retry.
   */
  export function safeParseJson(text) {
    try {
      return { ok: true, data: JSON.parse(stripCodeFences(text)) };
    } catch (error) {
      return { ok: false, error };
    }
  }

  /**
   * Send a prompt to Gemini and return validated, parsed JSON.
   *
   * LLM output is not guaranteed to be well-formed even in JSON mode, so this
   * wraps the call in a parse + validate + single-retry loop. The retry appends
   * a corrective instruction reminding the model to return strict JSON only.
   *
   * @param {string} prompt        The instruction to send.
   * @param {(data:any)=>boolean} [validate]  Optional shape check on parsed data.
   * @returns {Promise<any>}       The parsed JSON payload.
   * @throws  If the model never returns valid, schema-conforming JSON.
   */
  export async function sendJsonMessage(prompt, validate) {
    let lastError;
    let message = prompt;

    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await chatSession.sendMessage(message);
      const text = await result.response.text();
      const parsed = safeParseJson(text);

      if (parsed.ok && (!validate || validate(parsed.data))) {
        return parsed.data;
      }

      lastError = parsed.ok
        ? new Error("Gemini returned JSON that failed schema validation")
        : parsed.error;

      // Nudge the model to return strict JSON on the retry attempt.
      message =
        prompt +
        "\n\nIMPORTANT: Respond with valid JSON ONLY. No markdown, no code " +
        "fences, no commentary. Return exactly the requested JSON structure.";
    }

    throw lastError || new Error("Gemini did not return valid JSON");
  }
