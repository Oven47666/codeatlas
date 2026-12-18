// These examples need a project, external service, or packages outside the base runtime.
// A code fragment edited by a learner still runs and shows the real Python exception.
const projectImport = /^\s*(?:from|import)\s+(?:asyncio|bs4|concurrent\.futures|dotenv|fastapi|httpx|main|matplotlib|numpy|openpyxl|pandas|playwright|plotly|pricing|pydantic|pytest|report|requests|shipping|sqlalchemy|streamlit|subprocess)\b/m;

export function isBasicPython(code: string): boolean {
  return !projectImport.test(code) && !/^\s*(?:>>>|\.\.\. |\$ )/m.test(code);
}
