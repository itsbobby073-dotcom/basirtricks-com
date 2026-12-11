export default function Orb({size=56,glow=true}:{size?:number;glow?:boolean}){
  return (<div className={`orb rounded-full ${glow?'shadow-orb':''} flex items-center justify-center text-white font-black`} style={{width:size,height:size,fontSize:size*.42}}>✦</div>)
}
