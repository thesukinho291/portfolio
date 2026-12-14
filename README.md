# Portfólio

Meu site pessoal, no ar em [mario.pachbann.com.br](https://mario.pachbann.com.br).

O tema vem da Steel Ball Run, a parte 7 de JoJo: a página é uma corrida de San Diego a Nova York, e cada seção é uma etapa do percurso. A bola da trilha lateral gira conforme a rolagem e chega em "Contato" no fim da página.

## O que tem

- Trilha de navegação com a posição na página, que vira um menu em telas menores
- Botão D4C que troca entre os dois temas de cor com uma transição em vídeo; o tema escolhido fica salvo
- Layout baseado na razão áurea, com a grade e a espiral desenhadas no fundo
- Projetos com filtro por área (web, dados, visão computacional, infra)
- Vídeos carregados só quando chegam perto da tela e pausados fora dela
- Respeita a opção de reduzir movimento do sistema: a troca de tema acontece sem vídeo e as animações param
- Página 404, sitemap, robots e dados estruturados (schema.org) para a busca pelo nome

## Stack

HTML, CSS e JavaScript puros, sem framework e sem etapa de build. As fontes são servidas pelo próprio site. Hospedado na Vercel, com cache dos assets e cabeçalhos de segurança no `vercel.json` e visitas contadas pelo Vercel Web Analytics, que não usa cookies.

## Rodando localmente

Qualquer servidor estático serve. Por exemplo:

```bash
npx serve .
```

## Estrutura

```text
index.html              página única
404.html                página de erro
assets/css/style.css    estilos e temas
assets/js/main.js       trilha, tema, filtros e animações
assets/d4c/             vídeos e script da transição de tema
assets/stand/           ficha do Stand, uma versão por tema
assets/jojo/            imagens e vídeo da bola de aço
assets/cv/              currículo em PDF
```

---

JoJo's Bizarre Adventure e seus personagens pertencem a Hirohiko Araki. As referências aqui são homenagem de fã.
