export function adapt(handler) {
  return async (request) => {
    let status = 200;
    const headers = new Headers();
    const res = {
      status(value) {
        status = value;
        return this;
      },
      setHeader(k, v) {
        headers.set(k, v);
      },
      end() {
        return new Response(null, { status, headers });
      },
      json(value) {
        return Response.json(value, { status, headers });
      },
    };
    return handler(
      {
        method: request.method,
        headers: Object.fromEntries(request.headers),
        query: Object.fromEntries(new URL(request.url).searchParams),
        body: request.method === "POST" ? await request.json() : null,
      },
      res,
    );
  };
}
