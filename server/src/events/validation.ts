import {AuthError} from '../auth/errors';
export function invalid(): never { throw new AuthError(400,'Invalid event input'); }
export function identifier(value: unknown): string {
  if(typeof value!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))return invalid();
  return value;
}
export function text(value: unknown, max=200): string {
  if(typeof value!=='string'||/[\u0000-\u001f\u007f-\u009f]/u.test(value)||!value.trim()||Array.from(value.trim()).length>max) return invalid();
  if(Array.from(value).some(character=>{const point=character.codePointAt(0)!;return point>=0xd800&&point<=0xdfff;}))return invalid();
  return value.trim();
}
export function money(value: unknown): string {
  if(typeof value!=='string'||!/^\d{1,19}$/.test(value)||BigInt(value)>9223372036854775807n) return invalid();
  return BigInt(value).toString();
}
export function timestamp(value: unknown): string {
  if(typeof value!=='string') return invalid();
  const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if(!match) return invalid();
  const [year,month,day,hour,minute,second]=match.slice(1,7).map(Number) as [number,number,number,number,number,number];
  const leap=year%4===0&&(year%100!==0||year%400===0);
  const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  const zone=match[8]!;
  if(year<1||month<1||month>12||day<1||day>days[month-1]!||hour>23||minute>59||second>59||
    (zone!=='Z'&&(Number(zone.slice(1,3))>23||Number(zone.slice(4,6))>59))) return invalid();
  const parsed=new Date(value);
  if(!Number.isFinite(parsed.getTime())||parsed.getUTCFullYear()<1||parsed.getUTCFullYear()>9999) return invalid();
  return parsed.toISOString();
}
export function metadata(body: unknown, creation=false) {
  if(!body||typeof body!=='object'||Array.isArray(body)) return invalid();
  const input=body as Record<string,unknown>;
  const allowed=['eventCode','name','venue','category','startsAt','ticketPricePaise',...(creation?['totalSeats']:[])];
  if(Object.keys(input).some(key=>!allowed.includes(key))) return invalid();
  const eventCode=text(input.eventCode,64).toUpperCase();
  if(Array.from(eventCode).length>64) return invalid();
  return {eventCode,name:text(input.name),venue:text(input.venue),category:text(input.category,100),startsAt:timestamp(input.startsAt),ticketPricePaise:money(input.ticketPricePaise)};
}
export function capacity(value: unknown): number {
  if(typeof value!=='number'||!Number.isInteger(value)||value<0||value>2147483647) return invalid();
  return value;
}
export function searchFilters(query: Record<string,unknown>) {
  const result: Record<string,string>={};
  for(const [key,value] of Object.entries(query)){
    if(['name','venue','category'].includes(key)) result[key]=text(value,key==='category'?100:200);
    else if(['from','to'].includes(key)) result[key]=timestamp(value);
    else if(['minPricePaise','maxPricePaise'].includes(key)) result[key]=money(value);
    else invalid();
  }
  if(result.from&&result.to&&result.from>result.to) invalid();
  if(result.minPricePaise&&result.maxPricePaise&&BigInt(result.minPricePaise)>BigInt(result.maxPricePaise)) invalid();
  return result;
}
