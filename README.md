
# Adversarial Creative Evolution (ACE)

**ACE** is a conceptual AI battle arena where two specialized AI agents compete to create the perfect marketing asset.

1.  **GENESIS-V4 (The Creative)**: Synthesizes high-fidelity HTML/CSS banners and generates photorealistic product imagery.
2.  **NEMESIS-ZERO (The Adversary)**: Ruthlessly audits the creative work for design flaws, accessibility issues, and hallucinated facts, using Google Search to verify every claim.

The user acts as the "Arbiter", intervening only when the agents are deadlocked or to provide final creative direction.

## Features

*   **Multi-Model Orchestration**: Uses `gemini-3-flash-preview` for complex reasoning/coding and `gemini-2.5-flash-image` for visual asset generation.
*   **Adversarial Loop**: An automated critique-improve cycle that self-corrects hallucinations.
*   **Grounding**: The adversarial agent uses Google Search Grounding to ensure marketing copy is factually accurate.
*   **A/B Synthesis**: Generates two variants in parallel and mathematically selects the winner based on compliance and aesthetics scores.
*   **Robust Architecture**: Features "Graceful Degradation" protocols. If the AI APIs are overloaded, the system falls back to emergency states rather than crashing.

## Architecture

The application is a React Single Page Application (SPA) styled with Tailwind CSS.

### Core Components

*   **`services/geminiService.ts`**: Handles all AI interactions. Includes retry logic, JSON sanitization, and catastrophic failure fallbacks.
*   **`App.tsx`**: The main battle controller. Manages the state machine (IDLE -> ACTIVE -> AB_JUDGING -> INTERVENTION -> FINISHED).
*   **`components/BannerPreview.tsx`**: A sophisticated 3D-perspective render engine for the generated HTML. Includes export to PNG/SVG/PDF.

## Setup & Requirements

### API Key
This application requires a valid **Google Gemini API Key** with access to paid services (due to the use of `gemini-3-flash` and Imagen models).

1.  The app will prompt you to select/input your API key via the secure `window.aistudio` interface upon first run.
2.  The key is accessed via `process.env.API_KEY` within the code.

### Rate Limits
The application is resource-intensive. It makes up to 4 parallel calls (2x Text Generation, 2x Image Generation) in a short burst.
*   If you encounter "Rate Limit Exceeded" logs, the system will automatically pause and retry.
*   If the system is completely overwhelmed, it will display a "Neural Collapse" banner to prevent the UI from freezing.

## Troubleshooting

*   **"System Failure" / Red Banner**: This means the AI API rejected the request (likely 429 Rate Limit or 503 Service Unavailable). Wait a moment and try again.
*   **Glitching UI**: This is a stylistic choice indicating "Critical Vulnerability Detection" by the Adversary agent. It is normal behavior.
*   **Blank Images**: If image generation fails, a placeholder from `placehold.co` will be used.

## Tech Stack
*   React 19
*   TypeScript
*   Tailwind CSS
*   Google GenAI SDK
*   Lucide React (Icons)
*   HTML-to-Image & jsPDF (Export)
