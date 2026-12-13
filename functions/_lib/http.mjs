export const noStore={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'};
export const json=(body,status=200)=>Response.json(body,{status,headers:noStore});
export class ApiError extends Error{constructor(status,message){super(message);this.status=status;}}
export function fail(status,message){throw new ApiError(status,message);}
export function problem(error){return json({error:error instanceof ApiError?error.message:'요청을 처리하지 못했습니다.'},error instanceof ApiError?error.status:502);}
export async function bodyOf(request){
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')fail(415,'JSON 요청이 필요합니다.');
 if(Number(request.headers.get('content-length'))>16000)fail(413,'요청이 너무 큽니다.');
 const raw=await request.text();if(raw.length>16000)fail(413,'요청이 너무 큽니다.');
 try{return JSON.parse(raw);}catch{fail(400,'요청 형식을 확인하세요.');}
}
export async function authorize(request,env,fetcher){
 const origin=request.headers.get('origin');if(origin!==new URL(request.url).origin)fail(403,'허용되지 않은 출처입니다.');
 const header=request.headers.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9._~-]{8,8192}$/.test(header))fail(401,'로그인이 필요합니다.');
 if(!/^https:\/\/[^/]+\/?$/.test(env.SUPABASE_URL||'')||!env.SUPABASE_ANON_KEY)fail(503,'인증 서버가 설정되지 않았습니다.');
 const response=await fetcher(`${env.SUPABASE_URL.replace(/\/$/,'')}/auth/v1/user`,{headers:{Authorization:header,apikey:env.SUPABASE_ANON_KEY},redirect:'error'});
 if(!response.ok)fail(401,'로그인이 만료되었습니다.');
 const user=await response.json();if(typeof user.id!=='string'||!user.id)fail(401,'로그인 사용자를 확인할 수 없습니다.');
 return {userId:user.id,authorization:header,apikey:env.SUPABASE_ANON_KEY,base:env.SUPABASE_URL.replace(/\/$/,'')};
}
export async function safetyId(userId){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(userId));
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
