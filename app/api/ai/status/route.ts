export function GET() {
  const enabled = Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN)
  return Response.json({ enabled })
}
