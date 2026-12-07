const json=(data,status=200,cors={})=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const clean=(v,max=200)=>String(v??"").trim().slice(0,max);
async function audit(db,action,type,id,detail={}) {
  await db.prepare("INSERT INTO ben_audit_log(actor,action,entity_type,entity_id,detail,created_at) VALUES(?,?,?,?,?,?)")
    .bind("api",action,type,String(id??""),JSON.stringify(detail),new Date().toISOString()).run();
}
export async function routeBenModules(req,env,cors={}) {
  const url=new URL(req.url), path=url.pathname, method=req.method;
  if(!path.startsWith("/ben/v1/")) return null;
  if(method==="OPTIONS") return new Response(null,{headers:cors});
  const auth=req.headers.get("Authorization")||"";
  if(!env.BEN_DASH_TOKEN || auth!=="Bearer "+env.BEN_DASH_TOKEN) return json({ok:false,error:"Unauthorized"},401,cors);
  const db=env.BEN_DB;
  if(!db) return json({ok:false,error:"Database belum dikonfigurasi. Buat D1 dan pasang binding BEN_DB."},503,cors);
  try {
    if(path==="/ben/v1/health" && method==="GET") {
      await db.prepare("SELECT 1").first();
      return json({ok:true,service:"BEN AI Modules API",database:"D1 connected",liveTrading:false,autoPublish:false},200,cors);
    }
    if(path==="/ben/v1/dashboard" && method==="GET") {
      const [leads,drafts,trades,videos]=await Promise.all([
        db.prepare("SELECT COUNT(*) n FROM ben_crm_leads").first(),
        db.prepare("SELECT COUNT(*) n FROM ben_affiliate_drafts WHERE status='DRAFT'").first(),
        db.prepare("SELECT COUNT(*) n FROM ben_trade_intents WHERE status='PENDING_APPROVAL'").first(),
        db.prepare("SELECT COUNT(*) n FROM ben_video_jobs WHERE status IN ('DRAFT','QUEUED')").first()
      ]);
      return json({ok:true,crmLeads:leads.n,affiliateDrafts:drafts.n,pendingTradeApprovals:trades.n,videoJobs:videos.n,liveTrading:false,autoPublish:false},200,cors);
    }
    if(path==="/ben/v1/crm/leads" && method==="GET") {
      const rows=await db.prepare("SELECT id,company_name,contact_name,email,phone,waste_type,region,status,created_at FROM ben_crm_leads ORDER BY id DESC LIMIT 200").all();
      return json({ok:true,items:rows.results||[]},200,cors);
    }
    if(path==="/ben/v1/crm/leads" && method==="POST") {
      const b=await req.json(), company=clean(b.company_name,180);
      if(company.length<2) return json({ok:false,error:"company_name wajib minimal 2 karakter"},422,cors);
      const vals=[company,clean(b.contact_name,120),clean(b.email,180),clean(b.phone,60),clean(b.waste_type,160),clean(b.region,100),"NEW",new Date().toISOString()];
      const r=await db.prepare("INSERT INTO ben_crm_leads(company_name,contact_name,email,phone,waste_type,region,status,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(...vals).run();
      await audit(db,"CRM_LEAD_CREATED","crm_lead",r.meta?.last_row_id,{company_name:company});
      return json({ok:true,id:r.meta?.last_row_id,status:"NEW"},201,cors);
    }
    if(path==="/ben/v1/affiliate/drafts" && method==="GET") {
      const rows=await db.prepare("SELECT id,product_name,product_url,caption,status,created_at FROM ben_affiliate_drafts ORDER BY id DESC LIMIT 200").all();
      return json({ok:true,items:rows.results||[]},200,cors);
    }
    if(path==="/ben/v1/affiliate/drafts" && method==="POST") {
      const b=await req.json(), name=clean(b.product_name,180), caption=clean(b.caption,3000), productUrl=clean(b.product_url,1000);
      if(name.length<2||caption.length<2) return json({ok:false,error:"product_name dan caption wajib diisi"},422,cors);
      const r=await db.prepare("INSERT INTO ben_affiliate_drafts(product_name,product_url,caption,status,created_at) VALUES(?,?,?,'DRAFT',?)").bind(name,productUrl,caption,new Date().toISOString()).run();
      await audit(db,"AFFILIATE_DRAFT_CREATED","affiliate_draft",r.meta?.last_row_id,{product_name:name});
      return json({ok:true,id:r.meta?.last_row_id,status:"DRAFT",published:false},201,cors);
    }
    if(path==="/ben/v1/trading/intents" && method==="GET") {
      const rows=await db.prepare("SELECT id,symbol,side,amount,note,status,created_at FROM ben_trade_intents ORDER BY id DESC LIMIT 100").all();
      return json({ok:true,items:rows.results||[],liveTrading:false},200,cors);
    }
    if(path==="/ben/v1/trading/intents" && method==="POST") {
      const b=await req.json(), symbol=clean(b.symbol,20).toUpperCase(), side=clean(b.side,4).toUpperCase(), amount=Number(b.amount);
      if(!["BTCIDR","ETHIDR"].includes(symbol)||!["BUY","SELL"].includes(side)||!Number.isFinite(amount)||amount<=0) return json({ok:false,error:"Invalid trade intent"},422,cors);
      const r=await db.prepare("INSERT INTO ben_trade_intents(symbol,side,amount,note,status,created_at) VALUES(?,?,?,?, 'PENDING_APPROVAL',?)").bind(symbol,side,amount,clean(b.note,500),new Date().toISOString()).run();
      await audit(db,"TRADE_INTENT_CREATED","trade_intent",r.meta?.last_row_id,{symbol,side,amount});
      return json({ok:true,id:r.meta?.last_row_id,status:"PENDING_APPROVAL",orderSubmitted:false},201,cors);
    }
    if(path==="/ben/v1/video/jobs" && method==="GET") {
      const rows=await db.prepare("SELECT id,title,prompt,format,status,created_at FROM ben_video_jobs ORDER BY id DESC LIMIT 100").all();
      return json({ok:true,items:rows.results||[]},200,cors);
    }
    if(path==="/ben/v1/video/jobs" && method==="POST") {
      const b=await req.json(), title=clean(b.title,180), prompt=clean(b.prompt,3000), format=clean(b.format,20)||"portrait";
      if(title.length<2||prompt.length<2||!["portrait","landscape","square"].includes(format)) return json({ok:false,error:"Invalid video job"},422,cors);
      const r=await db.prepare("INSERT INTO ben_video_jobs(title,prompt,format,status,created_at) VALUES(?,?,?,'DRAFT',?)").bind(title,prompt,format,new Date().toISOString()).run();
      await audit(db,"VIDEO_JOB_CREATED","video_job",r.meta?.last_row_id,{title,format});
      return json({ok:true,id:r.meta?.last_row_id,status:"DRAFT",renderStarted:false},201,cors);
    }
    if(path==="/ben/v1/audit" && method==="GET") {
      const rows=await db.prepare("SELECT id,actor,action,entity_type,entity_id,detail,created_at FROM ben_audit_log ORDER BY id DESC LIMIT 100").all();
      return json({ok:true,items:rows.results||[]},200,cors);
    }
    return json({ok:false,error:"Not found"},404,cors);
  } catch(e) {
    return json({ok:false,error:"Internal API error",detail:String(e?.message||e).slice(0,240)},500,cors);
  }
}
