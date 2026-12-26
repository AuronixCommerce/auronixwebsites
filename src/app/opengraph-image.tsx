import {ImageResponse} from "next/og";
import {readFile} from "node:fs/promises";
export const size={width:1200,height:630};
export const contentType="image/png";
export const alt="Auronix Websites. We build websites that mean business.";
export default async function Image(){
 const logo=await readFile(process.cwd()+"/public/branding/logo-white.png");
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",padding:76,justifyContent:"space-between",background:"linear-gradient(125deg,#101e54,#3156d9)",color:"#fff"}}>
 <img alt="Auronix Websites" width="335" height="54" src={"data:image/png;base64,"+logo.toString("base64")}/>
 <div style={{display:"flex",flexDirection:"column",fontSize:94,letterSpacing:-5,lineHeight:1.06,fontWeight:700}}><span>We build websites</span><span>that mean business.</span></div>
 <div style={{fontSize:23,color:"#e0e7ff"}}>A division of Auronix Commerce LLC</div></div>,size);
}
