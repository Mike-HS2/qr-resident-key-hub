import { describe, expect, it, vi } from "vitest";
import { CameraQueue, cameraError, scanBox, stopCamera } from "@/lib/qr-camera";

describe("QR camera lifecycle", () => {
  it("does not stop a camera that never started", async () => {
    const stop = vi.fn(() => { throw new Error("Cannot stop, scanner is not running or paused."); });
    await stopCamera({ getState: () => 1, stop });
    expect(stop).not.toHaveBeenCalled();
  });
  it.each([2, 3])("releases an active or paused camera (state %s)", async (state) => {
    const stop = vi.fn().mockResolvedValue(undefined);
    await stopCamera({ getState: () => state, stop });
    expect(stop).toHaveBeenCalledOnce();
  });
  it("handles synchronous stop errors without breaking navigation", async () => {
    await expect(stopCamera({ getState: () => 2, stop: () => { throw new Error("already stopped"); } })).resolves.toBeUndefined();
  });
  it("waits for camera startup before teardown", async () => {
    const queue = new CameraQueue();
    const events: string[] = [];
    let finish = () => {};
    const start = queue.run(async () => { events.push("starting"); await new Promise<void>((resolve) => { finish = resolve; }); events.push("started"); });
    const stop = queue.run(async () => { events.push("stopped"); });
    await Promise.resolve();
    expect(events).toEqual(["starting"]);
    finish();
    await Promise.all([start, stop]);
    expect(events).toEqual(["starting", "started", "stopped"]);
  });
  it("continues cleanup after a failed camera operation", async () => {
    const queue = new CameraQueue();
    await expect(queue.run(async () => { throw new Error("permission denied"); })).rejects.toThrow();
    const cleanup = vi.fn().mockResolvedValue(undefined);
    await queue.run(cleanup);
    expect(cleanup).toHaveBeenCalledOnce();
  });
  it("keeps the scan area inside narrow and landscape camera frames", () => {
    expect(scanBox(200, 150)).toEqual({ width: 105, height: 105 });
    expect(scanBox(640, 120)).toEqual({ width: 84, height: 84 });
    expect(scanBox(1280, 720)).toEqual({ width: 280, height: 280 });
  });
  it("recognizes browser permission errors passed as strings", () => {
    expect(cameraError("NotAllowedError")).toContain("Camera access is blocked");
    expect(cameraError(new DOMException("", "NotReadableError"))).toContain("another app");
  });
});