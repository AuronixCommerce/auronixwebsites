import {NextResponse,type NextRequest} from "next/server";

export function middleware(request:NextRequest){
  const token=request.nextUrl.pathname.split("/").at(-1)||"";
  if(!/^[A-Za-z0-9_-]{43}$/.test(token)){
    return new NextResponse("Preview expired or unavailable.",{status:404,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer","Content-Type":"text/plain; charset=utf-8"}});
  }
  return NextResponse.next();
}

export const config={matcher:"/preview/:token"};
