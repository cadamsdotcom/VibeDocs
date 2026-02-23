import { GoogleGenerativeAI, Part } from '@google/generative-ai';
import mammoth from 'mammoth';
import { SourceMetadata } from '@/lib/types/source';
import { VariableDef } from '@/lib/variables/definitions';
import { getSourceBuffer } from '@/lib/storage/source-store';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');

export async function extractVariables(
  sources: SourceMetadata[],
  definitions: Record<string, VariableDef>
): Promise<Record<string, unknown>> {
  // Build content parts from source documents
  const parts: Part[] = [];

  for (const source of sources) {
    const buffer = await getSourceBuffer(source.id);
    if (!buffer) continue;

    if (source.mimeType === 'text/plain') {
      const text = buffer.toString('utf-8');
      parts.push({ text: `--- Source document: ${source.name} ---\n${text}\n` });
    } else if (source.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // Extract text from DOCX using mammoth
      const result = await mammoth.extractRawText({ buffer });
      parts.push({ text: `--- Source document: ${source.name} ---\n${result.value}\n` });
    } else {
      // PDF and images: send as inline data (Gemini natively reads these)
      const base64 = buffer.toString('base64');
      parts.push({
        inlineData: {
          mimeType: source.mimeType,
          data: base64,
        },
      });
      parts.push({ text: `[Above is source document: ${source.name}]\n` });
    }
  }

  // Build the variable extraction instructions
  const variableInstructions: string[] = [];
  buildVariableInstructions(definitions, variableInstructions, '');

  const systemPrompt = `You are a data extraction assistant. Given the source documents above, extract the requested information and return it as a JSON object.

For each variable below, infer what to extract from:
1. The variable name itself (e.g. "companyName" means the company's name, "clientEmail" means the client's email address)
2. The optional extraction prompt, if provided, which gives additional instructions

When both a name and prompt are present, use the prompt to guide extraction but let the variable name inform the expected format and meaning.

Variables to extract:
${variableInstructions.join('\n')}

Return ONLY a valid JSON object with the variable names as keys. For string variables, the value should be a string. For array variables, the value should be an array of objects where each object has the specified property keys with string values.

If you cannot find the information for a variable, use an empty string for strings or an empty array for arrays.`;

  parts.push({ text: systemPrompt });

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  const result = await model.generateContent(parts);
  const response = result.response;
  const text = response.text();

  return JSON.parse(text);
}

function buildVariableInstructions(
  definitions: Record<string, VariableDef>,
  instructions: string[],
  prefix: string
): void {
  for (const [name, def] of Object.entries(definitions)) {
    const fullName = prefix ? `${prefix}.${name}` : name;
    if (def.type === 'string') {
      const line = def.prompt
        ? `- "${fullName}" (string) — prompt: ${def.prompt}`
        : `- "${fullName}" (string)`;
      instructions.push(line);
    } else if (def.type === 'array') {
      const propNames = Object.keys(def.properties).join(', ');
      const line = def.prompt
        ? `- "${fullName}" (array of objects with properties: ${propNames}) — prompt: ${def.prompt}`
        : `- "${fullName}" (array of objects with properties: ${propNames})`;
      instructions.push(line);
      for (const [propName, propDef] of Object.entries(def.properties)) {
        const propLine = propDef.prompt
          ? `  - "${fullName}[].${propName}" — prompt: ${propDef.prompt}`
          : `  - "${fullName}[].${propName}"`;
        instructions.push(propLine);
      }
    }
  }
}
