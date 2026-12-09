import type { APIRoute } from "astro";
import { aboutCard } from "../../og/cards";

/** /about/og.png: the about page's social card (set in about.md). */
export const GET: APIRoute = () => aboutCard();
