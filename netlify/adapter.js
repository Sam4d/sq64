export function adapt(handler) {
  return async (request) => {
    let status = 200,
      response;
    const headers = new Headers();
    const res = {
      status(value) {
        status = value;
        return this;
      },
      setHeader(k, v) {
        if (Array.isArray(v)) for (const item of v) headers.append(k, item);
        else headers.set(k, v);
      },
      end() {
        return (response = new Response(null, { status, headers }));
      },
      json(value) {
        return (response = Response.json(value, { status, headers }));
      },
    };
    let body = null;
    if (request.method === "POST") {
      try {
        body = await request.json();
      } catch {
        return res.status(400).json({ error: "Invalid JSON." });
      }
    }
    const url = new URL(request.url);
    // Middleware may end the response before the API handler returns.
    await handler(
      {
        method: request.method,
        headers: {
          ...Object.fromEntries(request.headers),
          host: url.host,
          "x-forwarded-proto": url.protocol.slice(0, -1),
        },
        query: Object.fromEntries(url.searchParams),
        body,
      },
      res,
    );
    return response;
  };
}
