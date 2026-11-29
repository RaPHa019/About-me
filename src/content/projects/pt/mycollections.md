---
lang: pt
project: mycollections
order: 1
name: MyCollections
year: "2025"
status: Publicado na App Store
role: Solo Developer · iOS
category: iOS · Produto
filters: [ios]
stack: [SwiftUI, Core Data, MVVM]
blurb: App iOS nativo para criar, organizar e gerenciar coleções pessoais — livros, filmes, jogos ou qualquer outra coisa. Visualização em grade e em lista, fotos e documentos em cada item, persistência local com Core Data.
metrics:
  - { k: Plataforma, v: iOS }
  - { k: Status, v: Live }
  - { k: Stack, v: SwiftUI }
icon: img/mycollections/icon.webp
shots:
  - { src: img/mycollections/01-colecoes.webp, alt: "Coleções" }
  - { src: img/mycollections/02-itens.webp, alt: "Itens de uma coleção" }
  - { src: img/mycollections/03-item.webp, alt: "Detalhe do item" }
hue: 30
links:
  - { label: App Store, href: "https://apps.apple.com/app/id6760866839" }
---

## O que é

Um app iOS nativo para coleções pessoais. Você cria coleções temáticas e mantém cada item
organizado, seja lá o que você coleciona.

## O que faz

- Coleções temáticas, em grade ou em lista.
- Fotos da câmera ou da galeria, mais de uma por item, e documentos anexados.
- Thumbnail para cada coleção e tela de boas-vindas para quem chega.
- Dark Mode automático.

## Como é feito

SwiftUI com MVVM, Core Data para persistência local, iOS 15+. Testes unitários e de UI rodando
com `xcodebuild`.
