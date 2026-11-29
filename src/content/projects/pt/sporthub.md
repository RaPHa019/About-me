---
lang: pt
project: sporthub
order: 3
name: SportHub
year: "2026"
status: Em desenvolvimento
role: Founder · Full-stack Mobile
category: Social · Esporte
filters: [sport]
stack: [React Native, Expo, TypeScript, Supabase]
blurb: Comunidade esportiva baseada em localização. Cadastre os locais onde você joga, veja quem está por perto, crie ou entre numa pelada e faça check-in quando chegar.
metrics:
  - { k: Fase, v: MVP }
  - { k: Stack, v: RN }
  - { k: Backend, v: Supabase }
shots:
  - { src: img/sporthub/01-mapa.webp, alt: "Spots perto, no mapa" }
  - { src: img/sporthub/02-spot.webp, alt: "Detalhe do spot e quem está lá agora" }
  - { src: img/sporthub/03-eventos.webp, alt: "Eventos perto" }
  - { src: img/sporthub/04-pickup.webp, alt: "Um jogo de pickup" }
  - { src: img/sporthub/05-perfil.webp, alt: "Perfil, XP e check-ins" }
hue: 200
---

## O que é

Uma comunidade esportiva baseada em localização: atletas descobrem, compartilham e se conectam por
locais reais de esporte — parques, quadras, arenas, academias ao ar livre.

O MVP é um ciclo só: **descubra um local → crie ou entre num evento → apareça → ganhe pontos.**

## O MVP

- **Mapa:** os locais perto de você, com filtro por esporte.
- **Eventos:** pelada ligada a um local (já feito) e, em seguida, eventos organizados.
- **Entrar:** veja os eventos perto de você e entre com um toque.
- **Check-in:** confirmado pela proximidade do GPS quando você chega.
- **Perfil:** esportes favoritos, nível e histórico de eventos.

## Como é feito

React Native com Expo e Expo Router, TypeScript e Supabase como backend.
