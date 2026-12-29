function allowedOrigins(): string[] {
  return [process.env.SITE_URL, ...(process.env.EXTRA_SITE_URLS ?? '').split(',')]
    .map((url) => url?.trim())
    .filter((url): url is string => !!url)
    .map((url) => new URL(url).origin);
}

export function checkedRedirect(redirectTo: string): string {
  const url = URL.canParse(redirectTo) ? new URL(redirectTo) : null;
  if (!url || !allowedOrigins().includes(url.origin)) {
    throw new Error('Redirect target is not an allowed site');
  }
  return url.href;
}
