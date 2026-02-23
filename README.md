# VibeDocs

A document templating and generation platform built with Next.js. Create templates with dynamic variables, upload source documents, and use AI to automatically extract data and generate completed documents.

## Features

- **Template Editor** — Create and edit document templates using a rich WYSIWYG editor. Insert dynamic variables with `{{ variableName }}` syntax, including support for array loops.
- **Variable Management** — Define string and array variables with optional AI extraction prompts that guide how data should be pulled from source documents.
- **Source Documents** — Upload PDFs, DOCX files, images, and text files as data sources for AI extraction.
- **AI Data Extraction** — Uses Google Gemini to automatically extract structured data from uploaded source documents based on your variable definitions.
- **Document Generation** — Select a template, fill in or AI-pre-fill variable values, preview the result in real-time, and generate final documents.
- **Document Management** — Browse, edit, and download generated documents as DOCX files.
- **Auto-Save** — All editors auto-save changes with visual status indicators.

## Tech Stack

- [Next.js](https://nextjs.org) 16 (App Router)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS](https://tailwindcss.com) 4
- [Syncfusion Document Editor](https://www.syncfusion.com/document-processing/word-framework/javascript/word-editor) for rich document editing
- [Google Generative AI (Gemini)](https://ai.google.dev) for data extraction
- [SWR](https://swr.vercel.app) for data fetching
- File-based storage (no database required)

## Getting Started

### Prerequisites

- Node.js 18+
- npm (or yarn/pnpm/bun)

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/your-username/VibeDocs.git
   cd VibeDocs
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env.local` file with the following keys:

   ```
   GOOGLE_API_KEY=your-google-ai-api-key
   NEXT_PUBLIC_SYNCFUSION_LICENSE_KEY=your-syncfusion-license-key
   ```

   - Get a Google AI API key from [Google AI Studio](https://aistudio.google.com/apikey)
   - Get a Syncfusion license key from [Syncfusion](https://www.syncfusion.com/account/manage-trials/start-trials) (a free community license is available)

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Define variables** on the Variables page — set up the fields you want to extract or fill in (e.g. `clientName`, `projectTitle`, `items`).
2. **Upload source documents** on the Sources page — these are the documents AI will extract data from.
3. **Create a template** on the Templates page — write your document and insert variables using the variable panel.
4. **Generate a document** on the Generate page — select a template, click "Pre-fill with AI" to extract values from your sources, review the results, and generate.
5. **Manage documents** on the Documents page — open, edit, and download your generated documents.

### Template Syntax

| Syntax | Description |
|---|---|
| `{{ variableName }}` | Insert a variable value |
| `{{ items.each as item }}` | Start an array loop |
| `{{ item.property }}` | Access a property inside a loop |
| `{{ items.end }}` | End an array loop |
| `{{ today() }}` | Insert today's date |

## Project Structure

```
src/
├── app/
│   ├── api/            # API routes (templates, documents, sources, variables, AI)
│   ├── documents/      # Documents page
│   ├── generate/       # Document generation page
│   ├── sources/        # Source upload page
│   ├── templates/      # Template editor page
│   └── variables/      # Variable definitions page
├── components/         # React components (editor, panels, lists, sidebar)
└── lib/
    ├── ai/             # Gemini AI integration
    ├── hooks/          # React hooks (useAutosave, useTemplates, etc.)
    ├── storage/        # File-based persistence layer
    ├── template-engine/# Variable substitution and array expansion
    └── types/          # TypeScript type definitions
data/                   # Runtime data storage (templates, documents, sources, variables)
```

## License

MIT
