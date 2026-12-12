import {readFileSync,writeFileSync} from 'node:fs'
const page=readFileSync('index.html','utf8').replace(/<script src="(src\/\w+.js)"><\/script>/g,(_,path)=>'<script>\n'+readFileSync(path,'utf8')+'\n</script>')
writeFileSync('PixelLift.html',page)
