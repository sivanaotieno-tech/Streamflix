import {NextRequest,NextResponse} from "next/server";

const validContentId=(value:string)=>/^tt\d{5,10}$/i.test(value)||/^\d{1,12}$/.test(value);
const jsonHeaders={"Cache-Control":"no-store"};

export async function GET(request:NextRequest){
  const params=request.nextUrl.searchParams;
  const id=(params.get("id")||"").trim();
  const type=(params.get("type")||"movie").trim().toLowerCase();
  const season=(params.get("season")||"").trim();
  const episode=(params.get("episode")||"").trim();

  if(!validContentId(id)){
    return NextResponse.json({available:false,error:"Provide a valid IMDb ID (tt…) or numeric TMDB ID."},{status:400,headers:jsonHeaders});
  }
  if(type!=="movie"&&type!=="tv"){
    return NextResponse.json({available:false,error:"Type must be movie or tv."},{status:400,headers:jsonHeaders});
  }
  if((season&&!episode)||(!season&&episode)||((season||episode)&&type!=="tv")||
     (season&&(!/^\d{1,3}$/.test(season)||Number(season)<1))||
     (episode&&(!/^\d{1,4}$/.test(episode)||Number(episode)<1))){
    return NextResponse.json({available:false,error:"Season and episode must be positive integers, supplied together for TV titles only."},{status:400,headers:jsonHeaders});
  }

  return NextResponse.json({
    available:false,
    message:"The configured authorized playback resolver does not expose playback metadata.",
  },{status:501,headers:jsonHeaders});
}
