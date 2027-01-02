# 適者生籤 · Survival of the Luckiest

**Play it: https://sthsci.github.io/fortune-cards/**

A fortune-stick page in Traditional Chinese, English and French. Answer a few questions, shake out a stick and get a card whose picture comes from a real structure, model or dataset. Each card carries a couplet from the 詩經 (Classic of Poetry), grows on screen, turns over to show the full verse, and can be saved as a GIF or PNG or shared with one button.

> **Acknowledgement.** The idea comes from **N283T** ([@tbsng_ktkm0923](https://x.com/tbsng_ktkm0923)) and their [タンパク質構造占い](https://x.com/tbsng_ktkm0923/status/2138652422793040089), a protein-structure omikuji. This version was built with Claude as a test. It is not affiliated with or endorsed by them.

## Comments, corrections and collaboration

**Collaboration is very welcome**, from anyone: a new stick, better wording, a new picture, another model. 非常歡迎一起做。

- [Point out a mistake](https://github.com/sthsci/fortune-cards/issues/new?template=correction.yml) in a verse, an explanation, the science or a picture
- [Leave a comment](https://github.com/sthsci/fortune-cards/issues/new?template=comment.yml)
- [Suggest something to make together](https://github.com/sthsci/fortune-cards/issues/new?template=collaborate.yml), or open a pull request

Chinese, English or French, any of them is fine. You need a GitHub account.

## The seven series

You don't choose. The page picks a series, each equally likely, then a stick from it, with your answers making some sticks more likely.

The cards stay hidden until you have drawn one; a link under your card then opens the whole set. To check or correct the cards without drawing, open [`#all`](https://sthsci.github.io/fortune-cards/#all).

| Series | Sticks | Where the picture comes from |
|---|---|---|
| Protein | 18 | Structures from the PDB |
| Nucleic acid | 12 | DNA and RNA origami from the PDB; three DNA wireframes generated with the DAEDALUS routing rule, not taken from PDB entries |
| Turing pattern | 6 | Gierer–Meinhardt model growing a seal-script character |
| Reaction–diffusion | 6 | Gray–Scott model growing a seal-script character |
| Vertex model | 6 | Simulated tissue forming a seal-script character |
| Nanomaterials | 12 | Simulated crystal growth, after published syntheses |
| Single cell | 14 | Maps of published single-cell data, rotated, with outlines drawn on top |

The paper behind each card is listed on its back.

## Run it

No build step. The page loads its data files, so it needs a local server:

```bash
python3 -m http.server 8774
```

Then open `http://localhost:8774`.

## Files

- `index.html`, `style.css`, `app.js`: the page, the draw and the share links
- `deck.js`, `back.js`: the Chinese words on the fronts and backs, and the references
- `en.js`, `fr.js`: the English and French words on the cards; `words.js`: the page's own text in all three languages
- `card.js`, `gif.js`, `video.js`: drawing a card and saving it as a GIF or an MP4
- `mol.js`, `grow.js`, `nano.js`, `umap.js`, `lines.js`: the pictures
- `astro.js`: sun sign and moon phase from the birthday
- `data.js`, `seals.js`, `mol/`, `cells/`: structures, cell maps and character shapes
- `cards/`, `cards/en/`, `cards/fr/`: thumbnails
- `fonts/`: the typefaces, cut down to the characters used here
- `s/`, `s/en/`, `s/fr/`: one small page per stick, so that a shared link shows a title and a picture in chat apps. Written by `node scripts/pages.mjs`
- `scripts/stamp.mjs`: run it after changing any script or stylesheet, so browsers load the new version at once

## Sharing

**分享 / Share** makes the card in three shapes: the card itself (3:4), a tall picture for stories (9:16) and a short 9:16 film of it growing (MP4, made in the browser). WhatsApp, Reddit, X, Threads, Facebook, Telegram, LINE and Weibo open with the link filled in; they are plain links, so nothing is loaded from those sites until someone clicks. Instagram takes no links from web pages, so a phone hands it the file through its own share menu, and a computer saves the file and opens Instagram. The name can be left off the picture and the link. Browsers inside WeChat, Instagram and similar apps can't save files, so there the card is shown as a picture to press and hold.

## Privacy

Everything runs in the browser. If a name has a character missing from the fonts here, the page fetches the full typeface from Google Fonts. A share link carries the name on the card, never the birthday, birth time or birthplace.

## Sources

- Structures: [RCSB PDB](https://www.rcsb.org). DNA wireframes: [DAEDALUS](https://pmc.ncbi.nlm.nih.gov/articles/PMC5111087/) (Veneziano et al., 2016).
- Single-cell data: [scanpy](https://scanpy.readthedocs.io), [scVelo](https://scvelo.readthedocs.io), [CELLxGENE](https://cellxgene.cziscience.com) (CC BY 4.0; rotated here, with lines added) and [10x Genomics](https://www.10xgenomics.com/datasets).
- Verses: [Chinese Wikisource](https://zh.wikisource.org/wiki/詩經). Seal-script shapes: [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Ancient_Chinese_characters_project).
- Typefaces: [Noto Serif TC](https://github.com/notofonts/noto-cjk), [LXGW WenKai TC](https://github.com/lxgw/LxgwWenkaiTC) and [STIX Two](https://github.com/stipub/stixfonts), under the SIL Open Font License (texts in `fonts/`).
- 奶龍 on the single-cell card 龍光 is an existing cartoon character that belongs to its owners; the drawing here is a fan drawing.
