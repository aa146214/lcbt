/**
 * CRM FORWARDING (ClickDimensions form capture)
 * ---------------------------------------------
 * LCBT's CRM takes a completed quiz as a plain form post to a ClickDimensions
 * "form capture" URL. It accepts exactly three fields:
 *
 *   email      -> the contact
 *   bestmatch  -> the contact's Description  (best course match)
 *   agerange   -> the contact's Additional Information
 *
 * Sent from the server, not the browser: the capture URL would otherwise be
 * called cross-origin from quiz.lcbt.co.uk, and a failure here must never be
 * the reason a lead is lost — the row is already stored by the time this runs.
 */
import coursesJson from "../src/content/courses.json" with { type: "json" };

const DEFAULT_FORM_URL = "http://analytics-eu.clickdimensions.com/forms/h/aZtLk7aCWzUmT7VUyZdML4";

const COURSE_TITLES = new Map(
  Object.entries(coursesJson as Record<string, unknown>)
    .filter(([key, v]) => key !== "_source" && typeof v === "object" && v !== null)
    .map(([id, v]) => [id, (v as { title?: string }).title ?? ""]),
);

export interface CrmLead {
  email: string;
  matchedCourseIds: string[];
  answers: Record<string, unknown>;
}

/**
 * The three form fields. Titles come from our own content, never the request,
 * and the first matched course is the best match. An unknown id or no match
 * (a "register interest" lead) gives an empty string rather than a made-up one.
 */
export function crmFields(lead: CrmLead): { email: string; bestmatch: string; agerange: string } {
  const first = lead.matchedCourseIds[0];
  const age = lead.answers.age;
  return {
    email: lead.email,
    bestmatch: (first && COURSE_TITLES.get(first)) || "",
    agerange: typeof age === "string" ? age : "",
  };
}

/** Resolves on success; throws on a network error or a non-2xx/3xx answer. */
export async function postToCrm(lead: CrmLead): Promise<void> {
  const url = process.env.CRM_FORM_URL || DEFAULT_FORM_URL;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(crmFields(lead)).toString(),
    // A form capture normally answers with a redirect to a thank-you page.
    // That is success; there is no need to follow it.
    redirect: "manual",
    signal: AbortSignal.timeout(8000),
  });
  if (res.status >= 400) throw new Error(`CRM form post failed: ${res.status}`);
}
