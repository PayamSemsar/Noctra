export class NextResponse {
  body: string;
  status: number;
  headers: Map<string, string>;
  constructor(body: string, init?: { status?: number; headers?: Record<string, string> }) {
    this.body = body;
    this.status = init?.status ?? 200;
    this.headers = new Map(Object.entries(init?.headers ?? {}));
  }
  static json(data: unknown, init?: { status?: number }) {
    return new NextResponse(JSON.stringify(data), init);
  }
}
export class NextRequest {
  headers: Map<string, string>;
  constructor(public url: string, init?: { headers?: Record<string, string> }) {
    this.headers = new Map(Object.entries(init?.headers ?? {}));
  }
  get header() {
    return { get: (k: string) => this.headers.get(k) };
  }
}
