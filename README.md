# 🎮 LoL Bets - P2P Betting Platform

![LoL Bets Header](./Docs/screenshot.png)

Uma plataforma de apostas **Peer-to-Peer (P2P)** para League of Legends, com design inspirado na estética premium da Riot Games (Valorant style) e integração em tempo real com a Riot Games API.

## ✨ Funcionalidades

- **🔍 Busca de Jogadores**: Pesquisa instantânea por Riot ID para visualizar histórico de partidas e status atual.
- **🤝 Apostas P2P Manuais**: Sistema onde o criador da partida define as condições e atua como o oráculo do resultado.
- **💰 Sistema de Pontos**: Economia virtual interna com débito automático ao apostar e crédito instantâneo ao vencer.
- **🔥 Payout 2x**: Vencedores recebem automaticamente o dobro do valor apostado.
- **📜 Histórico Permanente**: Registro persistente de todas as apostas realizadas, resultados e lucros/perdas.
- **🔐 Autenticação Segura**: Gerenciamento de sessão via Supabase Auth com proteção de rotas.
- **⚡ Dashboard Dinâmico**: Widgets interativos que mudam de estado de acordo com o status da partida (Aberto, Em Andamento, Resolvido).

## 🚀 Tech Stack

- **Frontend**: [Next.js 16](https://nextjs.org/) (App Router)
- **Estilização**: [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/)
- **Backend & Database**: [Supabase](https://supabase.com/)
- **Auth**: Supabase Auth
- **API Externa**: [Riot Games API](https://developer.riotgames.com/)
- **Icons**: [Lucide React](https://lucide.dev/)

## 🛠️ Configuração Local

1.  **Clone o repositório**:
    ```bash
    git clone https://github.com/joaoSilva240/lol-bets.git
    cd lol-bets
    ```

2.  **Instale as dependências**:
    ```bash
    npm install
    ```

3.  **Variáveis de Ambiente**:
    Crie um arquivo `.env.local` na raiz com as seguintes chaves:
    ```env
    NEXT_PUBLIC_SUPABASE_URL=seu_url_supabase
    NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anon
    SUPABASE_SERVICE_ROLE_KEY=sua_chave_service_role
    RIOT_API_KEY=sua_chave_riot_api
    ```

4.  **Execute o servidor de desenvolvimento**:
    ```bash
    npm run dev
    ```

## 📐 Arquitetura de Planjejamento

Este projeto foi desenvolvido utilizando o framework **DOE (Directives Orchestration Execution)**. Todos os passos técnicos e decisões de design estão documentados na pasta `/directives`.

## 📁 Estrutura de Pastas

- `/src/app`: Rotas e Server Actions.
- `/src/components`: Componentes UI reutilizáveis.
- `/src/utils/supabase`: Configurações do cliente e servidor Supabase.
- `/src/lib`: Wrappers de API externas.
- `/directives`: Documentação técnica do ciclo de vida do projeto.
- `/Docs`: Ativos de documentação e prints da aplicação.

---

Desenvolvido com 🎯 para entusiastas de eSports.
