import {resolve} from 'node:path';
import {createDevServer,loadDevEnv} from './dev-server.mjs';

const args=process.argv.slice(2);const portIndex=args.indexOf('--port');
const port=Number(portIndex>=0?args[portIndex+1]:process.env.PORT||4173);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be an integer from 1 to 65535.');
const env=await loadDevEnv();
const server=createDevServer({env,distDir:resolve('dist')});
server.listen(port,'127.0.0.1',()=>console.log(`English Speaking Studio ready at http://127.0.0.1:${port}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
