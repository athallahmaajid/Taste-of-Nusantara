# Legacy static version

This folder keeps the original vanilla HTML/CSS/JS version of **Taste of Nusantara**
for reference. The running application is the React app in the repository root.

The files are self-contained: open `legacy/index.html` directly in a browser, or serve
this folder with any static file server. Asset paths (`css/`, `js/`, `img/`) are relative
to this directory.

The React app does not import anything from here. It is excluded from Tailwind's source
scanner in `src/index.css`, and Vite does not use it as a build input.
