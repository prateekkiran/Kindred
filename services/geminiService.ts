
import { GoogleGenAI, Type } from "@google/genai";
import { Session, Target, TrialResponse, Claim, Authorization, Staff, Client } from "../types";

// NOTE: In a real production app, never expose API keys on the client.
// This should be proxied through a backend.
const API_KEY = process.env.API_KEY || ''; 

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateSessionNote = async (session: Session): Promise<string> => {
  if (!API_KEY) {
    console.warn("No API Key provided. Returning mock data.");
    return `[MOCK AI NOTE]
Session conducted with ${session.clientName}. 
Target mastery analysis indicates steady progress. 
Patient demonstrated high engagement during DTT blocks. 
No maladaptive behaviors observed.
Plan: Continue current reinforcement schedule.`;
  }

  const prompt = `
    Role: You are an expert BCBA (Board Certified Behavior Analyst).
    Task: Write a clinical session note based on the following structured data.
    Tone: Professional, objective, clinical, and payer-compliant.
    
    Session Data:
    Client: ${session.clientName}
    Duration: ${session.durationMinutes} minutes
    Targets Run: ${session.targets.length}
    
    Performance Data:
    ${session.targets.map(t => {
      const correct = t.trials.filter(tr => tr.response === TrialResponse.CORRECT).length;
      const total = t.trials.length;
      const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
      return `- ${t.program}: ${t.name} (${percentage}% accuracy over ${total} trials)`;
    }).join('\n')}
    
    Raw Notes from Therapist: "${session.notes}"
    
    Output Requirements:
    - Summarize progress.
    - Mention any specific barriers.
    - Do not hallucinate behaviors not mentioned.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Unable to generate note.";
  } catch (error) {
    console.error("AI Generation Error:", error);
    return "Error generating AI note. Please check network or API limits.";
  }
};

// --- NEW: REASONING FEATURE (Scheduling) ---
// Simulates locations for the purpose of the reasoning demo
const getMockLocation = (id: string, seedName: string) => {
    const seed = seedName.charCodeAt(0) + seedName.charCodeAt(seedName.length - 1);
    // Rough area around LA for demo
    const lat = 34.05 + (seed % 20) * 0.01;
    const lng = -118.25 + (seed % 20) * 0.01;
    return { lat: lat.toFixed(4), lng: lng.toFixed(4) };
};

export const optimizeScheduleWithReasoning = async (
    sessions: Session[], 
    staffList: Staff[]
): Promise<any> => {
    if (!API_KEY) return null;

    const staffContext = staffList.map(s => 
        `- ${s.name} (Role: ${s.role}, Burnout: ${s.burnoutScore}/100, Weekly Cap: ${s.weeklyHours}h)`
    ).join('\n');

    const sessionContext = sessions.map(s => {
        const loc = getMockLocation(s.id, s.clientName);
        return `- Session ID ${s.id}: Client ${s.clientName} at ${s.startTime} (${s.durationMinutes} min). Location: [${loc.lat}, ${loc.lng}]. Current Staff: ${staffList.find(st => st.id === s.staffId)?.name}`;
    }).join('\n');

    const prompt = `
        You are a Clinical Operations Director for an ABA clinic solving a complex scheduling puzzle.
        
        Constraints & Goals:
        1. Minimize Staff Burnout: Avoid assigning high-burnout staff to long durations if possible.
        2. Minimize Travel: Group sessions by simulated location proximity (Geospatial clustering).
        3. Continuity: Prefer keeping the same staff if burnout/travel permits.

        Staff Pool:
        ${staffContext}

        Today's Sessions to Optimize:
        ${sessionContext}

        Task:
        1. Analyze the current schedule.
        2. Re-assign staff to sessions to optimize the day.
        3. Provide a structured "Reasoning Trace" explaining your logic.

        Format the "reasoningTrace" as concise Markdown:
        - Use headers (###) for sections like "Analysis" and "Optimization Actions".
        - Use bullet points for specific moves.
        - Bold (**) key staff names or changes.
        - Keep it professional, crisp, and easy to scan. Avoid conversational filler.

        Return JSON ONLY:
        {
            "reasoningTrace": "markdown string...",
            "optimizedAssignments": [
                { "sessionId": "string", "newStaffName": "string", "reason": "string", "simulatedLocation": "string" }
            ],
            "estimatedSavingsMinutes": number
        }
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Utilizing Reasoning via Thinking Config
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                thinkingConfig: { thinkingBudget: 2048 } 
            }
        });
        return JSON.parse(response.text || "{}");
    } catch (error) {
        console.error("Reasoning Error:", error);
        return null;
    }
};

