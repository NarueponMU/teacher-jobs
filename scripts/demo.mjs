import {spawnSync,spawn} from 'node:child_process';
if(process.env.NODE_ENV==='production')throw new Error('Demo mode is development only');
// `demo.mjs start` serves the finished build instead of the dev server; run `npm run build` first.
const mode=process.argv[2]==='start'?['start']:['dev','--webpack'];
const env={...process.env,DATABASE_DRIVER:'sqlite',SQLITE_PATH:process.env.SQLITE_PATH||'.data/teachmatch.sqlite',DEMO_SEED:'true',APP_URL:'http://localhost:3100'};
for(const script of ['scripts/migrate.ts','scripts/seed.ts']){const result=spawnSync(process.execPath,['--experimental-strip-types','--disable-warning=ExperimentalWarning',script],{env,stdio:'inherit'});if(result.status!==0)process.exit(result.status||1);}
console.log('\nSQLite demonstration mode. PostgreSQL has NOT been started. Open http://localhost:3100\n');
const server=spawn(process.execPath,['node_modules/next/dist/bin/next',...mode,'--hostname','127.0.0.1','--port','3100'],{env,stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.kill(signal));
server.on('exit',code=>process.exit(code||0));
