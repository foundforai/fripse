import { requestTarget } from "./redirects.ts";

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

// Every path except /sitemap.xml and /robots.txt is a 301, including /api/lead.
// wrangler.toml still declares the EMAIL binding. This script does not send mail.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const target = requestTarget(url);

    if (target.type === "redirect") {
      return Response.redirect(target.location, 301);
    }

    const response = await env.ASSETS.fetch(request);
    if (!target.noindex) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
