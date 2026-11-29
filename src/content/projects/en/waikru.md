---
lang: en
project: waikru
order: 2
name: WaiKru
year: "2025"
status: On the App Store
role: Founder · KMP Engineer
category: Multiplatform · Sport
filters: [kmp, sport]
stack: [Kotlin Multiplatform, Compose Multiplatform, Ktor, PostgreSQL]
blurb: The Muay Thai teacher’s app — and the student’s too. The teacher logs the class that happened (who came, what it earned) and the cash summary comes out of it; the student declares a training session and the teacher confirms it. One Compose UI for Android and iOS, on its own Kotlin backend.
metrics:
  - { k: Platforms, v: iOS · Android }
  - { k: Distribution, v: App Store }
  - { k: Architecture, v: KMP }
icon: img/waikru/icon.webp
shots:
  - { src: img/waikru/01-aulas.webp, alt: "Classes this week" }
  - { src: img/waikru/02-registrar-aula.webp, alt: "Logging a class" }
  - { src: img/waikru/03-alunos.webp, alt: "Students" }
  - { src: img/waikru/04-caixa.webp, alt: "Cash summary" }
  - { src: img/waikru/05-inicio-aluno.webp, alt: "Student home: weekly goal" }
  - { src: img/waikru/06-card-de-treino.webp, alt: "Training card to share" }
hue: 12
links:
  - { label: App Store, href: "https://apps.apple.com/app/id6760953290" }
---

## What it is

The app of the independent Muay Thai teacher: the one who teaches at several gyms, gives private
classes or runs a small school. The app belongs to the teacher, not to the gym, so the data goes
with them when they move.

- The teacher records the class that happened — when, where, who came, what it earned — and the
  app works out the rest, including the cash summary across every place they teach.
- Students use it for free: they declare a training session and the teacher confirms it.
- Prajied is a first-class part of the domain, with both systems: Khan (14 levels) and
  Nacional (11).

The name is ไหว้ครู, *wai* (to pay respect) + *kru* (teacher): the ritual of respect to the teacher.

## How it's built

- **App:** Kotlin Multiplatform with Compose Multiplatform — one UI for Android and iOS.
- **Backend:** my own REST API in Kotlin, with Ktor and Exposed; PostgreSQL in production, H2 in
  development and tests.
- **Delivery:** pull requests run tests and lint (detekt, CPD); merging deploys QA, and a version
  tag deploys production.
