// Serves the built copy and the Netlify functions against the emulators (used by flow.mjs).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { generateKeyPairSync } from 'node:crypto'
Object.assign(process.env,{REACT_APP_FIREBASE_PROJECT_ID:'demo-e2e',FIREBASE_CLIENT_EMAIL:'x@demo-e2e.iam.gserviceaccount.com',PASSWORD_KEY:'k',FIRESTORE_EMULATOR_HOST:'127.0.0.1:8787',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9199',
 FIREBASE_PRIVATE_KEY:generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}}).privateKey})
const fns={}; for(const n of ['admin-auth','hrs','public-slots']) fns[n]=(await import(`./netlify/functions/${n}.mjs`)).default
const B=path.resolve('build'), T={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'}
export const server=http.createServer(async(q,r)=>{const u=new URL(q.url,'http://127.0.0.1:4555'); const m=u.pathname.match(/^\/\.netlify\/functions\/([\w-]+)$/)
 if(m){const ch=[];for await(const c of q)ch.push(c); try{const x=await fns[m[1]](new Request(u,{method:q.method,headers:q.headers,...(q.method==='POST'&&{body:Buffer.concat(ch)})})); r.writeHead(x.status,Object.fromEntries(x.headers)); r.end(await x.text())}catch(e){r.writeHead(500);r.end(String(e))} return}
 let f=path.join(B,path.normalize(u.pathname)); if(!f.startsWith(B)||!fs.existsSync(f)||fs.statSync(f).isDirectory()) f=path.join(B,'index.html'); r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}); r.end(fs.readFileSync(f))}).listen(4555,'127.0.0.1')
