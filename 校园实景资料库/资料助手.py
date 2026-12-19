"""V6 reference register. Only writes derived reports within this directory."""
import argparse,base64,json,sys,re
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parent
V5=ROOT.parent/'deliverables/campus-v5'
if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8')
def read(p):
 return json.loads(p.read_text(encoding='utf-8-sig'))
def dump(v):
 return json.dumps(v,ensure_ascii=False,indent=2)
def require(ok,msg):
 if not ok:raise ValueError(msg)
def load():
 refs=read(ROOT/'07_参考索引.json')
 cards=[read(p) for p in sorted((ROOT/'02_建筑档案').glob('*.json'))]
 parts={p.stem:read(p) for p in sorted((ROOT/'03_公共构件库').glob('*.json'))}
 first=['teaching-north','teaching-south','library','tongli-bridge','student-center']
 cards.sort(key=lambda c:(c['批次'],first.index(c['编号']) if c['编号'] in first else 10,c['编号']))
 return cards,refs,parts
def validate(cards,refs,parts):
 raw=read(V5/'web/src/data/campus-content.json')
 ids={b['id'] for b in raw['landmarks']}
 extra=(V5/'web/src/main.js').read_text('utf-8-sig').split('const EXTRA_LANDMARKS = [',1)[1].split('];',1)[0]
 require("id: 'dengpan'" in extra,'须复核附加地标')
 ids.add('dengpan')
 require(len(cards)==len(ids)==23 and {b['编号'] for b in cards}==ids,'档案编号重复或与 V5 不一致')
 def feature(f,name):
  grade=f['等级'];e=f['依据']
  require(grade in ('A','B','C','D'),name+' 等级错误')
  require(all(k in refs for k in e),name+' 无效证据 ID')
  support={refs[k]['独立组'] for k in e if refs[k]['类型']!='覆盖边界'}
  require(len(support)>={'A':2,'B':1,'C':1,'D':0}[grade],name+' 缺少足够证据')
  require(f.get('优先','P1') in ('P0','P1','P2'),name+' 错误优先级')
 for k,r in refs.items():
  require(all(r.get(z) for z in ['来源','位置','方向','类型','独立组']) and '采集年份' in r,k+' 记录缺字段')
  require(not r.get('网址') or r['网址'].startswith('https://'),k+' 外链异常')
  if r['类型'] in ['街景','用户参考']:require(bool(r.get('观察日期')),k+' 缺少观察日期')
 owners=set()
 for b in cards:
  key=b['编号'];views=b['有效视角']
  require((ROOT/'02_建筑档案'/(b['名称']+'.json')).is_file(),key+' 文件命名不一致')
  require(b['下次只查'] and b['候选观察点'] and b['模型版本']=='V5',key+' 缺字段或基线变动')
  require(0<=len(views)<=b['视角上限']<=6,key+' 超出预算')
  require(len(set(views))==len(views) and not owners.intersection(views),key+' 已有视角重复计数')
  owners.update(views)
  for v in views:
   require(v in refs and refs[v]['类型'] in ['街景','用户参考'],key+' 非有效街景画面')
   require(not any(area in refs[v]['位置'] for area in ['教学楼背面','宿舍区内部']),key+' 误入盲区')
  if key.startswith('teaching-'):require('教学楼背面' in b['禁入范围'],key+' 缺少背面限制')
  if key=='dorm-zone':require('宿舍区内部' in b['禁入范围'],'缺少宿舍限制')
  for f in b['特征']:
   feature(f,key)
   require(all(f.get(k) for k in ('项目','所见','建议','V5','优先')),key+' 特征信息不全')
  if b['参考机位']:require(b['参考机位'] in ('north','south','front','tongli','center','axis'),key+' 未登记的 V5 相机')
 for n,items in parts.items():
  for f in items:feature(f,n)
def status(c):
 return '已观察' if c['有效视角'] else '待观察'
