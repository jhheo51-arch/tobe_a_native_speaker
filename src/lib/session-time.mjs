export function safeSessionEndTime(startedAt,clientNow=Date.now()){
 const start=Date.parse(startedAt);
 if(!Number.isFinite(start))throw new TypeError('A valid database session start time is required.');
 const now=Number(clientNow);
 return new Date(Math.max(start,Number.isFinite(now)?now:start)).toISOString();
}