// --- NEW: LONG CONTEXT FEATURE (Report Generation) ---
export const generateLongitudinalReport = async (
    client: Client,
    sessions: Session[]
): Promise<string> => {
    if (!API_KEY) return `
# Clinical Progress Report: ${client.name}
**DOB:** ${client.dob || 'N/A'} | **Diagnosis:** ${client.diagnosis}
**Report Period:** Last 6 Months

## Executive Summary
[MOCK DATA: API Key Required]
The patient has demonstrated steady acquisition of skills across the communication and social domains. Maladaptive behaviors have shown a downward trend in both frequency and intensity.

## Skill Acquisition Analysis
- **Communication:** Manding repertoire has increased by 40%.
- **Social Skills:** Peer play duration has increased from 2m to 5m average.

## Behavioral Barriers
Primary barrier remains non-compliance during transitions. Intervention strategies have been updated to include a visual schedule.

## Recommendations
Continue services at current authorization level (20 hours/week) to maintain momentum and address new age-appropriate targets.
    `;

    // Prepare massive context
    let historyContext = `CLIENT PROFILE: ${client.name} (${client.diagnosis})\n`;
    historyContext += `Report Period: Last 6 Months\n\nSESSION LOGS:\n`;
    
    sessions.forEach(s => {
        historyContext += `--- SESSION DATE: ${s.startTime} ---\n`;
        historyContext += `Provider: ${s.staffId}\n`;
        historyContext += `Clinical Note: ${s.notes}\n`;
        historyContext += `Targets Data: ${s.targets.map(t => `${t.name} (${t.status})`).join(', ')}\n`;
        historyContext += `Behavior Incidents: ${s.behaviorLogs.map(b => `Type ${b.behaviorId}, Intensity ${b.intensity}, Value ${b.value}`).join('; ')}\n\n`;
    });

    const prompt = `
        You are a Board Certified Behavior Analyst (BCBA) writing a 6-month Insurance Progress Report.
        
        Input Data:
        ${historyContext}

        Task:
        Write a comprehensive, professional clinical narrative summarizing the client's progress over this period.
        
        Requirements:
        1. Use Markdown formatting with Headers (##), Bold text, and Lists.
        2. Identify trends in skill acquisition (e.g., "Mastery rate increased in Month 3").
        3. Analyze behavioral barriers (e.g., "Aggression spikes correlated with transitions").
        4. Provide specific recommendations for the next authorization period.
        5. Use professional medical/clinical terminology.
        
        Format: Markdown.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview', // Updated to Gemini 3 Pro
            contents: prompt,
            // Note: No thinkingConfig here as it is not supported on gemini-3-pro-preview
        });
        return response.text || "Unable to generate report.";
    } catch (error) {
        console.error("Long Context Error:", error);
        return "Error generating report. The context might be too large for the current API tier or an API error occurred.";
    }
};

export const analyzeDenialWithThinking = async (claim: Claim): Promise<any> => {
  if (!API_KEY) {
      return {
          reason: "Mock Analysis: Missing Modifier",
          suggestedAction: "Append modifier 59 to unbundle services.",
          confidenceScore: 88,
          rootCauseCategory: "Coding"
      };
  }

  const prompt = `
    You are a Medical Billing Expert specializing in ABA therapy claims.
    Analyze the following denied claim and determine the root cause and fix.
    
    Claim Context:
    - Payer: ${claim.payer}
    - CPT Code: ${claim.cptCode}
    - Amount: $${claim.amount}
    - Date: ${claim.dateOfService}
    - Client: ${claim.clientName}
    
    Task:
    1. Identify the most likely denial reason based on common payer rules for ABA.
    2. Recommend a specific fix (e.g., modifier, diagnosis pointer, auth match).
    3. Assign a confidence score.
    
    Return JSON ONLY:
    {
      "reason": "string",
      "suggestedAction": "string",
      "confidenceScore": number,
      "rootCauseCategory": "Coding" | "Documentation" | "Authorization" | "Credentialing"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', // Updated to 2.5 series to support thinkingConfig
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 4096 }, 
        responseMimeType: 'application/json'
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("AI Thinking Error:", error);
    return null;
  }
};