def build(cards,refs,parts):
 idx=[];cov={};gaps=['# 盲区及待核实清单','','教学楼背面、宿舍区内部：街景明确不可达。只接受其他资料，不安排绕行。所有未观察点仅是候选点，不代表已覆盖。','']
 diff=['# V5 模型差异与待办','','P0 先核对大轮廓和高差；P1 核对构件；P2 待补证。此表不是已修改清单。','']
 images={}
 for c in cards:
  n=c['名称'];k=c['编号'];views=c['有效视角']
  idx.append(dict(编号=k,名称=n,批次=c['批次'],状态=status(c),已看=len(views),预算=c['视角上限'],档案='02_建筑档案/'+n+'.json'))
  cov[k]=dict(地点=n,街景状态=status(c),观察点=c['候选观察点'],已看=views,剩余上限=c['视角上限']-len(views),不可达=c['禁入范围'])
  gaps.extend(['## '+n,'- '+c['下次只查']]+['- '+f['等级']+' · '+f['项目']+'：'+f['所见'] for f in c['特征'] if f['等级'] in ('C','D')]+[''])
  if c['特征']:
   diff.extend(['## '+n,''])
   for f in sorted(c['特征'],key=lambda f:f['优先']):
    diff.extend([f"- **{f['优先']} · {f['项目']} [{f['等级']}]**　{f['所见']}",'  - V5：'+f['V5'],'  - 建议：'+f['建议']+'　来源：'+', '.join(f['依据']),''])
  cam=c['参考机位']
  if cam:images[cam]='data:image/webp;base64,'+base64.b64encode((V5/'web/public/air'/(cam+'.webp')).read_bytes()).decode('ascii')
 counts=Counter(f['等级'] for c in cards for f in c['特征'])
 used=[v for c in cards for v in c['有效视角']]
 summary=f"{len(idx)} 处档案 · {sum(bool(b['有效视角']) for b in cards)} 处有街景参考 · {len(used)} 个独立计数画面 · {sum(counts.values())} 项特征"
 progress=['# 观察进度','',summary,'',' / '.join(f'{x} 级 {counts[x]}' for x in 'ABCD'),'','已观察只代表存在可用画面，不能理解为整栋已核实。机位预算不是任务定额。','', '|批次|档案|已看 / 上限|下一个核对问题|','|---|---|---|---|']
 for c,i in zip(cards,idx):
  progress.append(f"|{i['批次']}|[{i['名称']}]({i['档案']})|{i['已看']} / {i['预算']}|{c['下次只查']}|")
 files={'00_校园建筑总表.json':dump(idx),'01_街景覆盖范围.json':dump(cov),'04_盲区及待核实清单.md':'\n'.join(gaps),'05_模型差异记录.md':'\n'.join(diff),'06_项目进度.md':'\n'.join(progress)}
 template=(ROOT/'工具/看板模板.html').read_text('utf8')
 data=json.dumps(dict(cards=cards,refs=refs,parts=parts,images=images),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
 files['实景核对台.html']=template.replace('__REGISTER__',data)
 for path,value in files.items():
  p=ROOT/path;temp=p.with_suffix(p.suffix+'.tmp')
  temp.write_text(value,encoding='utf-8');temp.replace(p)
 print(summary)
def main():
 p=argparse.ArgumentParser(description='不接入地图 API。默认仅检查；build 更新离线核对台和索引。')
 p.add_argument('command',choices=['check','build','brief'],default='check',nargs='?')
 p.add_argument('name',nargs='?');a=p.parse_args()
 if a.command=='brief':
  idx=read(ROOT/'00_校园建筑总表.json')
  hit=[v for v in idx if a.name in [v['编号'],v['名称']]]
  if len(hit)!=1:p.error('请输入总表中的完整名称或编号')
  c=read(ROOT/hit[0]['档案'])
  print(f"{c['名称']} | {c['模型版本']} | 已看 {len(c['有效视角'])}/{c['视角上限']} | {c['候选观察点']}")
  print('只查：'+c['下次只查'])
  if c['禁入范围']:print('跳过：'+'、'.join(c['禁入范围']))
  if len(c['有效视角'])>=c['视角上限']:print('达到预算，停止追加，先复核。')
  for f in c['特征']:print(f"{f['优先']} {f['等级']} {f['项目']} · {f['建议']}")
  return
 items=load();validate(*items)
 if a.command=='build':build(*items)
 else:print('校验通过：23 处地标、证据引用、分级、预算、盲区、构件库。')
if __name__=='__main__':main()
