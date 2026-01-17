
import { Payer, Session, Client, Office } from "../types";

/**
 * Calculates the billable amount for a session based on the Hierarchical Contract Matrix.
 * 
 * Logic Flow:
 * 1. Identify the Service Code (CPT) and Duration.
 * 2. Identify the Payer (via Client Policy).
 * 3. Identify the Office Location (via Client Office assignment).
 * 4. Look up Payer Fee Schedule for the CPT Code.
 * 5. Check for Regional Overrides (Office-specific rates).
 * 6. Fallback to Payer Base Rate.
 * 7. Fallback to System Default (Safety Net).
 */
export const calculateSessionRevenue = (
    session: Session, 
    client: Client | undefined, 
    payer: Payer | undefined,
    offices: Office[]
): { amount: number, rateUsed: number, isOverride: boolean, note: string } => {
    
    // 1. Basic Quantities
    const units = session.durationMinutes / 15; // Assuming 15-min units for ABA
    const code = session.serviceCode || '97153'; // Default to RBT code if missing

    // Safety net defaults
    const DEFAULT_RATE = 50.00; // Fallback hourly
    const fallbackAmount = (session.durationMinutes / 60) * DEFAULT_RATE;

    if (!client || !payer) {
        return { 
            amount: fallbackAmount, 
            rateUsed: DEFAULT_RATE, 
            isOverride: false, 
            note: 'System Default (Missing Client/Payer)' 
        };
    }

    // 2. Find Fee Schedule Entry
    const rateDef = payer.rates.find(r => r.code === code);

    if (!rateDef) {
        return { 
            amount: fallbackAmount, 
            rateUsed: DEFAULT_RATE, 
            isOverride: false, 
            note: `Code ${code} not in Payer Contract` 
        };
    }

    // 3. Determine Office Context
    // We use the first assigned office for the client as the "Home Office" for billing logic
    const clientOfficeId = client.officeIds && client.officeIds.length > 0 ? client.officeIds[0] : null;
    
    let appliedRate = rateDef.billRate; // Default to Base Bill Rate
    let isOverride = false;
    let note = 'Base Payer Rate';

    // 4. Check for Overrides
    if (clientOfficeId && rateDef.overrides) {
        const override = rateDef.overrides.find(o => o.officeId === clientOfficeId);
        if (override) {
            appliedRate = override.billRate;
            isOverride = true;
            const officeName = offices.find(o => o.id === clientOfficeId)?.name || 'Regional';
            note = `Regional Override: ${officeName}`;
        }
    }

    // 5. Calculate Total
    // Rate is usually per hour in UI inputs, but ABA is 15-min units. 
    // IMPORTANT: In this system, we store "Bill Rate" as HOURLY for simplicity in UI, 
    // but calculate based on duration.
    // If the mock data stores it as Unit Rate, adjust accordingly. 
    // Assuming Mock Data rates (e.g. 120.00) are HOURLY.
    
    const totalAmount = (session.durationMinutes / 60) * appliedRate;

    return {
        amount: totalAmount,
        rateUsed: appliedRate,
        isOverride,
        note
    };
};
