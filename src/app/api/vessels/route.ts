import { FALLBACK_SHIPS } from "../../../constants";
import { aisService } from "../../../services/ais/aisService";

export async function GET() {
  const headers = new Headers({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
  });

  const encoder = new TextEncoder();
  let keepAliveInterval: ReturnType<typeof setInterval>;
  let mockInterval: ReturnType<typeof setInterval>;
  let ws: WebSocket | null = null;

  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection successful signal
      controller.enqueue(encoder.encode(`event: connected\ndata: {"status": "ok"}\n\n`));

      const apiKey = process.env.AISSTREAM_API_KEY;

      // Keep-alive ping interval to prevent request timeout (every 15 seconds)
      keepAliveInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`event: ping\ndata: {}\n\n`));
        } catch {
          // Stream was likely closed
          cleanup();
        }
      }, 15000);

      // Start mock loop only if key is completely missing
      const useMock = !apiKey || apiKey.includes("INSERT_");

      if (useMock) {
        console.warn("[AISStream Proxy] Running in high-fidelity mock data mode.");
        
        // Deep copy fallback ships so we can animate their positions
        const mockShips = JSON.parse(JSON.stringify(FALLBACK_SHIPS)) as Array<{
          mmsi: string;
          name: string;
          lat: number;
          lng: number;
          heading: number;
          speed: number;
          lastUpdated: string;
        }>;

        mockInterval = setInterval(() => {
          mockShips.forEach((ship) => {
            // Animate ships along their headings
            const headingRad = (ship.heading * Math.PI) / 180;
            const speedDeg = (ship.speed / 3600) * 0.1; // Convert speed in knots to deg/sec multiplier
            
            ship.lat += Math.sin(headingRad) * speedDeg;
            ship.lng += Math.cos(headingRad) * speedDeg;

            // Constrain within Hormuz box
            if (ship.lat < 25.5 || ship.lat > 27.5 || ship.lng < 55.0 || ship.lng > 57.5) {
              ship.heading = (ship.heading + 180) % 360; // turn back
            }
            
            ship.lastUpdated = new Date().toISOString();

            try {
              controller.enqueue(
                encoder.encode(`event: vessel\ndata: ${JSON.stringify(ship)}\n\n`)
              );
            } catch {
              cleanup();
            }
          });
        }, 3000); // Send updates every 3 seconds

        return;
      }

      // Connect to external AISStream API
      try {
        ws = new WebSocket("wss://stream.aisstream.io/v0/stream");

        ws.onopen = () => {
          console.log("[AISStream Proxy] Connected to stream.aisstream.io");
          try {
            const subMessage = aisService.getSubscriptionMessage();
            ws!.send(JSON.stringify(subMessage));
          } catch (err) {
            console.error("[AISStream Proxy] Failed to subscribe:", err);
            startMockFallback(controller);
          }
        };

        ws.onmessage = (event: MessageEvent) => {
          try {
            const parsedShip = aisService.parseAisMessage(event.data as string);
            if (parsedShip) {
              controller.enqueue(
                encoder.encode(`event: vessel\ndata: ${JSON.stringify(parsedShip)}\n\n`)
              );
            }
          } catch {
            // Error encoding or writing to stream
          }
        };

        ws.onerror = (err: Event) => {
          console.error("[AISStream Proxy] WebSocket error:", err);
          startMockFallback(controller);
        };

        ws.onclose = () => {
          console.log("[AISStream Proxy] WebSocket closed");
          startMockFallback(controller);
        };
      } catch (err) {
        console.error("[AISStream Proxy] Failed to instantiate WebSocket:", err);
        startMockFallback(controller);
      }
    },
    cancel() {
      cleanup();
    },
  });

  function startMockFallback(controller: ReadableStreamDefaultController) {
    if (mockInterval) return;
    console.log("[AISStream Proxy] Switching to simulation fallback mode.");
    
    const mockShips = JSON.parse(JSON.stringify(FALLBACK_SHIPS)) as Array<{
      mmsi: string;
      lat: number;
      lng: number;
      heading: number;
      speed: number;
      lastUpdated: string;
    }>;

    mockInterval = setInterval(() => {
      mockShips.forEach((ship) => {
        const headingRad = (ship.heading * Math.PI) / 180;
        const speedDeg = (ship.speed / 3600) * 0.1;
        ship.lat += Math.sin(headingRad) * speedDeg;
        ship.lng += Math.cos(headingRad) * speedDeg;
        ship.lastUpdated = new Date().toISOString();

        try {
          controller.enqueue(
            encoder.encode(`event: vessel\ndata: ${JSON.stringify(ship)}\n\n`)
          );
        } catch {
          cleanup();
        }
      });
    }, 3000);
  }

  function cleanup() {
    clearInterval(keepAliveInterval);
    clearInterval(mockInterval);
    if (ws) {
      try {
        ws.close();
      } catch { /* already closed */ }
    }
  }

  return new Response(stream, { headers });
}
