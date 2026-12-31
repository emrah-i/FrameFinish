export interface Env {
  ASSETS: Fetcher;
  RATE_LIMITER?: RateLimit;
  /** Set only for staging and local runs. Without it, the Worker runs as production. */
  ENVIRONMENT?: 'staging';
  SITE_URL?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
}
