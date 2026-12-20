# Frequência Dourada

Snapshot da versão 57 publicada da página de vendas, com HTML, CSS, JavaScript, imagens e fontes em `dist/`.

Para visualizar: `python -m http.server 8000 --directory dist` e abra http://localhost:8000. Em uma tela desktop (a partir de 981 px, com ponteiro fino), a página encaminha ao checkout da Cakto. Acrescente `?visualizar=1` ao endereço para abrir a página de vendas no desktop, ou use a emulação mobile.

## Versão atual
- Seção de depoimentos removida.
- Redirecionamento desktop para o checkout e oferta de saída no mobile, com opção de sair normalmente.
- UTMs preservadas no redirecionamento; Meta Pixel e rastreador Cakto condicionados às preferências de cookies. A compra é confirmada no checkout.
- Preço de R$ 27,90 e identidade visual mantidos.

A hospedagem permanece no ChatGPT Sites; este repositório contém a cópia da página em uso, não as mídias antigas que não são mais referenciadas. Nenhuma credencial de acesso foi incluída.
