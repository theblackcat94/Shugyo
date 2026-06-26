export const activityProviders = ["garmin", "strava"] as const;

export type ActivityProviderId = (typeof activityProviders)[number];

export type NormalizedActivity = {
  provider: ActivityProviderId;
  providerActivityId: string;
  externalId?: string;
  startTime: Date;
  endTime?: Date;
  sport: string;
  distanceMeters?: number;
  durationSeconds?: number;
  movingSeconds?: number;
  elapsedSeconds?: number;
  elevationGainMeters?: number;
  avgHr?: number;
  maxHr?: number;
  avgPower?: number;
  avgCadence?: number;
  calories?: number;
  trainingLoad?: number;
  gpsPolyline?: string;
  raw: unknown;
};

export type OAuthTokenSet = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes?: string[];
  providerUserId?: string;
};

export type ProviderProfile = {
  id: string;
};

export type ActivityProvider = {
  id: ActivityProviderId;
  label: string;
  priority: number;
  scopes: string[];
  configured(): boolean;
  authorizationUrl(state: string, redirectUri: string): string;
  exchangeCode(code: string, redirectUri: string): Promise<OAuthTokenSet>;
  refreshToken(refreshToken: string): Promise<OAuthTokenSet>;
  fetchActivities(accessToken: string, since?: Date): Promise<NormalizedActivity[]>;
  fetchActivity(accessToken: string, id: string): Promise<NormalizedActivity | null>;
  processWebhook(payload: unknown): Promise<string[]>;
  normalise(payload: unknown): NormalizedActivity;
  disconnect(accessToken: string): Promise<void>;
};

export function isActivityProviderId(value: string): value is ActivityProviderId {
  return activityProviders.includes(value as ActivityProviderId);
}
