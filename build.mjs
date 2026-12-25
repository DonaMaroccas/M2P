import {mkdir, copyFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for (const file of ['index.html','app.js','painel.js','config.js','chat.js','validity.js','styles.css','catalogo.js','catalogo.css']) {
  await copyFile(file,'dist/'+file);
}
