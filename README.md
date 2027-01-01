# 適者生籤

A Traditional Chinese fortune-stick page. Pick a tube, answer a few questions, shake out a stick and get a card whose picture comes from a real structure, model or dataset. Each card carries a couplet from the 詩經 (Classic of Poetry), grows on screen, turns over to show the full verse, and can be saved as a GIF or PNG or shared as a link.

> **Acknowledgement.** The idea comes from **N283T** ([@tbsng_ktkm0923](https://x.com/tbsng_ktkm0923)) and their [タンパク質構造占い](https://x.com/tbsng_ktkm0923/status/2138652422793040089), a protein-structure omikuji. This version was built with Claude as a test. It is not affiliated with or endorsed by them.

## Comments, corrections and collaboration

**Collaboration is very welcome**, from anyone: a new stick, better wording, a new picture, another model. 非常歡迎一起做。

- [Point out a mistake](https://github.com/sthsci/fortune-cards/issues/new?template=correction.yml) in a verse, an explanation, the science or a picture
- [Leave a comment](https://github.com/sthsci/fortune-cards/issues/new?template=comment.yml)
- [Suggest something to make together](https://github.com/sthsci/fortune-cards/issues/new?template=collaborate.yml), or open a pull request

Chinese or English, either is fine. You need a GitHub account.

## The seven tubes

| Tube | Sticks | Where the picture comes from |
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
- `deck.js`, `back.js`: the words on the fronts and backs, and the references
- `card.js`, `gif.js`: drawing a card and saving it as a GIF
- `mol.js`, `grow.js`, `nano.js`, `umap.js`, `lines.js`: the pictures
- `astro.js`: sun sign and moon phase from the birthday
- `data.js`, `seals.js`, `mol/`, `cells/`: structures, cell maps and character shapes
- `cards/`: thumbnails

## Privacy

Everything runs in the browser. A share link carries the name on the card, never the birthday, birth time or birthplace.

## Sources

- Structures: [RCSB PDB](https://www.rcsb.org). DNA wireframes: [DAEDALUS](https://pmc.ncbi.nlm.nih.gov/articles/PMC5111087/) (Veneziano et al., 2016).
- Single-cell data: [scanpy](https://scanpy.readthedocs.io), [scVelo](https://scvelo.readthedocs.io), [CELLxGENE](https://cellxgene.cziscience.com) (CC BY 4.0; rotated here, with lines added) and [10x Genomics](https://www.10xgenomics.com/datasets).
- Verses: [Chinese Wikisource](https://zh.wikisource.org/wiki/詩經). Seal-script shapes: [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Ancient_Chinese_characters_project).
- 奶龍 on the single-cell card 龍光 is an existing cartoon character that belongs to its owners; the drawing here is a fan drawing.