export const predictClaimRisk = async (claim: Claim, notes: string): Promise<{ riskScore: number, riskReason: string }> => {
    if (!API_KEY) return { riskScore: 15, riskReason: "Mock Analysis: Low risk detected. Documentation length adequate." };

    const prompt = `
        You are a Predictive Claims Engine for an insurance clearinghouse.
        Assess the probability of denial for this claim BEFORE submission.
        
        Claim Details:
        - Payer: ${claim.payer}
        - CPT Code: ${claim.cptCode}
        - Service Date: ${claim.dateOfService}
        
        Clinical Note Excerpt:
        "${notes.substring(0, 500)}..."
        
        Task:
        1. Evaluate if the clinical note supports the CPT code (Medical Necessity).
        2. Check for common red flags (e.g., subjective language, missing start/stop times - assume times are in metadata).
        3. Assign a Risk Score (0-100) where 100 is certain denial.
        
        Return JSON ONLY:
        {
            "riskScore": number,
            "riskReason": "string"
        }
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{"riskScore": 0, "riskReason": "Error"}');
    } catch (error) {
        console.error("Predictive Risk Error", error);
        return { riskScore: 0, riskReason: "AI Analysis Failed" };
    }
};

export const suggestCoding = async (session: Session): Promise<{ code: string, modifiers: string[], reasoning: string }> => {
    if (!API_KEY) return { code: '97153', modifiers: [], reasoning: "Mock: Standard RBT session detected." };

    const prompt = `
        You are a Certified Professional Coder (CPC) specializing in Behavioral Health.
        Recommend the appropriate CPT code and modifiers for this session.
        
        Session Data:
        - Duration: ${session.durationMinutes} minutes
        - Note Content: "${session.notes.substring(0, 300)}..."
        - Staff Role: Inferred (check if note mentions 'protocol modification' or 'supervision')
        
        Rules:
        - 97153: Adaptive Behavior Treatment (Direct)
        - 97155: Protocol Modification (Master's Level/BCBA)
        - 97151: Assessment
        
        Return JSON ONLY:
        {
            "code": "string",
            "modifiers": ["string"],
            "reasoning": "string"
        }
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    } catch (error) {
        console.error("Auto-Coding Error", error);
        return { code: '', modifiers: [], reasoning: "AI Service Unavailable" };
    }
};

