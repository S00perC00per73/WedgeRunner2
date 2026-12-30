# Wedge Runner 2: Back on the Road

A 3D arcade racer set in the 1980s, and the sequel to [Wedge Runner](https://github.com/S00perC00per73/WedgeRunner). Put the lime green wedge convertible, or another period car, round circuits from Folkestone to San Francisco.

**Play:** https://s00perc00per73.github.io/WedgeRunner2/

![Title screen](screenshots/title-screen.jpg)

## Features

- **UK Tour:** Folkestone, Canterbury, Bramley Downs, Ashworth Hill, Lantern Street (a wet London night) and the Thornby Park race circuit. Finish in the top three to open the next stop.
- **European Tour:** Calais, Paris, Burgundy, Annecy, the Galibier and Monaco. It opens once you complete the UK Tour.
- **USA Tour:** New York, Chicago, Route 66, Monument Valley, Las Vegas and San Francisco, against five American rivals. It opens once you complete the European Tour.
- **Changing weather** in every race: showers, storms, mist and fog come and go, the road gets slippery, and you get extra time at the checkpoints when it does.
- **Free play:** a single race on any circuit, even ones you haven't reached in a tour.
- **Time attack**, a solo run against the ghost of your own best lap. It is always dry, and it fills a table of the top ten lap times for every circuit, signed with your initials.
- **Eight cars.** Four are yours from the start and four are bought with prize money. Upgrade engine, tyres, brakes and bodywork, and choose colours and stickers.
- Mind the spectators: everyone you knock over costs you a fine.
- Crash damage, breakable street furniture, jumps, and a passenger who has opinions about your driving.

![Racing in the rain](screenshots/rain.jpg)

![Racing](screenshots/air-over-the-bridge.jpg)

## Controls

| Action | Keyboard |
| --- | --- |
| Steer, accelerate, brake | Arrow keys or WASD |
| Handbrake | Space |
| Look behind | B |
| Change view | C, or the number keys |
| Restart | R |
| Music on or off | N |
| All sound on or off | M |
| Back to the start page | Esc |

Hold accelerate on the start line to rev, and go while it's in the green. Keys can be changed on the Options page, where gamepads, steering wheels and arcade panels are set up too.

## Needs

A desktop browser with WebGL 2, such as Chrome or Edge, and an internet connection. Prize money, best laps and stickers are saved in the browser you play in.

On an arcade machine, start the browser with `--autoplay-policy=no-user-gesture-required` so the title music plays by itself.

## Running it yourself

There is no build step. Browsers won't load the game straight from a folder, so serve it: `python3 -m http.server`, then open http://localhost:8000.

## Screenshots

| | |
| --- | --- |
| ![The European Tour](screenshots/european-tour.jpg) | ![Four of the cars](screenshots/cars.jpg) |

## Credits

Cars, brands and sponsors are made up. Third-party parts and their licences are listed in [CREDITS.md](CREDITS.md).
