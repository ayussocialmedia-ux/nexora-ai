export default async (req) => {
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json"
      }
    });

  // Only allow POST requests
  if (req.method !== "POST") {
    return json(
      { error: "Method not allowed." },
      405
    );
  }

  try {
    // Read request body
    const body = await req.json();

    const question = String(
      body?.question || ""
    ).trim();

    const tool = String(
      body?.tool || "AI Assistant"
    ).trim();

    // Check question
    if (!question) {
      return json(
        { error: "Please enter a question." },
        400
      );
    }

    // Get API key securely from Netlify
    const apiKey =
      process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return json(
        {
          error:
            "OPENAI_API_KEY is not configured on Netlify."
        },
        500
      );
    }

    // Call OpenAI Responses API
    const openAIResponse = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },

        body: JSON.stringify({
          model: "gpt-5-mini",

          instructions: `
You are Nexora AI.

The user is using:
${tool}

Answer the user's question clearly and accurately.

For study questions:
- Explain concepts simply.
- Use examples when helpful.
- Keep the explanation suitable for students.

For coding questions:
- Explain the solution clearly.
- Provide code when appropriate.

For writing requests:
- Create useful and original content.

Keep responses appropriate for students.
          `,

          input: question,

          max_output_tokens: 1200
        })
      }
    );

    // Read response safely
    const rawText =
      await openAIResponse.text();

    let data = null;

    try {
      data = rawText
        ? JSON.parse(rawText)
        : null;
    } catch (error) {
      console.error(
        "Invalid OpenAI response:",
        rawText
      );

      return json(
        {
          error:
            "OpenAI returned an invalid response."
        },
        502
      );
    }

    // Handle OpenAI errors
    if (!openAIResponse.ok) {
      console.error(
        "OpenAI API error:",
        data
      );

      return json(
        {
          error:
            data?.error?.message ||
            "OpenAI request failed."
        },
        openAIResponse.status
      );
    }

    // Get AI answer
    const answer =
      data?.output_text || "";

    if (!answer.trim()) {
      console.error(
        "Empty OpenAI response:",
        data
      );

      return json(
        {
          error:
            "The AI returned an empty answer."
        },
        502
      );
    }

    // Send answer back to tools.html
    return json({
      answer: answer
    });

  } catch (error) {
    console.error(
      "Function error:",
      error
    );

    return json(
      {
        error:
          error?.message ||
          "Server error. Please try again."
      },
      500
    );
  }
};