import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const root='../north-v6/web/public/'
const data=(name,type)=>'data:'+type+';base64,'+readFileSync(name).toString('base64')
const gallery=(dir,views)=>Object.entries(views).map(([file,title])=>({
 title,src:data(dir+'/renders/'+file+'.webp','image/webp')
}))
const sources={galleries:{
 'east-gate':gallery('gate',{east:'正面全景',detail:'暮色近景',aerial:'斜俯视',approach:'斜侧视角'}),
 'radiology-building':gallery('radiology',{front:'正面',air:'斜俯视',top:'正俯视'})
}}
const contents=JSON.parse(readFileSync('../north-v6/web/src/data/campus-content.json','utf8'))
sources.spots=Object.fromEntries(contents.landmarks.map(({id,short,category,summary})=>[id,{short,category,summary}]))
sources.spots['radiology-building'].summary='两翼向西、向北展开，圆厅正对东南。沿楼前台阶或两侧弧形坡道，就能走到放射学院门前。'
for(const name of ['model.gz','surface.webp','lake.png','c22.webp','c49.webp','c78.webp','terrain.gz','roof.gz']){
 const mime=name.endsWith('.gz')?'application/octet-stream':name.endsWith('.png')?'image/png':'image/webp'
 sources['/air/'+name]=data(name==='model.gz'?'radiology/model.gz':['terrain.gz','roof.gz'].includes(name)?name:root+'air/'+name,mime)
}
const bundle=await build({entryPoints:['main.js'],bundle:true,format:'iife',write:false,minify:true,legalComments:'inline',target:'es2021'})
const html=readFileSync('page.template','utf8').replaceAll('__BADGE__',data(root+'sdfmu-emblem.png','image/png'))
 .replace('__DATA__',()=>JSON.stringify(sources)).replace('__APP__',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
writeFileSync('山一大·校园漫步.html',html)
console.log('HTML MB',Buffer.byteLength(html)/1e6)

