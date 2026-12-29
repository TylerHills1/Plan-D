/** Public VAPID key for pushManager.subscribe(). Null when push is not configured on the server. */
export interface PushConfigResponse {
  publicKey: string | null;
}

export interface PushStatusResponse {
  subscribed: boolean;
}

/** Shape of PushSubscription.toJSON(), keys already base64url-encoded. */
export interface PushSubscribeInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/** Exact delivery result from the push service for one of the caller's devices. */
export interface PushTestResult {
  endpointOrigin: string;
  /** HTTP status returned by the push service. 201 is success. */
  status: number;
}

export interface PushTestResponse {
  results: PushTestResult[];
}

/** Body sent to the service worker for each push. Opened on tap. */
export interface PushPayload {
  title: string;
  body: string;
  /** Same-origin path, for example /trips/:tripId/ideas. */
  url: string;
  tag: string;
}
