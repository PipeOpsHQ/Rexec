// The rexec CLI listens on a loopback port and opens
// /cli-login?callback=http://localhost:<port>/callback. The session token is
// appended to that callback, so it must never point anywhere else: any other
// host would receive the token, and a javascript: URL would run in this origin.

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

// Returns the callback URL when it is an http loopback URL, otherwise null.
export function safeCliCallback(raw: string | null | undefined): URL | null {
    if (!raw) return null;
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return null;
    }
    if (url.protocol !== "http:") return null;
    if (!LOOPBACK_HOSTS.has(url.hostname)) return null;
    if (url.username || url.password) return null;
    return url;
}

// Builds the URL to send the CLI its token, or null when the callback is not
// a loopback URL.
export function cliCallbackWithToken(
    raw: string | null | undefined,
    authToken: string,
): string | null {
    const url = safeCliCallback(raw);
    if (!url) return null;
    url.searchParams.set("token", authToken);
    return url.toString();
}

// Stores the callback only when it is safe, so a crafted link cannot plant a
// callback that fires after the next login.
export function storeCliCallback(raw: string | null | undefined): boolean {
    if (!safeCliCallback(raw)) {
        localStorage.removeItem("cli_callback");
        return false;
    }
    localStorage.setItem("cli_callback", raw as string);
    return true;
}

// Reads and clears the stored callback; returns the redirect URL or null.
export function takeCliCallbackRedirect(authToken: string): string | null {
    const stored = localStorage.getItem("cli_callback");
    if (!stored) return null;
    localStorage.removeItem("cli_callback");
    return cliCallbackWithToken(stored, authToken);
}
