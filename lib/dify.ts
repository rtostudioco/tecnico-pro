import "server-only";
const BASE_URL=(process.env.DIFY_BASE_URL||"https://api.dify.ai/v1").replace(/\/$/,"");
export type DiagnosticInput={ticketId?:string;subject:string;description:string;assetContext?:string};
export async function runDifyDiagnostic(input:DiagnosticInput,userId:string){
  const key=process.env.DIFY_DIAGNOSTIC_API_KEY;
  if(!key)throw new Error("DIFY_NOT_CONFIGURED");
  const configuredTimeout=Number(process.env.DIFY_TIMEOUT_SECONDS||30);
  const timeoutSeconds=Number.isFinite(configuredTimeout)?Math.min(120,Math.max(5,configuredTimeout)):30;
  let response:Response;
  try {
    response=await fetch(`${BASE_URL}/chat-messages`,{
      method:"POST",
      headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
      body:JSON.stringify({
        inputs:{ticket_id:input.ticketId||"",asset_context:input.assetContext||""},
        query:`Asunto: ${input.subject}\nDescripción: ${input.description}\nAnaliza el incidente y propone pasos de diagnóstico seguros.`,
        response_mode:"blocking",
        user:userId
      }),
      cache:"no-store",
      signal:AbortSignal.timeout(timeoutSeconds*1000)
    });
  } catch(error) {
    if(error instanceof Error && error.name==="TimeoutError") throw new Error("DIFY_TIMEOUT");
    throw error;
  }
  if(!response.ok)throw new Error(`DIFY_REQUEST_FAILED:${response.status}`);
  return response.json() as Promise<{answer?:string;conversation_id?:string;message_id?:string}>;
}