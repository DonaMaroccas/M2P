import {mkdir, copyFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for (const file of ['index.html','app.js','painel.js','backup.js','pedidos.js','reposicao.js','importar.js','manifest.webmanifest','icon-192.png','icon-512.png','sw.js','config.js','chat.js','validity.js','styles.css','catalogo.js','catalogo.css']) {
  await copyFile(file,'dist/'+file);
}
