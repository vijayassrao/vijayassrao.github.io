"""Mirror exact private GitHub PDFs into the owner-only Atlas site, including readable page images.

Input: directory with one JSON file per verified GitHub fetch_file response:
{"path": "Company/2026/December/Role/Submitted Resume.pdf", "sha": "<git blob SHA>", "content":"<base64>"}
No credentials are stored. Run prepare, then sync with the Site service bearer token on hidden stdin.
"""
import base64, concurrent.futures, hashlib, json, pathlib, sys, urllib.error, urllib.parse, urllib.request
ORIGIN=None
def encode(b):return base64.b64encode(b).decode("ascii")
def sha(b):return hashlib.sha256(b).hexdigest()
def prepare(src):
 import fitz
 dest=src/"bundles";dest.mkdir(exist_ok=True,mode=0o700)
 count=pages=0
 for f in sorted(src.glob("*.json")):
  item=json.loads(f.read_text());pdf=base64.b64decode(item["content"],validate=True)
  gitsha=hashlib.sha1(b"blob "+str(len(pdf)).encode()+b"\0"+pdf).hexdigest()
  if gitsha!=item["sha"] or not pdf.startswith(b"%PDF-"):raise ValueError("Archive blob hash or format mismatch")
  rendered=[]
  with fitz.open(stream=pdf,filetype="pdf") as doc:
   for page in doc:
    pix=page.get_pixmap(matrix=fitz.Matrix(2.5,2.5),alpha=False)
    rendered.append({"png":encode(pix.tobytes("png")),"width":pix.width,"height":pix.height,"text":page.get_text()})
  bundle={"path":item["path"],"sha256":sha(pdf),"pdf":encode(pdf),"pages":rendered}
  target=dest/f.name;target.write_text(json.dumps(bundle,ensure_ascii=False,separators=(",",":")));target.chmod(0o600)
  count+=1;pages+=len(rendered)
 print(f"Prepared {count} verified PDF files, {pages} rendered pages",flush=True)
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):return None
def sync(src):
 import getpass
 token=getpass.getpass('Private Site service credential: ').strip()
 if not token:raise ValueError("Site credential missing")
 def request(route,path,payload=None,page=None):
  url=ORIGIN+"/api/documents/"+route+"?"+urllib.parse.urlencode({"path":path,**({"page":page} if page else {})})
  op=urllib.request.build_opener(NoRedirect())
  h={"OAI-Sites-Authorization":"Bearer "+token,"Content-Type":"application/json"}
  with op.open(urllib.request.Request(url,data=payload,headers=h),timeout=60) as r:return r.read()
 def one(f):
  b=json.loads(f.read_text());path=b["path"];changed=True
  try:
   meta=json.loads(request("meta",path));changed=meta["sha256"]!=b["sha256"] or len(meta["pages"])!=len(b["pages"])
  except urllib.error.HTTPError as e:
   if e.code!=404:raise
  if changed:
   payload={k:v for k,v in b.items() if k!="path"}
   result=json.loads(request("sync",path,json.dumps(payload,separators=(",",":")).encode()))
   assert result["sha256"]==b["sha256"] and result["pages"]==len(b["pages"])
  meta=json.loads(request("meta",path));assert meta["sha256"]==b["sha256"] and len(meta["pages"])==len(b["pages"])
  assert sha(request("pdf",path))==b["sha256"]
  if changed:
   for i,p in enumerate(b["pages"],1):assert sha(request("page",path,page=i))==sha(base64.b64decode(p["png"]))
  return len(b["pages"]),changed
 files=sorted((src/"bundles").glob("*.json"))
 if not files:raise ValueError("No prepared PDFs")
 count=total=changed=0
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
  for f in concurrent.futures.as_completed([pool.submit(one,f) for f in files]):
   pages,new=f.result();count+=1;total+=pages;changed+=new
   print(f"Verified {count}/{len(files)} PDFs · {total} pages",flush=True)
 print(f"Complete: {count} original PDF hashes confirmed; {changed} updated; {total} pages available.",flush=True)
if __name__=="__main__":
 mode=sys.argv[1];src=pathlib.Path(sys.argv[2])
 if mode=="prepare":prepare(src)
 elif mode=="sync":
  ORIGIN=sys.argv[3].rstrip("/")
  if not ORIGIN.startswith("https://") or "/" in ORIGIN[8:]:raise ValueError("Provide exact verified owner-only HTTPS Site origin")
  sync(src)
 else:raise ValueError("Use prepare or sync")
