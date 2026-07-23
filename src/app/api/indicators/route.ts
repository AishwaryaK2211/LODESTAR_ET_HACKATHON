import { NextResponse } from "next/server";
import { fredService } from "../../../services/finance/fredService";
import { eiaService } from "../../../services/finance/eiaService";
import { FALLBACK_ECONOMIC_DATA } from "../../../constants";

export async function GET() {
  try {
    const [fredData, eiaData] = await Promise.allSettled([
      fredService.fetchMacroIndicators(),
      eiaService.fetchEnergyStats(),
    ]);

    const result = {
      inflationRate: FALLBACK_ECONOMIC_DATA.inflationRate,
      interestRate: FALLBACK_ECONOMIC_DATA.interestRate,
      dollarIndex: FALLBACK_ECONOMIC_DATA.dollarIndex,
      petroleumInventory: FALLBACK_ECONOMIC_DATA.petroleumInventory,
      crudeProduction: FALLBACK_ECONOMIC_DATA.crudeProduction,
      lastUpdated: new Date().toISOString(),
    };

    if (fredData.status === "fulfilled") {
      result.inflationRate = fredData.value.inflationRate;
      result.interestRate = fredData.value.interestRate;
      result.dollarIndex = fredData.value.dollarIndex;
    }

    if (eiaData.status === "fulfilled") {
      result.petroleumInventory = eiaData.value.petroleumInventory;
      result.crudeProduction = eiaData.value.crudeProduction;
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[Indicators API Route Error]:", msg);
    return NextResponse.json(FALLBACK_ECONOMIC_DATA);
  }
}
