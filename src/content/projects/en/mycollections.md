---
lang: en
project: mycollections
order: 1
name: MyCollections
year: "2025"
status: Published on the App Store
role: Solo Developer · iOS
category: iOS · Product
filters: [ios]
stack: [SwiftUI, Core Data, MVVM]
blurb: Native iOS app to create, organize and manage personal collections — books, movies, games or anything else. Grid and list views, photos and documents attached to each item, local persistence with Core Data.
metrics:
  - { k: Platform, v: iOS }
  - { k: Status, v: Live }
  - { k: Stack, v: SwiftUI }
icon: img/mycollections/icon.webp
shots:
  - { src: img/mycollections/01-colecoes.webp, alt: "Collections" }
  - { src: img/mycollections/02-itens.webp, alt: "Items in a collection" }
  - { src: img/mycollections/03-item.webp, alt: "Item details" }
hue: 30
links:
  - { label: App Store, href: "https://apps.apple.com/app/id6760866839" }
---

## What it is

A native iOS app for personal collections. You create themed collections and keep every item
organized, whatever you collect.

## What it does

- Themed collections, shown as a grid or a list.
- Photos from the camera or the library, more than one per item, plus attached documents.
- Thumbnails for each collection and a welcome screen for new users.
- Automatic Dark Mode.

## How it's built

SwiftUI with MVVM, Core Data for local persistence, iOS 15+. Unit and UI tests run with
`xcodebuild`.
