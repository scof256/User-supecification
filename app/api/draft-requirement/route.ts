import { GoogleGenAI, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Drafting from notes is unavailable. You can still write the requirement using the form.' },
      { status: 503 },
    );
  }

  try {
    const body = await req.json();
    const notes = typeof body?.notes === 'string' ? body.notes.trim() : '';
    const workflowContext =
      typeof body?.workflowContext === 'string' ? body.workflowContext.trim() : '';
    const sourceRef = typeof body?.sourceRef === 'string' ? body.sourceRef.trim() : '';

    if (notes.length < 10) {
      return NextResponse.json(
        { error: 'Please provide at least a short sentence of interview notes to draft from.' },
        { status: 400 },
      );
    }

    const prompt = [
      'Convert the following client interview notes into one clear, testable software requirement draft.',
      workflowContext ? `Workflow Context: ${workflowContext}` : '',
      sourceRef ? `Interview Source: ${sourceRef}` : '',
      `Notes:\n${notes}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are a senior business analyst helping developers write testable client specifications. ' +
          'Write one concise behaviour, rule, or quality target per requirement. ' +
          'Format acceptanceCriteria strictly using Given / When / Then observable phrasing. ' +
          'Identify any exception path and any open question that still needs client confirmation. ' +
          'Never invent facts not implied by the notes.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: 'Short 3-8 word imperative title for the requirement.',
            },
            statement: {
              type: Type.STRING,
              description: 'One clear sentence naming the actor, condition/event, and expected system result.',
            },
            priority: {
              type: Type.STRING,
              description: 'One of: Must, Should, Later',
            },
            acceptanceCriteria: {
              type: Type.STRING,
              description: 'Observable test written in Given..., when..., then... format.',
            },
            exceptionNotes: {
              type: Type.STRING,
              description: 'Expected handling if data is missing, rejected, pending, or fails.',
            },
            suggestedQuestion: {
              type: Type.STRING,
              description: 'Optional open question if an edge case or threshold still needs client decision, or empty string.',
            },
          },
          required: ['title', 'statement', 'priority', 'acceptanceCriteria', 'exceptionNotes', 'suggestedQuestion'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);

    const priority = ['Must', 'Should', 'Later'].includes(parsed.priority)
      ? parsed.priority
      : 'Should';

    return NextResponse.json({
      draft: {
        title: String(parsed.title ?? '').slice(0, 200),
        statement: String(parsed.statement ?? '').slice(0, 2000),
        priority,
        acceptanceCriteria: String(parsed.acceptanceCriteria ?? '').slice(0, 2000),
        exceptionNotes: String(parsed.exceptionNotes ?? '').slice(0, 1500),
        suggestedQuestion: String(parsed.suggestedQuestion ?? '').slice(0, 1000),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate requirement draft.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
