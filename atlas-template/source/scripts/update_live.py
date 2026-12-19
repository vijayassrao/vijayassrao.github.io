import json,sys,urllib.request
from pathlib import Path
ORIGIN=sys.argv[1].rstrip('/')
if not ORIGIN.startswith('https://') or '/' in ORIGIN[8:]:raise SystemExit('Provide the exact verified owner-only HTTPS Site origin')
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):return None
opener=urllib.request.build_opener(NoRedirect())
import getpass
token=getpass.getpass('Private Site service credential: ').strip()
if not token:raise SystemExit('No Site service token supplied')
headers={'OAI-Sites-Authorization':'Bearer '+token,'Content-Type':'application/json'}
for endpoint,path in zip(['records','reports'],sys.argv[2:]):
 url=ORIGIN+'/api/'+endpoint
 rows=json.loads(Path(path).read_text())
 def read():
  with opener.open(urllib.request.Request(url,headers=headers),timeout=30) as r:return json.load(r)
 before=read()
 with opener.open(urllib.request.Request(url,data=json.dumps(rows,ensure_ascii=False).encode(),headers=headers,method='POST'),timeout=30) as r:result=json.load(r)
 after=read()
 assert after==rows
 assert result['saved']==len(rows)
 print(endpoint+': owner-only endpoint verified; before:',len(before),'persisted:',result['saved'],'exact readback',flush=True)
