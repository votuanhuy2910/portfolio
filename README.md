# portfolio

Portfolio of Vo Tuan Huy: plain HTML, CSS and JavaScript, with a 3D keyboard drawn by Three.js. No build step.

Run it through a local web server (opening `index.html` directly blocks the 3D keyboard):

    npx serve .

- `index.html`: all page text
- `style.css`: colors are the variables at the top
- `keyboard.js`: the keycaps are the `KEYS` list, the board position in each section is `POSES`
- `cursor.js`: the elastic ring that follows the mouse
- `main.js`: menu, theme, scroll effects; the contact form opens the visitor's email app

Design inspired by [3d-portfolio](https://github.com/Naresh-Khatri/3d-portfolio) by Naresh Khatri (MIT), which also provides the keycap model and key sounds. Smooth scrolling by [Lenis](https://github.com/darkroomengineering/lenis) (MIT).
