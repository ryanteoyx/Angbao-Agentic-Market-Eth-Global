import {pathToFileURL} from "node:url";import {resolve} from "node:path";
import{defineConfig}from'vite';
const names=['uniswap-quote','hedera-quote','bloxchain-status','currency-quotes','usdc-reserve'];
function api(server){server.middlewares.use(async(req,res,next)=>{const u=new URL(req.url,'http://localhost'),n=u.pathname.replace(/^\/api\//,'');if(!names.includes(n))return next();try{let {default:fn}=await import(pathToFileURL(resolve(process.cwd(),'api',n+'.mjs')).href);req.query=Object.fromEntries(u.searchParams);res.status=c=>(res.statusCode=c,res);res.json=x=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x))};return await fn(req,res)}catch{res.statusCode=503;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({reason:'Network integration unavailable.'}))}})}
export default defineConfig({plugins:[{name:'local-api',configureServer:api,configurePreviewServer:api}]});
