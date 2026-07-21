export const compactMoney=(value)=>{
 if(value===null||value===undefined||Number.isNaN(value)) return 'N/D';
 const abs=Math.abs(value);
 const sign=value<0?'-':'';
 if(abs>=1_000_000) return `${sign}€ ${(abs/1_000_000).toFixed(abs>=10_000_000?1:2).replace('.',',')} M`;
 if(abs>=1_000) return `${sign}€ ${(abs/1_000).toFixed(1).replace('.',',')} K`;
 return `${sign}€ ${abs.toLocaleString('it-IT')}`;
};
export const compactNumber=(value)=> value===null||value===undefined?'N/D':Number(value).toLocaleString('it-IT');
export const pct=(value)=> value===null||value===undefined?'N/D':`${Number(value).toFixed(1).replace('.',',')}%`;
export const ratio=(value)=> value===null||value===undefined?'N/D':`${Number(value).toFixed(2).replace('.',',')}x`;
export const trendPct=(series,key)=>{
 if(!series||series.length<2) return 0;
 const last=series[series.length-1]?.[key]||0; const prev=series[series.length-2]?.[key]||0;
 return prev===0?0:((last-prev)/Math.abs(prev))*100;
};
export const riskTone=(v)=> v>=68?'red':v>=55?'orange':'green';
export const scoreTone=(v)=> v>=75?'green':v>=55?'blue':v>=42?'orange':'red';
