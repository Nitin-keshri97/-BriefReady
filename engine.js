export const fields=['Scope and pages','Required functionality','Delivery deadline','Budget','Content ownership','Acceptance criteria'];
const vague=/\b(modern|simple|ASAP|quickly|maybe|might|possibly|soon|nice|TBD|easy to manage|user[- ]friendly|intuitive|fast|scalable)\b/i;
const uncertain=/\b(no|not|never|without|exclude|optional|might|maybe|could|if|unless|consider|possibly|instead)\b/i;
const feature=/\b(website|app|portal|dashboard|payments?|product listings?|shopping cart|mobile[- ]friendly|responsive|login|signup|search|reports?|booking|integration|landing page|contact form)\b/i;
const responsibility=/\b(I|we|client|customer)\s+(will|shall|can)\s+(provide|supply|send|share)\b/i;
const financial=/\b(budget|cost|price|deadline|delivery date)\b|[₹$€£]/i;
const clean=s=>s.trim().replace(/\s+/g,' ');
const key=s=>clean(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function topic(s){if(/deadline|timeline|delivery date|ASAP|turnaround/i.test(s))return 'timeline';if(/easy to manage|management functionality|content management|\bCMS\b/i.test(s))return 'management';if(/modern|design style|design preference|visual style/i.test(s))return 'design';return '';}
function contextFor(source,quote){const at=source.indexOf(quote);const start=Math.max(source.lastIndexOf('. ',at-1),source.lastIndexOf('\n',at-1))+1;const end=source.indexOf('. ',at+quote.length);return source.slice(start,end<0?source.length:end+1);}
// Recover explicitly stated atomic clauses from common compound requests. Never run on conditional or negative sentences.
function recover(source){const out=[];const add=(quote,kind='deliverable',status='confirmed',label=quote)=>out.push({quote,kind,status,label});
 for(const sentence of source.split(/(?<=[.!?])\s+|\n+/)){
  if(uncertain.test(sentence))continue;
  const project=sentence.match(/\b(?:e-commerce|ecommerce|portfolio|business|clothing|booking|restaurant|educational) website(?: for (?:my|our|a|the) [\w -]+?(?=[.,;]|$))?/i);if(project&&/\b(need|want|build|create|develop|require)\b/i.test(sentence))add(project[0]);
  const list=sentence.match(/\b(?:should include|must include|needs? to include|include)\s+([^.!?;]+)/i);if(list){for(const part of list[1].split(/,\s*(?:and\s+)?|\s+and\s+/i)){const q=part.trim();if(feature.test(q)&&!vague.test(q))add(q);}}
  const owner=sentence.match(/\b(?:I|we|the client|client)\s+(?:will|shall)\s+(?:provide|supply|send|share)\s+[^,.;]+/i);if(owner)add(owner[0],'responsibility');
  const budget=sentence.match(/\b(?:my |our |the )?budget\s+(?:is|of|:)\s*[₹$€£]?\s*[\d,]+(?:\.\d+)?/i);if(budget)add(budget[0],'budget');
  if(/\b(should|must|need|want|required)\b/i.test(sentence)){for(const m of sentence.matchAll(/\b(?:mobile-friendly|responsive design)\b/gi))add(m[0]);}
  for(const m of sentence.matchAll(/\b(?:modern|ASAP|easy to manage)\b/gi))add(m[0],'other','unclear',topic(m[0])==='timeline'?'Exact delivery deadline':topic(m[0])==='design'?'Design preference':'Management functionality');
 }return out;}
export function validate(raw,source){
 if(!raw||!Array.isArray(raw.items)||!Array.isArray(raw.missing)||!Array.isArray(raw.questions))throw Error('Invalid analysis format');
 const items=[];const validRaw=raw.items.slice(0,50).filter(x=>x&&typeof x.label==='string'&&typeof x.quote==='string'&&x.quote.trim()&&source.includes(x.quote)&&['confirmed','unclear'].includes(x.status));if(!validRaw.length)throw Error('No verifiable evidence returned');for(const x of [...validRaw,...recover(source).filter(y=>validRaw.some(x=>x.quote.includes(y.quote)||y.quote.includes(x.quote)))]){
 if(!x||typeof x.label!=='string'||typeof x.quote!=='string'||!x.quote.trim()||!source.includes(x.quote)||!['confirmed','unclear'].includes(x.status))continue;
 const quote=x.quote;const context=contextFor(source,quote);const status=x.status==='confirmed'&&!vague.test(quote)&&!uncertain.test(quote)&&!uncertain.test(context)?'confirmed':'unclear';
 let kind=responsibility.test(quote)?'responsibility':financial.test(quote)?(/budget|[₹$€£]/i.test(quote)?'budget':'timeline'):['responsibility','budget','timeline','constraint'].includes(x.kind)?x.kind:((['deliverable','feature','functionality'].includes(String(x.kind).toLowerCase())||feature.test(quote))?'deliverable':'other');
 if(status!=='confirmed')kind='other';
 items.push({status,label:status==='confirmed'?quote:clean(x.label).slice(0,300),quote,kind});
 }
 if(!items.length)throw Error('No verifiable evidence returned');
 let unique=[...new Map(items.map(x=>[x.status+'|'+key(x.quote),x])).values()];
 // Merge equivalent nested excerpts only within the same kind and status.
 const canonical=s=>key(s).replace(/^(a|an|the) /,'').replace(/ for (my|our|a|the) .+$/,'').replace(/\bpayments\b/g,'payment');
 unique=unique.filter((x,i)=>!unique.some((y,j)=>i!==j&&x.status===y.status&&x.kind===y.kind&&canonical(x.quote)===canonical(y.quote)&&(y.quote.length>x.quote.length||(y.quote.length===x.quote.length&&j<i))));
 // Prefer more specific source excerpts where an encompassing compound was split.
 unique=unique.filter(x=>{const subs=unique.filter(y=>y!==x&&y.quote.length<x.quote.length&&x.quote.includes(y.quote));return !(subs.length>=2||(x.status==='unclear'&&subs.some(y=>y.status==='unclear'&&topic(y.quote)&&topic(y.quote)===topic(x.quote))));});
 const strings=a=>[...new Map(a.filter(x=>typeof x==='string'&&x.trim()).map(x=>[key(x),clean(x).slice(0,400)])).values()];
 const unclearTopics=new Set(unique.filter(x=>x.status==='unclear').map(x=>topic(x.label+' '+x.quote)).filter(Boolean));
 const suggested=[];
 const addMissing=(name,pattern,question)=>{if(!pattern.test(source))suggested.push([name,question]);};
 if(/\bwebsite\b/i.test(source)){
 addMissing('Required pages',/\bpages?\b/i,'Which pages are required?');
 addMissing('Hosting and domain responsibility',/\b(hosting|domain)\b/i,'Who will arrange hosting and the domain?');
 }
 if(/online payments?|payment integration/i.test(source))addMissing('Payment gateway preference',/\b(stripe|razorpay|paypal|payment gateway|payment provider)\b/i,'Which payment gateway should be used?');
 if(/product listings?|e-commerce/i.test(source))addMissing('Initial catalogue size',/\b\d+\s+products?\b|catalogue size/i,'How many products should be listed initially?');
 addMissing('Acceptance criteria',/acceptance criteria|definition of done|success criteria/i,'What are the acceptance criteria for the completed project?');
 const missing=strings([...raw.missing,...suggested.map(x=>x[0])]).filter(x=>!unclearTopics.has(topic(x))).slice(0,10);
 const rank=q=>/deadline|delivery date|acceptance|success|scope|required pages|which pages|management features/i.test(q)?0:/payment|design|product|manage|content|budget/i.test(q)?1:2;
 const questions=strings([...suggested.map(x=>x[1]),...raw.questions]).sort((a,b)=>rank(a)-rank(b)).slice(0,8);
 return {items:unique,missing,questions,deliverables:unique.filter(x=>x.status==='confirmed'&&x.kind==='deliverable').map(x=>x.quote)};
}
export const example='I need a modern e-commerce website with online payment. Budget is ₹20,000. Need it ASAP.';
export const exampleRaw={items:[{status:'confirmed',label:'Website',quote:'e-commerce website',kind:'deliverable'},{status:'confirmed',label:'Payment',quote:'online payment',kind:'deliverable'},{status:'confirmed',label:'Budget',quote:'Budget is ₹20,000',kind:'other'},{status:'unclear',label:'Design style is undefined',quote:'modern'},{status:'unclear',label:'Exact deadline is undefined',quote:'ASAP'}],missing:['Number and names of pages','Payment gateway preference','Content ownership','Acceptance criteria'],questions:['What is the exact delivery date?','Which pages and features are required?','Which payment gateway should be used?','Who will supply content and images?','How will you approve the completed website?']};
