import { HORMUZ_BBOX } from "../../constants";

export const aisService = {
  getSubscriptionMessage() {
    const apiKey = process.env.AISSTREAM_API_KEY;
    if (!apiKey) {
      throw new Error("AISSTREAM_API_KEY is not defined in server environment variables.");
    }

    return {
      APIKey: apiKey,
      BoundingBoxes: [
        [
          [HORMUZ_BBOX.minLat, HORMUZ_BBOX.minLng],
          [HORMUZ_BBOX.maxLat, HORMUZ_BBOX.maxLng],
        ],
      ],
      FiltersShipDecoded: {
        ShipTypes: [
          80, // Tanker
          81, // Tanker, Hazard Cat A
          82, // Tanker, Hazard Cat B
          83, // Tanker, Hazard Cat C
          84, // Tanker, Hazard Cat D
          89, // Tanker, No additional info
          70, // Cargo
          79, // Cargo, No additional info
        ],
      },
    };
  },

  // Parses raw AISStream messages into our standard Vessel interface
  parseAisMessage(rawMessage: string) {
    try {
      const msg = JSON.parse(rawMessage);
      const metadata = msg.MetaData;
      const messageType = msg.MessageType;

      if (!metadata || !messageType) return null;

      // Extract details based on message type
      const shipName = metadata.ShipName?.trim() || "UNKNOWN TANKER";
      const mmsi = metadata.MMSI?.toString();
      const lat = metadata.Latitude;
      const lng = metadata.Longitude;
      const heading = msg.Message?.PositionReport?.TrueHeading || 0;
      const speed = (msg.Message?.PositionReport?.Sog || 0) / 10; // Speed over ground in knots

      // Determine crude grade mapping based on MMSI mod for demonstration variety
      const grades = [
        "Heavy Sour (Urals)",
        "Medium Sour (Arab Light)",
        "Light Sweet (WTI)",
        "Heavy Sour (Basra Medium)",
      ];
      const mmsiNum = parseInt(mmsi || "0", 10);
      const grade = grades[mmsiNum % grades.length];

      // Check if flagged/sanctioned (e.g., Iranian or sanctioned list)
      const sanctioned = mmsiNum % 7 === 0; // Simulated indicator for testing

      return {
        mmsi,
        name: shipName,
        lat,
        lng,
        heading,
        speed,
        grade,
        cargoVolume: 1000000 + (mmsiNum % 15) * 100000, // Simulated cargo volume
        sanctioned,
        status: msg.Message?.PositionReport?.NavigationalStatus || "Underway Using Engine",
        lastUpdated: new Date().toISOString(),
        destination: msg.Message?.ShipStaticData?.Destination || "IN TRANSIT",
      };
    } catch (err) {
      console.error("Error parsing AISStream message:", err);
      return null;
    }
  },
};
