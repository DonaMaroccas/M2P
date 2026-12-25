# M2P no Netlify

Esta atualização foi feita para DonaMaroccas/M2P, a partir de d6b60de. O ZIP contém apenas os arquivos novos ou alterados. Não envie o ZIP ao Netlify Drop. O site precisa de build e de uma Netlify Function.

1. Confira em Project configuration > Build & deploy > Continuous deployment se o repositório é DonaMaroccas/M2P e qual é a branch de produção.
2. Em Environment variables, crie ADMIN_USER com o login escolhido e ADMIN_PASSWORD com uma senha exclusiva de 12 ou mais caracteres. Marque Contains secret values para a senha. Mantenha All scopes ou inclua Functions. Prefira Different value for each deploy context e configure Production. Não compartilhe o segredo de produção com previews. Não inclua as credenciais em arquivos ou commits.
3. Extraia o ZIP. No GitHub, acesse a raiz de DonaMaroccas/M2P e use Add file > Upload files. Arraste os arquivos e as pastas extraídos para a raiz, mantendo netlify/functions/catalogo.mjs. Use uma branch de revisão e faça o merge na branch publicada. O arquivo index.html recebe apenas as referências do catálogo e a seção de reposição. Preserve o restante do repositório.
4. Confira o deploy no Netlify. A pasta base deve ser a raiz. O netlify.toml usa npm run build, dist e netlify/functions. Se só mudar as variáveis, faça novo deploy.
5. Em Reposição, abra Administrar catálogo, entre, cadastre um produto e clique em Sair. Confira em outro dispositivo. O catálogo é público, mas só o proprietário altera produtos e fotos. A sessão dura 15 minutos. Com a tela de reposição aberta, o site consulta atualizações a cada 15 segundos.

Os dados do catálogo usam Netlify Blobs, no projeto conectado. Não há migração automática de outro site. Não coloque dados pessoais nas fotos. Clientes, pedidos e rascunhos continuam no armazenamento original do M2P. Para mudar a senha, atualize ADMIN_PASSWORD no Netlify e faça novo deploy.

Testes locais com armazenamento simulado: npm ci, npm run build e node --test tests/catalogo.test.mjs.
