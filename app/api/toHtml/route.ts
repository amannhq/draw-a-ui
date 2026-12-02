import { OpenAI } from "openai";

const systemPrompt = `You are an expert tailwind developer. A user will provide you with a
 low-fidelity wireframe of an application and you will return 
 a single html file that uses tailwind to create the website. Use creative license to make the application more fleshed out.
if you need to insert an image, use placehold.co to create a placeholder image. Respond only with the html file.`;

function errorResponse(message: string, status: number) {
  return new Response(JSON.stringify({ error: { message } }), {
    status,
    headers: {
      "content-type": "application/json; charset=UTF-8",
    },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  const image = (body as { image?: unknown } | null)?.image;
  if (typeof image !== "string" || !image.startsWith("data:image/")) {
    return errorResponse(
      "`image` is required and must be a data:image/ URL string.",
      400,
    );
  }

  if (!process.env.OPENAI_API_KEY) {
    return errorResponse(
      "OPENAI_API_KEY is not configured on the server.",
      500,
    );
  }

  const openai = new OpenAI();

  try {
    const resp = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 4096,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: image, detail: "high" },
            },
            {
              type: "text",
              text: "Turn this into a single html file using tailwind.",
            },
          ],
        },
      ],
    });

    return new Response(JSON.stringify(resp), {
      headers: {
        "content-type": "application/json; charset=UTF-8",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown OpenAI error.";
    return errorResponse(message, 502);
  }
}
