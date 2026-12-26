import {ImageResponse} from "next/og";
export const size={width:1200,height:630};
export const contentType="image/png";
export default function Image(){return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",padding:75,justifyContent:"center",background:"#10151F",color:"#fff"}}><div style={{fontSize:29,color:"#aebeff",marginBottom:30}}>AURONIX WEBSITES</div><div style={{fontSize:85,fontWeight:700}}>We build websites</div><div style={{fontSize:85,fontWeight:700,color:"#bac8ff"}}>that mean business.</div><div style={{fontSize:25,marginTop:32}}>A division of Auronix Commerce LLC</div></div>,size);}

