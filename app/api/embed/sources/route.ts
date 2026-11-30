import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const q=req.nextUrl.searchParams; const type=q.get("type"); const id=q.get("id");
  if (!id || !["movie","tv","anime"].includes(type||"")) return NextResponse.json({error:"Provide type=movie|tv|anime and id."},{status:400});
  // Source discovery is intentionally limited to providers configured and authorized by Streamivio.
  return NextResponse.json({type,id,episode:q.get("episode"),season:q.get("season"),audio:q.get("audio"),sources:[],message:"No authorized source discovery provider is configured."},{headers:{"Cache-Control":"no-store"}});
}