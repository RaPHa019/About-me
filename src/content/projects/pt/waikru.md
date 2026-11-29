---
lang: pt
project: waikru
order: 2
name: WaiKru
year: "2025"
status: Na App Store
role: Founder · KMP Engineer
category: Multiplataforma · Esporte
filters: [kmp, sport]
stack: [Kotlin Multiplatform, Compose Multiplatform, Ktor, PostgreSQL]
blurb: O app do professor de Muay Thai, e também o do aluno. O professor registra a aula que aconteceu (quem veio, quanto rendeu) e o caixa sai dela; o aluno declara o treino e o professor confirma. Uma UI em Compose para Android e iOS, com backend próprio em Kotlin.
metrics:
  - { k: Plataformas, v: iOS · Android }
  - { k: Distribuição, v: App Store }
  - { k: Arquitetura, v: KMP }
icon: img/waikru/icon.webp
shots:
  - { src: img/waikru/01-aulas.webp, alt: "Aulas da semana" }
  - { src: img/waikru/02-registrar-aula.webp, alt: "Registrar aula" }
  - { src: img/waikru/03-alunos.webp, alt: "Alunos" }
  - { src: img/waikru/04-caixa.webp, alt: "Caixa do mês" }
  - { src: img/waikru/05-inicio-aluno.webp, alt: "Início do aluno: meta da semana" }
  - { src: img/waikru/06-card-de-treino.webp, alt: "Card de treino para compartilhar" }
hue: 12
links:
  - { label: App Store, href: "https://apps.apple.com/app/id6760953290" }
---

## O que é

O app do professor independente de Muay Thai: quem dá aula em várias academias, dá aula particular
ou tem a própria escola. O app é do professor, não da academia, e os dados vão com ele quando ele
troca de academia.

- O professor registra a aula que aconteceu — quando, onde, quem veio, quanto rendeu — e o app
  deduz o resto, inclusive o caixa somado entre todos os lugares onde ele dá aula.
- O aluno usa de graça: declara o treino, e o professor confirma.
- O prajied é parte de primeira classe do domínio, com os dois sistemas: Khan (14 graus) e
  Nacional (11).

O nome é ไหว้ครู, *wai* (reverenciar) + *kru* (mestre): o ritual de respeito ao professor.

## Como é feito

- **App:** Kotlin Multiplatform com Compose Multiplatform — uma UI só para Android e iOS.
- **Backend:** API REST própria em Kotlin, com Ktor e Exposed; PostgreSQL em produção, H2 no dev e
  nos testes.
- **Entrega:** todo PR roda testes e lint (detekt, CPD); o merge publica no QA, e a tag de versão
  publica na produção.
