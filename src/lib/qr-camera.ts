type CameraScanner = {
  getState: () => number;
  stop: () => Promise<void>;
};

// html5-qrcode throws synchronously when stop() is called before start().
export async function stopCamera(scanner: CameraScanner | null) {
  if (!scanner) return;
  try {
    const state = scanner.getState();
    if (state === 2 || state === 3) await scanner.stop();
  } catch { /* Failed starts and already-released cameras need no further cleanup. */ }
}

export function scanBox(width: number, height: number) {
  const side = Math.max(1, Math.floor(Math.min(280, Math.min(width, height) * 0.7)));
  return { width: side, height: side };
}

export function cameraError(error: unknown) {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  if (/permission|NotAllowed|PermissionDenied/i.test(message))
    return "Camera access is blocked. Allow camera access for this site, then retry. If you're in the preview, open the scanner in a new tab.";
  if (/NotFound|DevicesNotFound|no camera/i.test(message))
    return "No camera was found. Connect a camera or open the scanner on your phone.";
  if (/NotReadable|TrackStart|in use|Could not start video/i.test(message))
    return "The camera is unavailable or being used by another app. Close other camera apps, then retry.";
  if (/secure|mediaDevices|https/i.test(message))
    return "Camera scanning needs a secure connection. Open the scanner in a new tab using HTTPS.";
  return "The camera couldn't start. Check camera access, then retry or open the scanner in a new tab.";
}

// Start cannot be cancelled while the browser permission prompt is open.
// Queue teardown behind it so a late stream is always released safely.
export class CameraQueue {
  private tail: Promise<void> = Promise.resolve();
  run(operation: () => Promise<void>) {
    const task = this.tail.then(operation);
    this.tail = task.catch(() => {});
    return task;
  }
}