export const generateAppealLetter = async (claim: Claim, denialReason: string): Promise<string> => {
    if (!API_KEY) return "Mock Appeal Letter: To Whom It May Concern, we dispute the denial of claim...";

    const prompt = `
      You are a Revenue Cycle Manager appealing a denied medical claim.
      Write a formal appeal letter to ${claim.payer}.
      
      Details:
      - Patient: ${claim.clientName}
      - Date of Service: ${claim.dateOfService}
      - CPT Code: ${claim.cptCode}
      - Denial Reason: ${denialReason}
      
      The services were medically necessary and authorized. Cite standard AMA CPT guidelines for ABA therapy where relevant.
      Keep it professional, concise, and persuasive.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Updated to 2.5 series to support thinkingConfig
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 4096 } 
            }
        });
        return response.text || "Unable to generate letter.";
    } catch (error) {
        console.error("AI Letter Generation Error:", error);
        return "Error generating appeal letter.";
    }
};

export const auditPayrollWithThinking = async (timesheetData: any): Promise<string> => {
    if (!API_KEY) return "Mock Audit: No significant anomalies detected. OT utilization is within normal range.";

    // Simplify payload to avoid token limits or circular errors
    const simplifiedData = JSON.stringify({
        staff: timesheetData.staffName,
        totalHrs: timesheetData.totalHours,
        ot: timesheetData.overtimeHours,
        sampleEntries: timesheetData.entries ? timesheetData.entries.slice(0, 15) : [] 
    });

    const prompt = `
      You are a Payroll Auditor for a healthcare practice.
      Review the following timesheet data summary for anomalies, compliance risks, or burnout indicators.
      
      Data: ${simplifiedData}
      
      Analyze for:
      1. Shifts > 10 hours without breaks?
      2. Excessive Overtime?
      3. Unusual ratios?
      
      Provide a concise 3-sentence risk assessment.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 4096 }
            }
        });
        return response.text || "Audit complete. No issues found.";
    } catch (error) {
        console.error("AI Thinking Error (Audit):", error);
        return "Unable to complete AI audit. Please check data format.";
    }
};

export const generateRenewalJustification = async (auth: Authorization): Promise<string> => {
    if (!API_KEY) return "Mock Justification: The client has shown progress but requires continued intensity to master age-appropriate social targets.";

    const prompt = `
        You are a Clinical Director asking an insurance company (${auth.payer}) for re-authorization of ABA services.
        
        Client Context:
        - Name: ${auth.clientName}
        - Current Authorization: ${auth.totalHours} hours
        - Utilization: ${auth.usedHours.toFixed(1)} hours used
        - Service Code: ${auth.serviceCode}
        
        Task:
        Write a 1-paragraph clinical justification for renewing the authorization at the same or higher intensity.
        Focus on medical necessity, the risk of regression if services are reduced, and the high utilization rate as evidence of treatment adherence.
        Use formal medical language.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Updated to 2.5 series to support thinkingConfig
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 4096 } 
            }
        });
        return response.text || "Unable to generate justification.";
    } catch (error) {
        console.error("AI Justification Error:", error);
        return "Error generating AI justification.";
    }
};

export const generateClinicalTargets = async (domain: string, clientName: string, description: string): Promise<any[]> => {
    if (!API_KEY) {
        return [
            { name: "Mock Target 1", desc: "Description 1", type: "DTT" },
            { name: "Mock Target 2", desc: "Description 2", type: "NET" }
        ];
    }

    const prompt = `
        You are a BCBA creating a clinical program for a client named ${clientName}.
        Domain: ${domain}
        Context: ${description}
        
        Generate 3 distinct, clinical targets (programs) for this domain.
        Return JSON format ONLY:
        [
            { "name": "Target Name", "desc": "Instructional Note", "type": "DTT" | "NET" | "FLUENCY" | "DURATION" }
        ]
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json'
            }
        });
        return JSON.parse(response.text || "[]");
    } catch (error) {
        console.error("Target Generation Error", error);
        return [];
    }
};

export const generateStimulusImage = async (targetName: string): Promise<string | null> => {
    if (!API_KEY) return null;

    const prompt = `A clear, high-quality, photo-realistic educational image representing: ${targetName}. White background, no text.`;

    try {
        // Using Gemini 2.5 Flash Image to generate (or standard Imagen if available via this SDK route, otherwise Flash Image)
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [{ text: prompt }]
            }
        });
        
        // Find image part
        const imagePart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (imagePart?.inlineData?.data) {
            return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
        }
        return null;
    } catch (error) {
        console.error("Image Gen Error", error);
        return null;
    }
};
