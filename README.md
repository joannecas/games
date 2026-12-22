# Grand Tick Auto: Whitemud

A third-person 3D birding game for the browser, set in a stylized Whitemud Park, Edmonton, in December. Walk the icy trails, raise your binoculars, photograph birds and identify all 34 winter species.

Every bird is a procedural 3D model with plumage painted in code. The field guide lets you spin each one, zoom in, watch it fly and play a real field recording of its call.

## Play

Open `index.html` in a browser. It needs an internet connection to load three.js and the fonts, and plays best on a computer with a mouse.

| Control | Action |
| --- | --- |
| W A S D | Walk |
| Shift | Run (risky on ice) |
| Right mouse or Q | Binoculars |
| Click or Space | Take the photo |
| Scroll | Zoom |
| C | Sneak |
| E | Bike, ice cleats, hold out seeds |
| T | Skip time |
| Tab | Field guide and missions |

## Code

- `src/birds.js`: species, plumage and the bird rig
- `src/calls.js`: field recordings, embedded as MP3
- `src/world.js`: the park
- `src/game.js`: player, bird behaviour, missions and sound
- `build.py`: inlines `src/` into `index.html` (run `python3 build.py`)

## Credits

Built with [three.js](https://threejs.org) (MIT), [Anton](https://fonts.google.com/specimen/Anton) and [Barlow Condensed](https://github.com/jpt/barlow) (SIL Open Font License), loaded from their CDNs.

Bird recordings are by iNaturalist contributors, under CC BY 4.0 or CC0. Every recordist is credited in [RECORDINGS.md](RECORDINGS.md) and in the field guide.

A fan-made parody. Not affiliated with Rockstar Games, Take-Two Interactive, eBird, the Cornell Lab of Ornithology or the City of Edmonton.
