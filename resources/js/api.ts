export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  role: "user" | "creator" | "admin";
};

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content;
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { "X-CSRF-TOKEN": token } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const firstError = Object.values(body.errors ?? {}).flat()[0];
    throw new ApiError(String(firstError ?? body.message ?? "Permintaan gagal. Silakan coba lagi."), response.status);
  }

  const body = await response.json();
  if (body.csrfToken) {
    const csrfMeta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
    if (csrfMeta) csrfMeta.content = body.csrfToken;
  }
  return body as T;
}
